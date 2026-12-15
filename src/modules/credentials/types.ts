import type { DataIntegrityProof } from './proof';

/** The organisation as an Open Badges issuer: a did:key whose private key stays on one device. */
export interface Issuer {
  publicKey: string;
  did: string;
  createdBy: string;
  at: string;
}

/** An Open Badges 3.0 credential with its Data Integrity proof. */
export type SignedCredential = Record<string, unknown> & {
  '@context': string[];
  id: string;
  issuer: { id: string; type: string[]; name: string };
  credentialSubject: { id: string; type: string[]; achievement: { id: string } };
  proof: DataIntegrityProof;
};

export interface CredentialRequest {
  id: string;
  user: string;
  badge: string;
  /** The award event the credential is for. */
  award: string;
  at: string;
  issued?: { by: string; at: string; credential: SignedCredential };
}

export interface TenantCredentials {
  issuer?: Issuer;
  requests: Record<string, CredentialRequest>;
}

export interface CredentialsState {
  tenants: Record<string, TenantCredentials>;
}
