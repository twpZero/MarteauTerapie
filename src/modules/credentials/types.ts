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
  credentialSubject: {
    id: string;
    type: string[];
    achievement: { id: string };
    identifier?: IdentityObject[];
  };
  proof: DataIntegrityProof;
};

/** What a credential can be for: a badge of the organisation, or a step in the trainer programme. */
export const CREDENTIAL_KINDS = [
  'badge',
  'trainer-badge',
  'trainer-achievement',
  'trainer-grade',
] as const;
export type CredentialKind = (typeof CREDENTIAL_KINDS)[number];

/**
 * Who the credential is for, besides their key: a name in clear, chosen by the holder, and
 * an email hashed with a salt on their device, so it can be checked but never read.
 */
export interface Recipient {
  name: string;
  email?: { hash: string; salt: string };
}

/** Open Badges 3.0 IdentityObject. */
export interface IdentityObject {
  type: 'IdentityObject';
  identityHash: string;
  identityType: string;
  hashed: boolean;
  salt?: string;
}

export interface CredentialRequest {
  id: string;
  user: string;
  kind: CredentialKind;
  /** The badge, micro-badge or achievement id, or the grade number */
  badge: string;
  recipient?: Recipient;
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
