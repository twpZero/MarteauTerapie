import type * as NobleCurves from '@noble/curves/ed25519.js';

/**
 * Ed25519 and X25519 for browsers whose WebCrypto lacks them (Chromium added them in 2025;
 * browsers built on an older Chromium, such as some Opera versions, still miss them).
 *
 * The fallback wraps `crypto.subtle`: these two algorithms run in JavaScript with
 * @noble/curves, everything else stays native. Keys are plain objects shaped like
 * CryptoKey, so they store in IndexedDB the same way. Their private bytes can't be kept
 * out of reach of the page's own scripts as a native key would be: the price of working
 * at all on such a browser.
 */
type Curve = 'Ed25519' | 'X25519';

interface FallbackKey {
  type: 'public' | 'private';
  extractable: boolean;
  algorithm: { name: Curve };
  usages: KeyUsage[];
  /** 32 bytes: the public key, or the private seed */
  fallback: Uint8Array;
}

type Noble = Pick<typeof NobleCurves, 'ed25519' | 'x25519'>;

/** PKCS#8 wrapping of a 32-byte private key, as WebCrypto exports it. */
const PKCS8: Record<Curve, number[]> = {
  Ed25519: [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x70, 4, 0x22, 4, 0x20],
  X25519: [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x6e, 4, 0x22, 4, 0x20],
};

const nameOf = (algorithm: unknown): string | undefined =>
  typeof algorithm === 'string'
    ? algorithm
    : (algorithm as { name?: string } | null | undefined)?.name;

const isCurve = (algorithm: unknown): algorithm is Curve | { name: Curve } =>
  nameOf(algorithm) === 'Ed25519' || nameOf(algorithm) === 'X25519';

const isFallback = (key: unknown): key is FallbackKey =>
  !!key && typeof key === 'object' && (key as FallbackKey).fallback instanceof Uint8Array;

const bytes = (data: BufferSource): Uint8Array =>
  data instanceof Uint8Array
    ? data
    : ArrayBuffer.isView(data)
      ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      : new Uint8Array(data);

const buffer = (data: Uint8Array): ArrayBuffer =>
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;

const fail = (message: string, name = 'NotSupportedError') => new DOMException(message, name);

function key(
  type: FallbackKey['type'],
  name: Curve,
  raw: Uint8Array,
  extractable: boolean,
  usages: KeyUsage[],
): FallbackKey {
  return { type, extractable, algorithm: { name }, usages, fallback: raw };
}

const PRIVATE_USES: Record<Curve, KeyUsage[]> = { Ed25519: ['sign'], X25519: ['deriveBits'] };
const PUBLIC_USES: Record<Curve, KeyUsage[]> = { Ed25519: ['verify'], X25519: [] };

