import * as noble from '@noble/curves/ed25519.js';
import type { DomainEvent } from '../events/types';
import { generateBoxKeyPair, unwrapWith, wrapFor } from './boxes';
import { installCurveFallback, supportsCurve, withCurveFallback } from './curveFallback';
import { generateExportableSigningIdentity, importSigningIdentity } from './passphrase';
import { generateSigningIdentity, signEvent, verifyEvent } from './signing';

const native = globalThis.crypto.subtle;
const fb = withCurveFallback(native, noble);
const data = new TextEncoder().encode('hammer therapy');
const ED = { name: 'Ed25519' } as const;
const X = { name: 'X25519' } as const;

/** WebCrypto as a browser without the two curves has it. */
const withoutCurves = new Proxy(native, {
  get(target, prop) {
    const value = Reflect.get(target, prop, target) as (...a: unknown[]) => unknown;
    if (typeof value !== 'function') return value;
    return (...args: unknown[]) => {
      const algo = args.find((a) => typeof a === 'object' && a && 'name' in a) as
        { name?: string } | undefined;
      const names = [algo?.name, ...args.filter((a) => typeof a === 'string')];
      if (names.some((n) => n === 'Ed25519' || n === 'X25519')) {
        return Promise.reject(new DOMException('Unrecognized name', 'NotSupportedError'));
      }
      return value.apply(target, args);
    };
  },
});

describe('curve fallback', () => {
  it('signs and verifies Ed25519 like the native implementation', async () => {
    const mine = (await fb.generateKey(ED, true, ['sign', 'verify'])) as CryptoKeyPair;
    const sig = await fb.sign(ED, mine.privateKey, data);
    const pub = await fb.exportKey('raw', mine.publicKey);
    const nativePub = await native.importKey('raw', pub, ED, false, ['verify']);
    expect(await native.verify(ED, nativePub, sig, data)).toBe(true);

    const theirs = (await native.generateKey(ED, true, ['sign', 'verify'])) as CryptoKeyPair;
    const theirSig = await native.sign(ED, theirs.privateKey, data);
    const theirPub = await fb.importKey(
      'raw',
      await native.exportKey('raw', theirs.publicKey),
      ED,
      false,
      ['verify'],
    );
    expect(await fb.verify(ED, theirPub, theirSig, data)).toBe(true);
    expect(await fb.verify(ED, theirPub, theirSig, new Uint8Array([1]))).toBe(false);

    // PKCS#8 both ways
    const pkcs8 = await native.exportKey('pkcs8', theirs.privateKey);
    const imported = await fb.importKey('pkcs8', pkcs8, ED, true, ['sign']);
    expect(new Uint8Array(await fb.exportKey('pkcs8', imported))).toEqual(new Uint8Array(pkcs8));
    expect(await native.verify(ED, theirs.publicKey, await fb.sign(ED, imported, data), data)).toBe(
      true,
    );
    await expect(
      fb.exportKey('pkcs8', (await fb.generateKey(ED, false, ['sign'])) as never),
    ).rejects.toThrow();
  });

  it('agrees on X25519 secrets with the native implementation', async () => {
    const mine = (await fb.generateKey(X, false, ['deriveBits'])) as CryptoKeyPair;
    const theirs = (await native.generateKey(X, true, ['deriveBits'])) as CryptoKeyPair;
    const minePub = await fb.exportKey('raw', mine.publicKey);
    const theirPub = await native.exportKey('raw', theirs.publicKey);
    const a = await fb.deriveBits(
      { name: 'X25519', public: await fb.importKey('raw', theirPub, X, false, []) } as never,
      mine.privateKey,
      256,
    );
    const b = await native.deriveBits(
      { name: 'X25519', public: await native.importKey('raw', minePub, X, false, []) } as never,
      theirs.privateKey,
      256,
    );
    expect(new Uint8Array(a)).toEqual(new Uint8Array(b));
    // Everything else stays native
    expect((await fb.digest('SHA-256', data)).byteLength).toBe(32);
  });

  it('lets a browser without the curves sign events and open boxes', async () => {
    const real = Object.getOwnPropertyDescriptor(globalThis.crypto, 'subtle');
    Object.defineProperty(globalThis.crypto, 'subtle', {
      value: withoutCurves,
      configurable: true,
    });
    try {
      expect(await supportsCurve(globalThis.crypto.subtle, 'Ed25519')).toBe(false);
      expect(await installCurveFallback()).toBe(true);
      const me = await generateSigningIdentity();
      const event = await signEvent(
        {
          id: 'e1',
          type: 't',
          actor: 'a',
          object: { kind: 'k', id: 'o' },
          context: { tenant: 'x' },
          time: '2026-01-01T00:00:00.000Z',
          payload: {},
        } as unknown as DomainEvent,
        me,
      );
      expect(await verifyEvent(event)).toBe(true);
      const box = await generateBoxKeyPair();
      const secret = new Uint8Array([1, 2, 3]);
      expect(await unwrapWith(box, await wrapFor(box.publicKey, secret))).toEqual(secret);
      const exported = await generateExportableSigningIdentity();
      const restored = await importSigningIdentity(exported.secret, exported.identity.publicKey);
      expect(await verifyEvent(await signEvent(event, restored))).toBe(true);
    } finally {
      if (real) Object.defineProperty(globalThis.crypto, 'subtle', real);
      else delete (globalThis.crypto as { subtle?: unknown }).subtle;
    }
    expect(await installCurveFallback()).toBe(false);
  });
});
