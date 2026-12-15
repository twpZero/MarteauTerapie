import {
  defineModule,
  defineProjection,
  Verbs,
  type EventDraft,
  type Sealed,
  type StateView,
  type Wrapped,
} from '@/core';
import { groupsState } from '../groups';
import { can, memberOf, tenancyOf } from '../tenancy';
import { coachingReaders } from '../trainers';

/**
 * Keys for private records (attendance, evaluations). Each device publishes a box key.
 * The staff key is wrapped for every staff device; each learner's member key is wrapped
 * for that learner's devices and for the stats viewers of their groups, and escrowed under
 * the staff key. So staff read every record, a group viewer reads its learners' records,
 * and a learner reads only their own. Key material never appears in clear in the log.
 *
 * A trainer's coaching key (M13) is apart: it is wrapped only for the trainer, their
 * coaches and the programme's managers, and never escrowed under the staff key, so other
 * teachers cannot read a trainer's logbook or observations.
 */
export type KeyPurpose = 'staff' | 'member' | 'coaching';

export interface KeyInfo {
  keyId: string;
  purpose: KeyPurpose;
  /** The learner (member keys) or the trainer (coaching keys). */
  member?: string;
  createdBy: string;
  /** The key wrapped for each box (device public key) that received it. */
  shares: Record<string, Wrapped>;
  /** The key sealed under staff keys, by staff key id (member keys only). */
  escrows: Record<string, Sealed>;
}

export interface KeyringTenant {
  /** Device public key -> owner. */
  boxes: Record<string, string>;
  keys: Record<string, KeyInfo>;
  /** Key ids, oldest first. The last staff key (or member key) is the current one. */
  order: string[];
}

export interface KeyringState {
  tenants: Record<string, KeyringTenant>;
}

export interface BoxPayload {
  publicKey: string;
}

export type SharePayload = { purpose: KeyPurpose; member?: string } & (
  { box: string; wrapped: Wrapped } | { escrow: string; sealed: Sealed }
);

export const KEYRING = 'keyring';
const EMPTY: KeyringTenant = { boxes: {}, keys: {}, order: [] };

export const keyringOf = (state: StateView, tenant: string): KeyringTenant =>
  state.get<KeyringState>(KEYRING).tenants[tenant] ?? EMPTY;

export const keepsRecords = (state: StateView, tenant: string, userId: string) =>
  can(state, tenant, userId, 'records.keep');

/** Stats viewers of the groups a learner belongs to. */
export function viewersOf(state: StateView, tenant: string, learner: string): string[] {
  const viewers = new Set<string>();
  for (const g of Object.values(groupsState(state).groups)) {
    if (g.tenant !== tenant || g.archived || g.members[learner] !== 'member') continue;
    Object.entries(g.members)
      .filter(([u, role]) => role === 'viewer' && memberOf(state, tenant, u))
      .forEach(([u]) => viewers.add(u));
  }
  return [...viewers].sort();
}

/** May `reader` hold the keys of `learner`'s records? */
export function readsRecordsOf(
  state: StateView,
  tenant: string,
  reader: string,
  learner: string,
): boolean {
  return (
    reader === learner ||
    keepsRecords(state, tenant, reader) ||
    viewersOf(state, tenant, learner).includes(reader)
  );
}

export function boxesOf(ring: KeyringTenant, userId: string): string[] {
  return Object.entries(ring.boxes)
    .filter(([, owner]) => owner === userId)
    .map(([box]) => box);
}

export function staffKeys(ring: KeyringTenant): KeyInfo[] {
  return ring.order.map((id) => ring.keys[id]!).filter((k) => k.purpose === 'staff');
}

export function memberKeys(ring: KeyringTenant, userId: string): KeyInfo[] {
  return ring.order
    .map((id) => ring.keys[id]!)
    .filter((k) => k.purpose === 'member' && k.member === userId);
}

/** A staff key that reached a device of someone no longer on the staff must be replaced. */
export function staffKeyExposed(state: StateView, tenant: string, key: KeyInfo): boolean {
  const ring = keyringOf(state, tenant);
  return Object.keys(key.shares).some((box) => {
    const owner = ring.boxes[box];
    return !owner || !keepsRecords(state, tenant, owner);
  });
}

/** The staff key to seal with, or undefined when a new one is needed. */
export function currentStaffKey(state: StateView, tenant: string): KeyInfo | undefined {
  const current = staffKeys(keyringOf(state, tenant)).at(-1);
  return current && !staffKeyExposed(state, tenant, current) ? current : undefined;
}

/** A member key that reached a device of someone no longer entitled to the learner's records. */
export function memberKeyExposed(state: StateView, tenant: string, key: KeyInfo): boolean {
  const ring = keyringOf(state, tenant);
  return Object.keys(key.shares).some((box) => {
    const owner = ring.boxes[box];
    return !owner || !readsRecordsOf(state, tenant, owner, key.member!);
  });
}

