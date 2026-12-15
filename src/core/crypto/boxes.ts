import { fromBase64Url, toBase64Url, utf8 } from './encoding';

/**
 * A device's encryption key pair (X25519), used to receive keys from other devices.
 * The private key is not extractable: it can derive secrets but never be read.
 */
export interface BoxKeyPair {
  publicKey: string;
  privateKey: CryptoKey;
}

/** A secret encrypted for one box: ephemeral key agreement, HKDF-SHA256, AES-GCM. */
export interface Wrapped {
  epk: string;
  iv: string;
  data: string;
}

const X25519 = { name: 'X25519' } as const;
const INFO = utf8.encode('marteauterapie/box/v1');

export async function generateBoxKeyPair(): Promise<BoxKeyPair> {
  const pair = (await crypto.subtle.generateKey(X25519, false, ['deriveBits'])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { publicKey: toBase64Url(raw), privateKey: pair.privateKey };
}

async function aesKey(shared: ArrayBuffer, epk: string, recipient: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: utf8.encode(`${epk}.${recipient}`), info: INFO },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

const importPublic = (key: string) =>
  crypto.subtle.importKey('raw', fromBase64Url(key), X25519, false, []);

export async function wrapFor(recipient: string, secret: Uint8Array): Promise<Wrapped> {
  const eph = (await crypto.subtle.generateKey(X25519, true, ['deriveBits'])) as CryptoKeyPair;
  const epk = toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey)));
  const shared = await crypto.subtle.deriveBits(
    { name: 'X25519', public: await importPublic(recipient) },
    eph.privateKey,
    256,
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKey(shared, epk, recipient);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, secret as BufferSource);
  return { epk, iv: toBase64Url(iv), data: toBase64Url(new Uint8Array(data)) };
}

export async function unwrapWith(box: BoxKeyPair, wrapped: Wrapped): Promise<Uint8Array> {
  const shared = await crypto.subtle.deriveBits(
    { name: 'X25519', public: await importPublic(wrapped.epk) },
    box.privateKey,
    256,
  );
  const key = await aesKey(shared, wrapped.epk, box.publicKey);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(wrapped.iv) },
    key,
    fromBase64Url(wrapped.data),
  );
  return new Uint8Array(plain);
}
