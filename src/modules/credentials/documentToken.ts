import {
  fromBase64Url,
  signText,
  toBase64Url,
  utf8,
  verifyText,
  type SigningIdentity,
} from '@/core';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

/**
 * What a printed certificate says, short enough for a QR code. The whole of it travels in the
 * link with the organisation's signature: nothing has to be looked up on a server.
 */
export interface DocumentClaims {
  reference: string;
  /** The person's name as printed */
  name: string;
  training: string;
  /** YYYY-MM-DD, inclusive */
  from: string;
  to: string;
  minutes: number;
  provider: string;
  /** Day it was signed */
  signed: string;
  /** RNCP or RS code of the certification the training prepares for */
  certification?: string;
  /** Last day it is valid, when the training has to be renewed */
  until?: string;
}

/** Said in what is signed, so that no other signature of the same key can pass for one. */
const PURPOSE = 'marteauterapie/document/1\n';
const TEXTS = ['reference', 'name', 'training', 'from', 'to', 'provider', 'signed'] as const;

const isClaims = (v: unknown): v is DocumentClaims => {
  const c = (v ?? {}) as Partial<Record<keyof DocumentClaims, unknown>>;
  return (
    TEXTS.every((k) => typeof c[k] === 'string') &&
    typeof c.minutes === 'number' &&
    (c.certification === undefined || typeof c.certification === 'string') &&
    (c.until === undefined || typeof c.until === 'string')
  );
};

/** `<claims>.<public key>.<signature>`, in base64url. */
export async function signDocument(claims: DocumentClaims, key: SigningIdentity): Promise<string> {
  const body = toBase64Url(utf8.encode(JSON.stringify(claims)));
  return `${body}.${key.publicKey}.${await signText(PURPOSE + body, key)}`;
}

/** What a link says, if it is as the organisation signed it. */
export async function readDocument(
  token: string,
): Promise<{ claims: DocumentClaims; publicKey: string } | undefined> {
  const [body, publicKey, sig, ...rest] = token.split('.');
  if (!body || !publicKey || !sig || rest.length) return undefined;
  if (!(await verifyText(PURPOSE + body, sig, publicKey))) return undefined;
  try {
    const claims: unknown = JSON.parse(utf8.decode(fromBase64Url(body)));
    return isClaims(claims) ? { claims, publicKey } : undefined;
  } catch {
    return undefined;
  }
}

/** A key in a form people can compare: eight groups of four, from its SHA-256. */
export const keyFingerprint = (publicKey: string) =>
  bytesToHex(sha256(fromBase64Url(publicKey)).slice(0, 16))
    .toUpperCase()
    .match(/.{4}/g)!
    .join(' ');
