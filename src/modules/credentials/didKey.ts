import { fromBase64Url, toBase64Url } from '@/core';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
/** Multicodec prefixes (varint) for Ed25519 keys. */
const ED25519_PUB = [0xed, 0x01];
const ED25519_PRIV = [0x80, 0x26];

export function base58btc(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (const byte of bytes.slice(zeros)) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i]! << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return (
    '1'.repeat(zeros) +
    digits
      .reverse()
      .map((d) => ALPHABET[d])
      .join('')
  );
}

export function fromBase58btc(text: string): Uint8Array<ArrayBuffer> {
  let zeros = 0;
  while (zeros < text.length && text[zeros] === '1') zeros++;
  const bytes: number[] = [];
  for (const char of text.slice(zeros)) {
    let carry = ALPHABET.indexOf(char);
    if (carry < 0) throw new Error('Not base58btc');
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i]! * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  return new Uint8Array([...new Array<number>(zeros).fill(0), ...bytes.reverse()]);
}

/** Multibase ("z" + base58btc). */
export const multibase = (bytes: Uint8Array) => `z${base58btc(bytes)}`;

export function fromMultibase(value: string): Uint8Array<ArrayBuffer> {
  if (!value.startsWith('z')) throw new Error('Only base58btc multibase is supported');
  return fromBase58btc(value.slice(1));
}

/** Multikey for an Ed25519 public key ("z6Mk…"), from our base64url raw key. */
export function publicKeyMultibase(publicKey: string): string {
  return multibase(new Uint8Array([...ED25519_PUB, ...fromBase64Url(publicKey)]));
}

/** did:key for an Ed25519 public key: the identifier is the key itself, nothing to host. */
export function didKey(publicKey: string): string {
  return `did:key:${publicKeyMultibase(publicKey)}`;
}

/** The did:key's one verification method: "did:key:z6Mk…#z6Mk…". */
export function verificationMethod(publicKey: string): string {
  const mb = publicKeyMultibase(publicKey);
  return `did:key:${mb}#${mb}`;
}

/** Raw public key (base64url) from a did:key or its verification method. */
export function publicKeyOfDid(did: string): string {
  const match = /^did:key:(z[1-9A-HJ-NP-Za-km-z]+)(#\1)?$/.exec(did);
  if (!match) throw new Error('Not an Ed25519 did:key');
  const bytes = fromMultibase(match[1]!);
  if (bytes.length !== 34 || bytes[0] !== ED25519_PUB[0] || bytes[1] !== ED25519_PUB[1]) {
    throw new Error('Not an Ed25519 did:key');
  }
  return toBase64Url(bytes.slice(2));
}

/** Ed25519 seed from a secretKeyMultibase (test vectors only: our keys never leave WebCrypto). */
export function seedOfSecretMultibase(value: string): Uint8Array<ArrayBuffer> {
  const bytes = fromMultibase(value);
  if (bytes[0] !== ED25519_PRIV[0] || bytes[1] !== ED25519_PRIV[1]) throw new Error('Not Ed25519');
  return bytes.slice(2);
}