/**
 * The member key to seal with, or undefined when a new one is needed: none yet, the
 * current one is escrowed only under a replaced staff key (former staff could read it), or
 * it reached a former viewer of the learner's groups.
 */
export function currentMemberKey(
  state: StateView,
  tenant: string,
  userId: string,
): KeyInfo | undefined {
  const staff = currentStaffKey(state, tenant);
  const current = memberKeys(keyringOf(state, tenant), userId).at(-1);
  return staff && current?.escrows[staff.keyId] && !memberKeyExposed(state, tenant, current)
    ? current
    : undefined;
}

export function coachingKeys(ring: KeyringTenant, trainer: string): KeyInfo[] {
  return ring.order
    .map((id) => ring.keys[id]!)
    .filter((k) => k.purpose === 'coaching' && k.member === trainer);
}

/** A coaching key that reached someone no longer coaching or managing the trainer. */
export function coachingKeyExposed(state: StateView, tenant: string, key: KeyInfo): boolean {
  const ring = keyringOf(state, tenant);
  const readers = coachingReaders(state, tenant, key.member!);
  return Object.keys(key.shares).some((box) => {
    const owner = ring.boxes[box];
    return !owner || !readers.includes(owner);
  });
}

/** The coaching key to seal a trainer's records with, or undefined when a new one is needed. */
export function currentCoachingKey(
  state: StateView,
  tenant: string,
  trainer: string,
): KeyInfo | undefined {
  const current = coachingKeys(keyringOf(state, tenant), trainer).at(-1);
  return current && !coachingKeyExposed(state, tenant, current) ? current : undefined;
}

/**
 * Coaching keys `userId` should pass on: every key of each trainer they read, to the boxes
 * of that trainer's readers that lack it (a new coach, a new device). Only key holders can
 * do it, so any reader's device may.
 */
export function coachingPlan(
  state: StateView,
  tenant: string,
  userId: string,
): { keyId: string; box: string }[] {
  const ring = keyringOf(state, tenant);
  const shares: { keyId: string; box: string }[] = [];
  const byTrainer = new Map<string, string[]>();
  for (const id of ring.order) {
    const key = ring.keys[id]!;
    if (key.purpose !== 'coaching') continue;
    const trainer = key.member!;
    if (!byTrainer.has(trainer)) byTrainer.set(trainer, coachingReaders(state, tenant, trainer));
    const readers = byTrainer.get(trainer)!;
    if (!readers.includes(userId)) continue;
    readers
      .flatMap((u) => boxesOf(ring, u))
      .filter((box) => !key.shares[box])
      .forEach((box) => shares.push({ keyId: id, box }));
  }
  return shares;
}

/**
 * What a staff device should do next: replace the staff key, give a key to members who
 * have none (so they can seal their own records, such as learning time), then wrap keys
 * for boxes.
 */
export interface KeyringPlan {
  newStaffKey: boolean;
  newMemberKeys: string[];
  shares: { keyId: string; box: string }[];
}

export function keyringPlan(state: StateView, tenant: string): KeyringPlan {
  const ring = keyringOf(state, tenant);
  const staff = Object.values(tenancyOf(state).tenants[tenant]?.members ?? {})
    .map((m) => m.userId)
    .filter((u) => keepsRecords(state, tenant, u));
  const shares: KeyringPlan['shares'] = [];
  const share = (key: KeyInfo, users: string[]) =>
    users
      .flatMap((u) => boxesOf(ring, u))
      .filter((box) => !key.shares[box])
      .forEach((box) => shares.push({ keyId: key.keyId, box }));
  // Every staff key, old ones too: they open the escrows of older records.
  staffKeys(ring).forEach((k) => share(k, staff));
  // Every key of a learner, so a new device of theirs reads their past records, and so do
  // the current viewers of their groups.
  ring.order
    .map((id) => ring.keys[id]!)
    .filter((k) => k.purpose === 'member' && memberOf(state, tenant, k.member!))
    .forEach((k) => share(k, [k.member!, ...viewersOf(state, tenant, k.member!)]));
  const staffKey = currentStaffKey(state, tenant);
  // Members whose device is ready (a published box) and who have no usable key.
  const newMemberKeys = staffKey
    ? Object.keys(tenancyOf(state).tenants[tenant]?.members ?? {})
        .filter((u) => boxesOf(ring, u).length > 0 && !currentMemberKey(state, tenant, u))
        .sort()
    : [];
  return { newStaffKey: staff.length > 0 && !staffKey, newMemberKeys, shares };
}

// ---- events ------------------------------------------------------------------

const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isWrapped = (w: unknown): w is Wrapped =>
  !!w &&
  isString((w as Wrapped).epk) &&
  isString((w as Wrapped).iv) &&
  isString((w as Wrapped).data);
