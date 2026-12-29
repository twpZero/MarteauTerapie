import type { SigningIdentity } from '@/core';
import {
  didKey,
  type buildCredential,
  type buildTrainingCredential,
  type SignedCredential,
} from '@/modules/credentials';

export type CheckFailure =
  'no-proof' | 'unsupported' | 'bad-key' | 'bad-signature' | 'invalid' | 'not-issuer';
export type Check = { ok: true } | { ok: false; reason: CheckFailure };

/** The JSON-LD canonicaliser is large: load it only where credentials are signed or checked. */
const load = () => import('@/modules/credentials/proof');

export async function signCredential(
  unsigned: ReturnType<typeof buildCredential> | ReturnType<typeof buildTrainingCredential>,
  key: SigningIdentity,
): Promise<SignedCredential> {
  const { sign, webCryptoSigner } = await load();
  return (await sign(unsigned, webCryptoSigner(key), new Date().toISOString())) as SignedCredential;
}

/** The proof is valid and made with the key of the issuer the credential names. */
export async function verifyCredential(document: unknown): Promise<Check> {
  const v = await (await load()).verify(document);
  if (!v.ok) return v;
  const issuer = (document as { issuer?: string | { id?: string } }).issuer;
  const id = typeof issuer === 'string' ? issuer : issuer?.id;
  return id === didKey(v.signer) ? { ok: true } : { ok: false, reason: 'not-issuer' };
}

/** Device key name for an organisation's issuer key. */
export const issuerKeyName = (tenant: string) => `issuer:${tenant}`;

export function downloadJson(name: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
