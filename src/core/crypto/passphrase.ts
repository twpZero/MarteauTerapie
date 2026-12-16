import { fromBase64Url, sha256, toBase64Url, utf8 } from './encoding';
import type { SigningIdentity } from './signing';

/** JSON sealed under a key derived from a passphrase: what a recovery kit holds. */
export interface PassphraseSealed {
  v: 1;
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string };
  iv: string;
  data: string;
}

/** PBKDF2-HMAC-SHA256 work factor recommended by OWASP (2023). */
export const PASSPHRASE_ITERATIONS = 600_000;

async function derive(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const base = await crypto.subtle.importKey(
    'raw',
    utf8.encode(passphrase.normalize('NFKC')) as Uint8Array<ArrayBuffer>,
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function sealWithPassphrase(
  value: unknown,
  passphrase: string,
  iterations = PASSPHRASE_ITERATIONS,
): Promise<PassphraseSealed> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(passphrase, salt, iterations);
  const plain = utf8.encode(JSON.stringify(value)) as Uint8Array<ArrayBuffer>;
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return {
    v: 1,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: toBase64Url(salt) },
    iv: toBase64Url(iv),
    data: toBase64Url(new Uint8Array(cipher)),
  };
}

/** Throws when the passphrase is wrong or the blob was changed. */
export async function openWithPassphrase<T = unknown>(
  sealed: PassphraseSealed,
  passphrase: string,
): Promise<T> {
  const key = await derive(passphrase, fromBase64Url(sealed.kdf.salt), sealed.kdf.iterations);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(sealed.iv) },
    key,
    fromBase64Url(sealed.data),
  );
  return JSON.parse(utf8.decode(new Uint8Array(plain))) as T;
}

const ALGO = { name: 'Ed25519' } as const;

async function identityOf(privateKey: CryptoKey, raw: Uint8Array): Promise<SigningIdentity> {
  const publicKey = toBase64Url(raw);
  return { keyId: (await sha256(publicKey)).slice(0, 16), publicKey, privateKey };
}

/**
 * A signing key that can leave the device, for a recovery kit only: device keys never
 * can. `secret` is its PKCS #8 form, base64url.
 */
export async function generateExportableSigningIdentity(): Promise<{
  identity: SigningIdentity;
  secret: string;
}> {
  const pair = (await crypto.subtle.generateKey(ALGO, true, ['sign', 'verify'])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const secret = toBase64Url(
    new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey)),
  );
  return { identity: await identityOf(pair.privateKey, raw), secret };
}

/** The signing key a recovery kit holds, from its PKCS #8 form and its public key. */
export async function importSigningIdentity(
  secret: string,
  publicKey: string,
): Promise<SigningIdentity> {
  const privateKey = await crypto.subtle.importKey('pkcs8', fromBase64Url(secret), ALGO, false, [
    'sign',
  ]);
  return identityOf(privateKey, fromBase64Url(publicKey));
}
