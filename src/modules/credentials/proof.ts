import jsonld from 'jsonld';
import { fromBase64Url, type SigningIdentity } from '@/core';
import { documentLoader } from './contexts';
import { fromMultibase, multibase, publicKeyOfDid, verificationMethod } from './didKey';

/**
 * Data Integrity proofs with the eddsa-rdfc-2022 cryptosuite (W3C VC Data Integrity EdDSA
 * Cryptosuites v1.0), the format Open Badges 3.0 conformance tests for Ed25519 keys.
 * Loaded on demand: the JSON-LD canonicaliser is large.
 */

export const CRYPTOSUITE = 'eddsa-rdfc-2022' as const;

export interface DataIntegrityProof {
  type: 'DataIntegrityProof';
  cryptosuite: typeof CRYPTOSUITE;
  created: string;
  verificationMethod: string;
  proofPurpose: 'assertionMethod';
  proofValue: string;
}

export type Document = Record<string, unknown> & { '@context': unknown };
export type Signed<T extends Document = Document> = T & { proof: DataIntegrityProof };

export interface ProofOptions {
  /** Extra contexts (tests only); the bundled ones cover Open Badges. */
  contexts?: Record<string, unknown>;
}

/** Something that signs bytes with an Ed25519 key: a WebCrypto key in the app. */
export interface Signer {
  publicKey: string;
  sign(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array>;
}

export const webCryptoSigner = (identity: SigningIdentity): Signer => ({
  publicKey: identity.publicKey,
  sign: async (data) =>
    new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, identity.privateKey, data)),
});

async function hashOf(doc: unknown, options: ProofOptions): Promise<Uint8Array> {
  const nquads = await jsonld.canonize(doc, {
    algorithm: 'RDFC-1.0',
    format: 'application/n-quads',
    documentLoader: documentLoader(options.contexts),
    safe: true,
  });
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nquads)));
}

/** The bytes signed: hash of the proof options, then hash of the document. */
async function signedData(
  document: Document,
  config: Omit<DataIntegrityProof, 'proofValue'>,
  options: ProofOptions,
): Promise<Uint8Array<ArrayBuffer>> {
  const [proofHash, docHash] = await Promise.all([
    hashOf({ ...config, '@context': document['@context'] }, options),
    hashOf(document, options),
  ]);
  return new Uint8Array([...proofHash, ...docHash]);
}

export async function sign<T extends Document>(
  document: T,
  signer: Signer,
  created: string,
  options: ProofOptions = {},
): Promise<Signed<T>> {
  const { proof: _ignored, ...unsecured } = document as T & { proof?: unknown };
  const config = {
    type: 'DataIntegrityProof' as const,
    cryptosuite: CRYPTOSUITE,
    created,
    verificationMethod: verificationMethod(signer.publicKey),
    proofPurpose: 'assertionMethod' as const,
  };
  const signature = await signer.sign(await signedData(unsecured as T, config, options));
  return { ...(unsecured as T), proof: { ...config, proofValue: multibase(signature) } };
}

export type Verification =
  | { ok: true; signer: string }
  | { ok: false; reason: 'no-proof' | 'unsupported' | 'bad-key' | 'bad-signature' | 'invalid' };

/** Checks the proof against the did:key it names. Who that key belongs to is for the caller. */
export async function verify(document: unknown, options: ProofOptions = {}): Promise<Verification> {
  if (!document || typeof document !== 'object') return { ok: false, reason: 'invalid' };
  const { proof, ...unsecured } = document as Document & { proof?: Partial<DataIntegrityProof> };
  if (!proof || typeof proof !== 'object') return { ok: false, reason: 'no-proof' };
  if (proof.type !== 'DataIntegrityProof' || proof.cryptosuite !== CRYPTOSUITE) {
    return { ok: false, reason: 'unsupported' };
  }
  if (proof.proofPurpose !== 'assertionMethod' || typeof proof.proofValue !== 'string') {
    return { ok: false, reason: 'invalid' };
  }
  let publicKey: string;
  try {
    publicKey = publicKeyOfDid(proof.verificationMethod ?? '');
  } catch {
    return { ok: false, reason: 'bad-key' };
  }
  try {
    const { proofValue, ...config } = proof as DataIntegrityProof;
    const data = await signedData(unsecured as Document, config, options);
    const key = await crypto.subtle.importKey(
      'raw',
      fromBase64Url(publicKey),
      { name: 'Ed25519' },
      false,
      ['verify'],
    );
    const ok = await crypto.subtle.verify(
      { name: 'Ed25519' },
      key,
      fromMultibase(proofValue),
      data,
    );
    return ok ? { ok: true, signer: publicKey } : { ok: false, reason: 'bad-signature' };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
