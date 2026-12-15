import { fromBase64Url, toBase64Url, utf8 } from './encoding';

/** Encrypted JSON blob: what leaves the device. */
export interface Sealed {
  v: 1;
  keyId: string;
  iv: string;
  data: string;
}

export interface SymmetricKey {
  keyId: string;
  key: CryptoKey;
}

export async function generateSymmetricKey(keyId: string): Promise<SymmetricKey> {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  return { keyId, key };
}

export async function exportSymmetricKey(k: SymmetricKey): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', k.key)));
}

export async function importSymmetricKey(keyId: string, raw: string): Promise<SymmetricKey> {
  const key = await crypto.subtle.importKey('raw', fromBase64Url(raw), 'AES-GCM', true, [
    'encrypt',
    'decrypt',
  ]);
  return { keyId, key };
}

export async function seal(value: unknown, k: SymmetricKey): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = utf8.encode(JSON.stringify(value));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, plain);
  return { v: 1, keyId: k.keyId, iv: toBase64Url(iv), data: toBase64Url(new Uint8Array(cipher)) };
}

export async function open<T = unknown>(sealed: Sealed, k: SymmetricKey): Promise<T> {
  if (sealed.keyId !== k.keyId) throw new Error(`Wrong key: expected ${sealed.keyId}`);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(sealed.iv) },
    k.key,
    fromBase64Url(sealed.data),
  );
  return JSON.parse(utf8.decode(new Uint8Array(plain))) as T;
}
