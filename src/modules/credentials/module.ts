import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { awardOf } from '../recognition';
import { can } from '../tenancy';
import { trainerOf } from '../trainers';
import { didKey, verificationMethod } from './didKey';
import { identifiersOf } from './credential';
import { achievementId, achievementKey } from './ids';
import { credentialsProjection, issuerOf, learnerKey, tenantCredentials } from './state';
import {
  CREDENTIAL_KINDS,
  type CredentialKind,
  type Recipient,
  type SignedCredential,
} from './types';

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

const SALT = /^[A-Za-z0-9_-]{16,64}$/;
const HASH = /^sha256\$[0-9a-f]{64}$/;

function recipientErrors(v: unknown): string[] {
  if (v === undefined) return [];
  const r = v as Partial<Recipient> | null;
  if (!r || typeof r !== 'object') return ['recipient must be an object'];
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const errors = name && name.length <= 120 ? [] : ['recipient name: 1 to 120 characters'];
  if (r.email !== undefined) {
    const e = r.email as Partial<NonNullable<Recipient['email']>> | null;
    // Only a salted hash: an email in clear would be readable by every member.
    const ok = !!e && HASH.test(String(e.hash)) && SALT.test(String(e.salt));
    if (!ok) errors.push('recipient email must be a salted sha256 hash');
  }
  return errors;
}

function requestErrors(p: unknown): string[] {
  const v = p as Payload;
  return [
    ...text(v.badge, 'badge'),
    ...text(v.award, 'award'),
    ...(v.kind === undefined || CREDENTIAL_KINDS.includes(v.kind as CredentialKind)
      ? []
      : ['unknown kind']),
    ...recipientErrors(v.recipient),
  ];
}

/** The event that awarded what the request is for, if the requester still holds it. */
function heldAward(
  state: StateView,
  tenant: string,
  user: string,
  kind: CredentialKind,
  id: string,
): string | undefined {
  if (kind === 'badge') {
    const award = awardOf(state, tenant, user, id);
    return award && !award.revoked ? award.event : undefined;
  }
  const trainer = trainerOf(state, tenant, user);
  if (!trainer) return undefined;
  if (kind === 'trainer-badge') return trainer.badges[id]?.event;
  if (kind === 'trainer-achievement') return trainer.achievements[id]?.event;
  return trainer.grades.find((g) => String(g.grade) === id)?.event;
}

function canRequest(e: DomainEvent, state: StateView): boolean {
  const tenant = e.context.tenant;
  const p = e.payload as Payload;
  const kind = (p.kind as CredentialKind | undefined) ?? 'badge';
  if (!issuerOf(state, tenant)) return false;
  const event = heldAward(state, tenant, e.actor, kind, String(p.badge));
  if (!event || event !== p.award) return false;
  const t = tenantCredentials(state, tenant);
  if (t.requests[e.object.id]) return false;
  // One request per award: a later award (after a revocation) can be asked for again.
  return !Object.values(t.requests).some(
    (r) => r.user === e.actor && r.kind === kind && r.badge === p.badge && r.award === p.award,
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
  // The recipient is the one the holder asked for, nobody else.
  const named = request.recipient
    ? JSON.stringify(c.credentialSubject.identifier) ===
      JSON.stringify(identifiersOf(request.recipient))
    : c.credentialSubject.identifier === undefined;
  return (
    named &&
    c.issuer.id === issuer.did &&
    c.proof.verificationMethod === verificationMethod(issuer.publicKey) &&
    c.credentialSubject.id === didKey(learner) &&
    c.credentialSubject.achievement.id ===
      achievementId(tenant, achievementKey(request.kind, request.badge))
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
      validate: requestErrors,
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
