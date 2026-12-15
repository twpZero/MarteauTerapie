import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { awardOf } from '../recognition';
import { can } from '../tenancy';
import { didKey, verificationMethod } from './didKey';
import { achievementId } from './ids';
import { credentialsProjection, issuerOf, learnerKey, tenantCredentials } from './state';
import type { SignedCredential } from './types';

type Payload = Record<string, unknown>;
const MAX_CREDENTIAL = 32_000;

const isKey = (v: unknown) => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);
const text = (v: unknown, field: string): string[] =>
  typeof v === 'string' && v.length > 0 && v.length <= 200 ? [] : [`${field} is required`];

function credentialErrors(p: unknown): string[] {
  const c = (p as Payload).credential as Partial<SignedCredential> | undefined;
  if (!c || typeof c !== 'object') return ['credential is required'];
  if (JSON.stringify(c).length > MAX_CREDENTIAL) return ['credential is too large'];
  const ok =
    typeof c.issuer?.id === 'string' &&
    typeof c.credentialSubject?.id === 'string' &&
    typeof c.credentialSubject.achievement?.id === 'string' &&
    typeof c.proof?.verificationMethod === 'string';
  return ok ? [] : ['credential is not an Open Badges credential with a proof'];
}

const canIssue = (e: DomainEvent, state: StateView) =>
  can(state, e.context.tenant, e.actor, 'credentials.issue');

function canRequest(e: DomainEvent, state: StateView): boolean {
  const tenant = e.context.tenant;
  const p = e.payload as Payload;
  const award = awardOf(state, tenant, e.actor, String(p.badge));
  if (!issuerOf(state, tenant) || !award || award.revoked || award.event !== p.award) return false;
  const t = tenantCredentials(state, tenant);
  if (t.requests[e.object.id]) return false;
  // One request per award: a later award (after a revocation) can be asked for again.
  return !Object.values(t.requests).some(
    (r) => r.user === e.actor && r.badge === p.badge && r.award === p.award,
  );
}

/** The credential must be for this request, from the organisation's current issuer key. */
function canPublish(e: DomainEvent, state: StateView): boolean {
  const tenant = e.context.tenant;
  const issuer = issuerOf(state, tenant);
  const request = tenantCredentials(state, tenant).requests[e.object.id];
  const learner = request && learnerKey(state, request.user);
  if (!canIssue(e, state) || !issuer || !request || request.issued || !learner) return false;
  const c = (e.payload as Payload).credential as SignedCredential;
  return (
    c.issuer.id === issuer.did &&
    c.proof.verificationMethod === verificationMethod(issuer.publicKey) &&
    c.credentialSubject.id === didKey(learner) &&
    c.credentialSubject.achievement.id === achievementId(tenant, request.badge)
  );
}

export const credentialsModule = defineModule({
  id: 'credentials',
  eventTypes: {
    'credentials.issuer.created': {
      verb: Verbs.created,
      validate: (p) =>
        isKey((p as Payload).publicKey) ? [] : ['publicKey must be an Ed25519 key'],
      authorize: canIssue,
    },
    'credentials.credential.requested': {
      verb: 'http://adlnet.gov/expapi/verbs/asked',
      validate: (p) => [
        ...text((p as Payload).badge, 'badge'),
        ...text((p as Payload).award, 'award'),
      ],
      authorize: canRequest,
    },
    'credentials.credential.issued': {
      verb: Verbs.earned,
      validate: credentialErrors,
      authorize: canPublish,
    },
  },
  projections: [credentialsProjection],
});