const isSealed = (s: unknown): s is Sealed =>
  !!s &&
  (s as Sealed).v === 1 &&
  isString((s as Sealed).keyId) &&
  isString((s as Sealed).iv) &&
  isString((s as Sealed).data);

function shareErrors(p: unknown): string[] {
  const s = (p ?? {}) as Partial<{
    purpose: unknown;
    member: unknown;
    box: unknown;
    wrapped: unknown;
    escrow: unknown;
    sealed: unknown;
  }>;
  const errors: string[] = [];
  if (s.purpose !== 'staff' && s.purpose !== 'member' && s.purpose !== 'coaching') {
    errors.push('purpose');
  }
  if (s.purpose !== 'staff' && !isString(s.member)) errors.push('member');
  if (s.purpose === 'staff' && s.member !== undefined) errors.push('member');
  const toBox = isString(s.box) && isWrapped(s.wrapped);
  const toEscrow = isString(s.escrow) && isSealed(s.sealed);
  if (toBox === toEscrow) errors.push('either a box and a wrapped key, or an escrow');
  if (toEscrow && s.purpose !== 'member') errors.push('only member keys are escrowed');
  return errors;
}

const updateRing = (
  s: KeyringState,
  tenant: string,
  f: (r: KeyringTenant) => KeyringTenant,
): KeyringState => ({ tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? EMPTY) } });

export const keyringProjection = defineProjection<KeyringState>({
  name: KEYRING,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const tenant = e.context.tenant;
    switch (e.type) {
      case 'keyring.box.published': {
        const { publicKey } = e.payload as BoxPayload;
        return updateRing(s, tenant, (r) => ({
          ...r,
          boxes: { ...r.boxes, [publicKey]: e.actor },
        }));
      }
      case 'keyring.key.shared': {
        const p = e.payload as SharePayload;
        const keyId = e.object.id;
        return updateRing(s, tenant, (r) => {
          const known = r.keys[keyId];
          const key: KeyInfo = known ?? {
            keyId,
            purpose: p.purpose,
            ...(p.member ? { member: p.member } : {}),
            createdBy: e.actor,
            shares: {},
            escrows: {},
          };
          const next: KeyInfo =
            'box' in p
              ? { ...key, shares: { ...key.shares, [p.box]: p.wrapped } }
              : { ...key, escrows: { ...key.escrows, [p.escrow]: p.sealed } };
          return {
            ...r,
            keys: { ...r.keys, [keyId]: next },
            order: known ? r.order : [...r.order, keyId],
          };
        });
      }
      default:
        return s;
    }
  },
});

export const keyringModule = defineModule({
  id: 'keyring',
  eventTypes: {
    'keyring.box.published': {
      verb: Verbs.created,
      validate: (p) => (isString((p as Partial<BoxPayload>).publicKey) ? [] : ['publicKey']),
      authorize: (e, state) => {
        const { publicKey } = e.payload as BoxPayload;
        const ring = keyringOf(state, e.context.tenant);
        return (
          e.object.id === publicKey &&
          !!memberOf(state, e.context.tenant, e.actor) &&
          !ring.boxes[publicKey]
        );
      },
    },
    'keyring.key.shared': {
      verb: Verbs.shared,
      validate: shareErrors,
      authorize: (e, state) => {
        const tenant = e.context.tenant;
        const p = e.payload as SharePayload;
        const ring = keyringOf(state, tenant);
        const known = ring.keys[e.object.id];
        if (known && (known.purpose !== p.purpose || known.member !== p.member)) return false;
        if (p.purpose === 'coaching') {
          // Between the trainer's readers only, and never escrowed.
          const readers = coachingReaders(state, tenant, p.member!);
          return 'box' in p && readers.includes(e.actor) && readers.includes(ring.boxes[p.box]!);
        }
        if (!keepsRecords(state, tenant, e.actor)) return false;
        if (p.purpose === 'member' && !memberOf(state, tenant, p.member!)) return false;
        if ('escrow' in p) return ring.keys[p.escrow]?.purpose === 'staff';
        const owner = ring.boxes[p.box];
        if (!owner) return false;
        return p.purpose === 'staff'
          ? keepsRecords(state, tenant, owner)
          : readsRecordsOf(state, tenant, owner, p.member!);
      },
    },
  },
  projections: [keyringProjection],
});

const context = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });

export const keyringDrafts = {
  publishBox: (actor: string, tenant: string, publicKey: string): EventDraft => ({
    type: 'keyring.box.published',
    actor,
    object: { kind: 'box', id: publicKey },
    context: context(tenant),
    payload: { publicKey } satisfies BoxPayload,
  }),
  share: (actor: string, tenant: string, keyId: string, payload: SharePayload): EventDraft => ({
    type: 'keyring.key.shared',
    actor,
    object: { kind: 'key', id: keyId },
    context: context(tenant),
    payload,
  }),
};
