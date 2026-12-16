import type { EventDraft } from '@/core';
import type { CredentialKind, Recipient, SignedCredential } from './types';

const ctx = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });

export const credentialDrafts = {
  createIssuer: (actor: string, tenant: string, publicKey: string): EventDraft => ({
    type: 'credentials.issuer.created',
    actor,
    object: { kind: 'issuer', id: tenant },
    context: ctx(tenant),
    payload: { publicKey },
  }),
  request: (
    actor: string,
    tenant: string,
    id: string,
    badge: string,
    award: string,
    options: { kind?: CredentialKind; recipient?: Recipient } = {},
  ): EventDraft => ({
    type: 'credentials.credential.requested',
    actor,
    object: { kind: 'credentialRequest', id },
    context: ctx(tenant),
    payload: {
      badge,
      award,
      ...(options.kind && options.kind !== 'badge' ? { kind: options.kind } : {}),
      ...(options.recipient ? { recipient: options.recipient } : {}),
    },
  }),
  issue: (
    actor: string,
    tenant: string,
    request: string,
    credential: SignedCredential,
  ): EventDraft => ({
    type: 'credentials.credential.issued',
    actor,
    object: { kind: 'credentialRequest', id: request },
    context: ctx(tenant),
    payload: { credential },
  }),
};
