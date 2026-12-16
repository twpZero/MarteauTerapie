import { defineProjection, type DomainEvent, type StateView } from '@/core';
import { identityOf } from '../identity';
import { didKey } from './didKey';
import type {
  CredentialKind,
  CredentialRequest,
  Recipient,
  CredentialsState,
  SignedCredential,
  TenantCredentials,
} from './types';

export const CREDENTIALS = 'credentials';
export const credentialsOf = (state: StateView) => state.get<CredentialsState>(CREDENTIALS);

const EMPTY: TenantCredentials = { requests: {} };
export const tenantCredentials = (state: StateView, tenant: string): TenantCredentials =>
  credentialsOf(state).tenants[tenant] ?? EMPTY;

export const issuerOf = (state: StateView, tenant: string) =>
  tenantCredentials(state, tenant).issuer;

/** A learner's subject id: the did:key of the key their profile was registered with. */
export function learnerKey(state: StateView, user: string): string | undefined {
  return identityOf(state).users[user]?.keys[0];
}

export function requestsOf(state: StateView, tenant: string, user: string): CredentialRequest[] {
  return Object.values(tenantCredentials(state, tenant).requests).filter((r) => r.user === user);
}

/** The latest request for a badge (or a trainer step of `kind`), issued or not. */
export function requestFor(
  state: StateView,
  tenant: string,
  user: string,
  badge: string,
  kind: CredentialKind = 'badge',
): CredentialRequest | undefined {
  return requestsOf(state, tenant, user)
    .filter((r) => r.badge === badge && r.kind === kind)
    .sort((a, b) => a.at.localeCompare(b.at))
    .at(-1);
}

export const pendingRequests = (state: StateView, tenant: string) =>
  Object.values(tenantCredentials(state, tenant).requests).filter((r) => !r.issued);

type Payload = Record<string, unknown>;

const update = (
  s: CredentialsState,
  tenant: string,
  f: (t: TenantCredentials) => TenantCredentials,
): CredentialsState => ({
  tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? EMPTY) },
});

export const credentialsProjection = defineProjection<CredentialsState>({
  name: CREDENTIALS,
  initial: () => ({ tenants: {} }),
  apply(s, e: DomainEvent) {
    const tenant = e.context.tenant;
    const p = (e.payload ?? {}) as Payload;
    switch (e.type) {
      case 'credentials.issuer.created': {
        const publicKey = String(p.publicKey);
        return update(s, tenant, (t) => ({
          ...t,
          issuer: { publicKey, did: didKey(publicKey), createdBy: e.actor, at: e.time },
        }));
      }
      case 'credentials.credential.requested': {
        const request: CredentialRequest = {
          id: e.object.id,
          user: e.actor,
          kind: (p.kind as CredentialKind | undefined) ?? 'badge',
          badge: String(p.badge),
          award: String(p.award),
          ...(p.recipient ? { recipient: p.recipient as Recipient } : {}),
          at: e.time,
        };
        return update(s, tenant, (t) => ({
          ...t,
          requests: { ...t.requests, [request.id]: request },
        }));
      }
      case 'credentials.credential.issued': {
        return update(s, tenant, (t) => {
          const request = t.requests[e.object.id];
          if (!request) return t;
          const issued = { by: e.actor, at: e.time, credential: p.credential as SignedCredential };
          return { ...t, requests: { ...t.requests, [request.id]: { ...request, issued } } };
        });
      }
      default:
        return s;
    }
  },
});
