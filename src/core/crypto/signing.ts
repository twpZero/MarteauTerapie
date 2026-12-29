import { canonicalize } from '../events/canonical';
import type { DomainEvent } from '../events/types';
import { fromBase64Url, sha256, toBase64Url, utf8 } from './encoding';

export interface SigningIdentity {
  /** Stable id of the public key (hash of the raw key). */
  keyId: string;
  publicKey: string;
  privateKey: CryptoKey;
}

const ALGO = { name: 'Ed25519' } as const;

export async function generateSigningIdentity(): Promise<SigningIdentity> {
  // Private key is not extractable: it can sign, be stored in IndexedDB, but never be read.
  const pair = (await crypto.subtle.generateKey(ALGO, false, ['sign', 'verify'])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const publicKey = toBase64Url(raw);
  return { keyId: (await sha256(publicKey)).slice(0, 16), publicKey, privateKey: pair.privateKey };
}

function signedBytes(event: DomainEvent): Uint8Array<ArrayBuffer> {
  const { sig: _sig, ...rest } = event;
  return utf8.encode(canonicalize(rest)) as Uint8Array<ArrayBuffer>;
}

export async function signEvent(
  event: DomainEvent,
  identity: SigningIdentity,
): Promise<DomainEvent> {
  const unsigned = { ...event, signer: identity.publicKey };
  const sig = await crypto.subtle.sign(ALGO, identity.privateKey, signedBytes(unsigned));
  return { ...unsigned, sig: toBase64Url(new Uint8Array(sig)) };
}

/**
 * Checks the signature against `publicKey`, by default the key the event names as signer.
 * This proves integrity only: whether that key belongs to `event.actor` is checked by the
 * identity module's guard, in history order.
 */
export async function verifyEvent(
  event: DomainEvent,
  publicKey: string | undefined = event.signer,
): Promise<boolean> {
  if (!event.sig || !publicKey) return false;
  try {
    const key = await crypto.subtle.importKey('raw', fromBase64Url(publicKey), ALGO, false, [
      'verify',
    ]);
    return await crypto.subtle.verify(ALGO, key, fromBase64Url(event.sig), signedBytes(event));
  } catch {
    return false;
  }
}

/** Signs a text that travels on its own, outside the event log. */
export async function signText(text: string, identity: SigningIdentity): Promise<string> {
  const bytes = utf8.encode(text) as Uint8Array<ArrayBuffer>;
  return toBase64Url(new Uint8Array(await crypto.subtle.sign(ALGO, identity.privateKey, bytes)));
}

export async function verifyText(text: string, sig: string, publicKey: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey('raw', fromBase64Url(publicKey), ALGO, false, [
      'verify',
    ]);
    const bytes = utf8.encode(text) as Uint8Array<ArrayBuffer>;
    return await crypto.subtle.verify(ALGO, key, fromBase64Url(sig), bytes);
  } catch {
    return false;
  }
}