/** `native` with Ed25519 and X25519 done by @noble/curves. */
export function withCurveFallback(native: SubtleCrypto, noble: Noble): SubtleCrypto {
  const curve = (name: Curve) => (name === 'Ed25519' ? noble.ed25519 : noble.x25519);

  const wrapped = {
    generateKey(algorithm: AlgorithmIdentifier, extractable: boolean, usages: KeyUsage[]) {
      if (!isCurve(algorithm)) return native.generateKey(algorithm, extractable, usages);
      const name = nameOf(algorithm) as Curve;
      const secret = curve(name).utils.randomSecretKey();
      const pub = curve(name).getPublicKey(secret);
      const allowed = (list: KeyUsage[]) => usages.filter((u) => list.includes(u));
      return Promise.resolve({
        privateKey: key('private', name, secret, extractable, allowed(PRIVATE_USES[name])),
        publicKey: key('public', name, pub, true, allowed(PUBLIC_USES[name])),
      });
    },
    importKey(
      format: KeyFormat,
      data: BufferSource | JsonWebKey,
      algorithm: AlgorithmIdentifier,
      extractable: boolean,
      usages: KeyUsage[],
    ) {
      if (!isCurve(algorithm)) {
        return format === 'jwk'
          ? native.importKey('jwk', data as JsonWebKey, algorithm, extractable, usages)
          : native.importKey(format, data as BufferSource, algorithm, extractable, usages);
      }
      const name = nameOf(algorithm) as Curve;
      const raw = bytes(data as BufferSource);
      if (format === 'raw' && raw.length === 32) {
        return Promise.resolve(key('public', name, raw.slice(), true, usages));
      }
      const prefix = PKCS8[name];
      if (
        format === 'pkcs8' &&
        raw.length === prefix.length + 32 &&
        prefix.every((b, i) => raw[i] === b)
      ) {
        return Promise.resolve(key('private', name, raw.slice(prefix.length), extractable, usages));
      }
      return Promise.reject(fail(`Unsupported ${name} key format`, 'DataError'));
    },
    exportKey(format: KeyFormat, k: CryptoKey) {
      if (!isFallback(k)) return native.exportKey(format, k);
      if (!k.extractable)
        return Promise.reject(fail('Key is not extractable', 'InvalidAccessError'));
      if (format === 'raw' && k.type === 'public') return Promise.resolve(buffer(k.fallback));
      if (format === 'pkcs8' && k.type === 'private') {
        return Promise.resolve(buffer(new Uint8Array([...PKCS8[k.algorithm.name], ...k.fallback])));
      }
      return Promise.reject(fail(`Unsupported export format ${format}`));
    },
    sign(algorithm: AlgorithmIdentifier, k: CryptoKey, data: BufferSource) {
      if (!isFallback(k)) return native.sign(algorithm, k, data);
      return Promise.resolve(buffer(noble.ed25519.sign(bytes(data), k.fallback)));
    },
    verify(
      algorithm: AlgorithmIdentifier,
      k: CryptoKey,
      signature: BufferSource,
      data: BufferSource,
    ) {
      if (!isFallback(k)) return native.verify(algorithm, k, signature, data);
      try {
        return Promise.resolve(noble.ed25519.verify(bytes(signature), bytes(data), k.fallback));
      } catch {
        return Promise.resolve(false);
      }
    },
    deriveBits(
      algorithm: AlgorithmIdentifier & { public?: CryptoKey },
      k: CryptoKey,
      length: number,
    ) {
      if (!isFallback(k)) return native.deriveBits(algorithm, k, length);
      const peer = algorithm.public;
      if (!isFallback(peer))
        return Promise.reject(fail('Peer key is not an X25519 key', 'InvalidAccessError'));
      try {
        const shared = noble.x25519.getSharedSecret(k.fallback, peer.fallback);
        return Promise.resolve(buffer(shared.slice(0, Math.ceil(length / 8))));
      } catch (error) {
        return Promise.reject(fail(String(error), 'OperationError'));
      }
    },
  };
  // Every other method goes to the native implementation.
  return new Proxy(native, {
    get(target, prop) {
      if (prop in wrapped) return wrapped[prop as keyof typeof wrapped];
      const value = Reflect.get(target, prop, target) as unknown;
      return typeof value === 'function'
        ? (value as (...a: unknown[]) => unknown).bind(target)
        : value;
    },
  }) as SubtleCrypto;
}

/** Whether this browser's WebCrypto does the curve natively. */
export async function supportsCurve(subtle: SubtleCrypto, name: Curve): Promise<boolean> {
  try {
    await subtle.generateKey({ name }, false, name === 'Ed25519' ? ['sign'] : ['deriveBits']);
    return true;
  } catch {
    return false;
  }
}

/**
 * Puts the fallback in place when the browser misses Ed25519 or X25519. Returns whether it
 * did. The JavaScript implementation is only downloaded by browsers that need it.
 */
export async function installCurveFallback(): Promise<boolean> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return false;
  const [ed, x] = await Promise.all([
    supportsCurve(subtle, 'Ed25519'),
    supportsCurve(subtle, 'X25519'),
  ]);
  if (ed && x) return false;
  const noble = await import('@noble/curves/ed25519.js');
  Object.defineProperty(globalThis.crypto, 'subtle', {
    value: withCurveFallback(subtle, noble),
    configurable: true,
  });
  return true;
}
