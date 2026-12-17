import {
  defineModule,
  defineProjection,
  Verbs,
  type DomainEvent,
  type EventDraft,
  type StateView,
} from '@/core';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { GLOBAL_TENANT, identityOf } from '../identity';

export const ROLES = ['owner', 'admin', 'teacher', 'student', 'analyst'] as const;
export type Role = (typeof ROLES)[number];

export interface Member {
  userId: string;
  roles: Role[];
  joinedAt: string;
  /**
   * Legal name, for official documents only (certificates, verifiable badges). Sealed with
   * the member's key: present only on devices of the person and of the staff.
   */
  legalName?: string;
  /** Invite code they joined with (absent for the creator) */
  invite?: string;
  /**
   * Someone who attends without an account yet: staff record their attendance and
   * evaluations under this id, and the person takes it over later with a claim code.
   */
  guest?: Guest;
}

export interface Guest {
  name: string;
  /** SHA-256 (hex) of the current claim code; the code itself is never in the log. */
  claimHash: string;
  by: string;
  at: string;
}

/** SHA-256 (hex) of a claim code, as guests keep it. */
export const claimHash = (code: string) => bytesToHex(sha256(utf8ToBytes(code)));

/** The organisation and guest record waiting for this id, if any. */
export function guestOf(
  state: StateView,
  userId: string,
): { tenant: string; guest: Guest } | undefined {
  for (const t of Object.values(tenancyOf(state).tenants)) {
    const guest = t.members[userId]?.guest;
    if (guest) return { tenant: t.id, guest };
  }
  return undefined;
}

export interface Invite {
  code: string;
  roles: Role[];
  createdBy: string;
  expiresAt?: string;
  maxUses: number;
  uses: number;
  revoked: boolean;
  /** Joining also enrols them in the trainer programme */
  trainer?: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  createdBy: string;
  createdAt: string;
  members: Record<string, Member>;
  invites: Record<string, Invite>;
}

export interface TenancyState {
  tenants: Record<string, Tenant>;
}

/** What each role may do. Data, so it can become editable per tenant later. */
export const CAPABILITIES = {
  'tenant.manage': ['owner', 'admin'],
  'members.invite': ['owner', 'admin', 'teacher'],
  'groups.manage': ['owner', 'admin', 'teacher'],
  'content.author': ['owner', 'admin', 'teacher'],
  'content.review': ['owner', 'admin', 'teacher'],
  'access.manage': ['owner', 'admin'],
  'competencies.manage': ['owner', 'admin', 'teacher'],
  'recognition.manage': ['owner', 'admin', 'teacher'],
  'feedback.manage': ['owner', 'admin'],
  'gamification.manage': ['owner', 'admin'],
  'range.manage': ['owner', 'admin'],
  'credentials.issue': ['owner', 'admin'],
  /** Read attendance and evaluations: holders get the organisation's staff key. */
  'records.keep': ['owner', 'admin', 'teacher', 'analyst'],
  'sessions.manage': ['owner', 'admin', 'teacher'],
  /** Statistics of the whole organisation. Teachers and group viewers see their own scope. */
  'stats.view': ['owner', 'admin', 'analyst'],
  /** Make someone a stats viewer of a group, which shares its learners' records with them. */
  'stats.grant': ['owner', 'admin'],
  /** Run the trainer programme: framework, enrolment, coaches and seasons. */
  'trainers.manage': ['owner', 'admin'],
  /** Give a member who lost every device a new one, through a recovery link. */
  'accounts.recover': ['owner', 'admin'],
  /** Sign certificates of completion and set the training provider's details. */
  'time.certify': ['owner', 'admin'],
} as const satisfies Record<string, readonly Role[]>;
export type Capability = keyof typeof CAPABILITIES;

export const TENANCY = 'tenancy';
export const tenancyOf = (state: StateView) => state.get<TenancyState>(TENANCY);

export function memberOf(state: StateView, tenant: string, userId: string): Member | undefined {
  return tenancyOf(state).tenants[tenant]?.members[userId];
}

/** The member's legal name, where this device can read it. */
export const legalNameOf = (state: StateView, tenant: string, userId: string) =>
  memberOf(state, tenant, userId)?.legalName;

/** Longest legal name accepted. */
export const LEGAL_NAME_MAX = 120;

export function can(
  state: StateView,
  tenant: string,
  userId: string,
  capability: Capability,
): boolean {
  const member = memberOf(state, tenant, userId);
  const allowed: readonly Role[] = CAPABILITIES[capability];
  return !!member && member.roles.some((r) => allowed.includes(r));
}

/** Tenants a user belongs to. */
export function tenantsOf(state: StateView, userId: string): Tenant[] {
  return Object.values(tenancyOf(state).tenants).filter((t) => t.members[userId]);
}

/** Joined with an invite that makes them a trainer. */
export function invitedAsTrainer(state: StateView, tenant: string, userId: string): boolean {
  const t = tenancyOf(state).tenants[tenant];
  const code = t?.members[userId]?.invite;
  return !!code && !!t?.invites[code]?.trainer;
}

export function inviteUsable(invite: Invite | undefined, at: string): boolean {
  return (
    !!invite &&
    !invite.revoked &&
    invite.uses < invite.maxUses &&
    (!invite.expiresAt || at < invite.expiresAt)
  );
}

// ---- payloads -------------------------------------------------------------

interface NamePayload {
  name: string;
}
interface InvitePayload {
  code: string;
  roles: Role[];
  expiresAt?: string;
  maxUses: number;
  trainer?: boolean;
}
interface JoinPayload {
  code: string;
}
interface RolesPayload {
  roles: Role[];
}
interface LegalNamePayload {
  /** Empty to forget it */
  name: string;
}
interface GuestPayload {
  name: string;
  claimHash: string;
}

// ---- projection -----------------------------------------------------------

const updateTenant = (s: TenancyState, id: string, f: (t: Tenant) => Tenant): TenancyState => {
  const t = s.tenants[id];
  return t ? { tenants: { ...s.tenants, [id]: f(t) } } : s;
};
const updateMember = (t: Tenant, userId: string, f: (m: Member) => Member): Tenant => {
  const m = t.members[userId];
  return m ? { ...t, members: { ...t.members, [userId]: f(m) } } : t;
};

export const tenancyProjection = defineProjection<TenancyState>({
  name: TENANCY,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const id = e.context.tenant;
    switch (e.type) {
      case 'tenancy.tenant.created':
        return {
          tenants: {
            ...s.tenants,
            [id]: {
              id,
              name: (e.payload as NamePayload).name.trim(),
              createdBy: e.actor,
              createdAt: e.time,
              members: {
                [e.actor]: {
                  userId: e.actor,
                  roles: ['owner'],
                  joinedAt: e.time,
                },
              },
              invites: {},
            },
          },
        };
      case 'tenancy.tenant.renamed':
        return updateTenant(s, id, (t) => ({ ...t, name: (e.payload as NamePayload).name.trim() }));
      case 'tenancy.invite.created': {
        const p = e.payload as InvitePayload;
        return updateTenant(s, id, (t) => ({
          ...t,
          invites: {
            ...t.invites,
            [p.code]: {
              code: p.code,
              roles: p.roles,
              createdBy: e.actor,
              ...(p.expiresAt ? { expiresAt: p.expiresAt } : {}),
              maxUses: p.maxUses,
              uses: 0,
              revoked: false,
              ...(p.trainer ? { trainer: true } : {}),
            },
          },
        }));
      }
      case 'tenancy.invite.revoked':
        return updateTenant(s, id, (t) => {
          const invite = t.invites[e.object.id];
          return invite
            ? { ...t, invites: { ...t.invites, [invite.code]: { ...invite, revoked: true } } }
            : t;
        });
      case 'tenancy.guest.added': {
        const p = e.payload as GuestPayload;
        return updateTenant(s, id, (t) => ({
          ...t,
          members: {
            ...t.members,
            [e.object.id]: {
              userId: e.object.id,
              roles: ['student'],
              joinedAt: e.time,
              guest: { name: p.name.trim(), claimHash: p.claimHash, by: e.actor, at: e.time },
            },
          },
        }));
      }
      case 'tenancy.guest.linked':
        return updateTenant(s, id, (t) =>
          updateMember(t, e.object.id, (m) =>
            m.guest
              ? { ...m, guest: { ...m.guest, claimHash: (e.payload as GuestPayload).claimHash } }
              : m,
          ),
        );
      case 'tenancy.guest.claimed': {
        // Derived from a registration, which belongs to no organisation: find the guest's.
        const t = Object.values(s.tenants).find((x) => x.members[e.object.id]?.guest);
        return t
          ? updateTenant(s, t.id, (x) =>
              updateMember(x, e.object.id, ({ guest: _claimed, ...m }) => m),
            )
          : s;
      }
      case 'tenancy.member.joined': {
        const { code } = e.payload as JoinPayload;
        return updateTenant(s, id, (t) => {
          const invite = t.invites[code];
          if (!invite) return t;
          return {
            ...t,
            invites: { ...t.invites, [code]: { ...invite, uses: invite.uses + 1 } },
            members: {
              ...t.members,
              [e.actor]: {
                userId: e.actor,
                roles: invite.roles,
                joinedAt: e.time,
                invite: code,
              },
            },
          };
        });
      }
      case 'tenancy.member.legalNameSet': {
        const name = (e.payload as LegalNamePayload).name.trim();
        return updateTenant(s, id, (t) =>
          updateMember(t, e.object.id, ({ legalName: _old, ...m }) =>
            name ? { ...m, legalName: name } : m,
          ),
        );
      }
      case 'tenancy.member.rolesChanged':
        return updateTenant(s, id, (t) =>
          updateMember(t, e.object.id, (m) => ({ ...m, roles: (e.payload as RolesPayload).roles })),
        );
      case 'tenancy.member.removed':
        return updateTenant(s, id, (t) => {
          const { [e.object.id]: _removed, ...members } = t.members;
          return { ...t, members };
        });
      default:
        return s;
    }
  },
});

// ---- validation and authorization ----------------------------------------

const nameErrors = (p: unknown): string[] => {
  const name = (p as { name?: unknown }).name;
  if (typeof name !== 'string' || !name.trim()) return ['name is required'];
  return name.trim().length > 80 ? ['name must be at most 80 characters'] : [];
};
const rolesErrors = (roles: unknown): string[] =>
  Array.isArray(roles) && roles.length > 0 && roles.every((r) => ROLES.includes(r as Role))
    ? []
    : [`roles must be a non-empty list of ${ROLES.join(', ')}`];
/**
 * Members were once internal or external; organisations and groups now draw that line.
 * Older events keep the label: it is accepted and ignored.
 */
const legacyAffiliationErrors = (a: unknown): string[] =>
  a === undefined || a === 'internal' || a === 'external' ? [] : ['affiliation is no longer used'];
const CODE = /^[A-Za-z0-9_-]{8,64}$/;

const guestNameErrors = (p: unknown): string[] => {
  const name = (p as { name?: unknown }).name;
  return typeof name === 'string' && name.trim() && name.trim().length <= 60
    ? []
    : ['name is required, at most 60 characters'];
};
const hashErrors = (p: unknown): string[] =>
  typeof (p as { claimHash?: unknown }).claimHash === 'string' &&
  /^[0-9a-f]{64}$/.test((p as { claimHash: string }).claimHash)
    ? []
    : ['claimHash must be a SHA-256'];

const tenantOf = (e: DomainEvent, state: StateView) => tenancyOf(state).tenants[e.context.tenant];
const owners = (t: Tenant) => Object.values(t.members).filter((m) => m.roles.includes('owner'));

/** Changing someone's roles: managers only; owner role is granted/removed by owners; keep one owner. */
function mayChangeRoles(e: DomainEvent, state: StateView): boolean {
  const t = tenantOf(e, state);
  const target = t?.members[e.object.id];
  if (!t || !target || !can(state, t.id, e.actor, 'tenant.manage')) return false;
  const next = (e.payload as RolesPayload).roles;
  const touchesOwner = target.roles.includes('owner') !== next.includes('owner');
  if (touchesOwner && !t.members[e.actor]?.roles.includes('owner')) return false;
  if (target.roles.includes('owner') && !next.includes('owner') && owners(t).length === 1)
    return false;
  return true;
}

export const tenancyModule = defineModule({
  id: 'tenancy',
  eventTypes: {
    'tenancy.tenant.created': {
      verb: Verbs.created,
      validate: nameErrors,
      authorize: (e, state) =>
        e.context.tenant !== GLOBAL_TENANT &&
        e.object.id === e.context.tenant &&
        !tenantOf(e, state),
    },
    'tenancy.tenant.renamed': {
      verb: Verbs.updated,
      validate: nameErrors,
      authorize: (e, state) => can(state, e.context.tenant, e.actor, 'tenant.manage'),
    },
    'tenancy.invite.created': {
      verb: Verbs.created,
      validate: (p) => {
        const v = p as Partial<InvitePayload>;
        return [
          ...(typeof v.code === 'string' && CODE.test(v.code)
            ? []
            : ['code must be 8-64 letters, digits, - or _']),
          ...rolesErrors(v.roles),
          ...(v.roles?.includes('owner') ? ['owner cannot be granted by invite'] : []),
          ...legacyAffiliationErrors((p as { affiliation?: unknown }).affiliation),
          ...(Number.isInteger(v.maxUses) && v.maxUses! > 0
            ? []
            : ['maxUses must be a positive integer']),
          ...(v.trainer === undefined || typeof v.trainer === 'boolean'
            ? []
            : ['trainer must be true or false']),
          ...(v.trainer && !v.roles?.includes('teacher')
            ? ['a trainer invite makes a teacher']
            : []),
        ];
      },
      authorize: (e, state) => {
        const t = tenantOf(e, state);
        const p = e.payload as InvitePayload;
        if (!t || t.invites[p.code]) return false;
        if (can(state, t.id, e.actor, 'tenant.manage')) return true;
        // Teachers may invite students only.
        return can(state, t.id, e.actor, 'members.invite') && p.roles.every((r) => r === 'student');
      },
    },
    'tenancy.invite.revoked': {
      verb: Verbs.deleted,
      authorize: (e, state) => {
        const invite = tenantOf(e, state)?.invites[e.object.id];
        return (
          !!invite &&
          (invite.createdBy === e.actor || can(state, e.context.tenant, e.actor, 'tenant.manage'))
        );
      },
    },
    'tenancy.member.joined': {
      verb: Verbs.joined,
      validate: (p) => (typeof (p as JoinPayload).code === 'string' ? [] : ['code is required']),
      authorize: (e, state) => {
        const t = tenantOf(e, state);
        return (
          !!t &&
          !t.members[e.actor] &&
          e.object.id === t.id &&
          inviteUsable(t.invites[(e.payload as JoinPayload).code], e.time)
        );
      },
    },
    // Sealed with the member's key: the person and the staff read it, no one else.
    'tenancy.member.legalNameSet': {
      verb: Verbs.updated,
      validate: (p) => {
        const name = (p as Partial<LegalNamePayload>).name;
        return typeof name === 'string' && name.trim().length <= LEGAL_NAME_MAX
          ? []
          : [`name must be at most ${LEGAL_NAME_MAX} characters`];
      },
      authorize: (e, state) =>
        !!memberOf(state, e.context.tenant, e.object.id) &&
        (e.actor === e.object.id || can(state, e.context.tenant, e.actor, 'members.invite')),
      sealWith: (_, e) => `member:${e.object.id}`,
    },
    'tenancy.member.rolesChanged': {
      verb: Verbs.updated,
      validate: (p) => rolesErrors((p as RolesPayload).roles),
      authorize: mayChangeRoles,
    },
    /** No longer written: kept so that older logs still replay. */
    'tenancy.member.affiliationChanged': {
      verb: Verbs.updated,
      validate: (p) => legacyAffiliationErrors((p as { affiliation?: unknown }).affiliation),
      authorize: (e, state) =>
        !!memberOf(state, e.context.tenant, e.object.id) &&
        can(state, e.context.tenant, e.actor, 'tenant.manage'),
    },
    'tenancy.member.removed': {
      verb: Verbs.deleted,
      authorize: (e, state) => {
        const t = tenantOf(e, state);
        const target = t?.members[e.object.id];
        if (!t || !target) return false;
        if (target.roles.includes('owner') && owners(t).length === 1) return false;
        if (target.roles.includes('owner') && e.actor !== e.object.id) {
          return !!t.members[e.actor]?.roles.includes('owner');
        }
        return e.actor === e.object.id || can(state, t.id, e.actor, 'tenant.manage');
      },
    },
    'tenancy.guest.added': {
      verb: Verbs.created,
      validate: (p) => [
        ...guestNameErrors(p),
        ...legacyAffiliationErrors((p as { affiliation?: unknown }).affiliation),
        ...hashErrors(p),
      ],
      authorize: (e, state) => {
        const t = tenantOf(e, state);
        return (
          !!t &&
          !t.members[e.object.id] &&
          !identityOf(state).users[e.object.id] &&
          !guestOf(state, e.object.id) &&
          can(state, t.id, e.actor, 'members.invite')
        );
      },
    },
    /** A new claim link: the previous one stops working. */
    'tenancy.guest.linked': {
      verb: Verbs.updated,
      validate: hashErrors,
      authorize: (e, state) =>
        !!tenantOf(e, state)?.members[e.object.id]?.guest &&
        can(state, e.context.tenant, e.actor, 'members.invite'),
    },
    // Derived only: registering with the claim code takes the account over.
    'tenancy.guest.claimed': { verb: Verbs.joined, authorize: () => false },
    'tenancy.member.recovered': {
      verb: Verbs.updated,
      validate: (p) =>
        typeof (p as { publicKey?: unknown }).publicKey === 'string'
          ? []
          : ['publicKey is required'],
      authorize: (e, state) => {
        const t = tenantOf(e, state);
        const target = t?.members[e.object.id];
        if (!t || !target || e.actor === e.object.id) return false;
        if (identityOf(state).keyOwner[(e.payload as { publicKey: string }).publicKey])
          return false;
        // Only an owner can give someone else access to an owner's account.
        if (target.roles.includes('owner') && !t.members[e.actor]?.roles.includes('owner')) {
          return false;
        }
        return can(state, t.id, e.actor, 'accounts.recover');
      },
    },
  },
  rules: [
    {
      id: 'tenancy.claim-guest',
      description: 'Registering with a claim code takes over the attendee recorded for it.',
      when: { type: 'identity.user.registered' },
      if: { query: 'tenancy.isGuest', args: { user: '{{event.actor}}' }, eq: true },
      then: [
        {
          type: 'tenancy.guest.claimed',
          object: { kind: 'user', id: '{{event.actor}}' },
          scope: { kind: 'tenant' },
        },
      ],
    },
    {
      id: 'tenancy.recover-member',
      description: "An administrator's recovery adds the new device to the member's account.",
      when: { type: 'tenancy.member.recovered' },
      then: [
        {
          type: 'identity.key.added',
          actor: '{{event.object.id}}',
          object: { kind: 'user', id: '{{event.object.id}}' },
          payload: {
            publicKey: '{{event.payload.publicKey}}',
            via: 'admin',
            by: '{{event.actor}}',
            tenant: '{{event.context.tenant}}',
          },
        },
      ],
    },
  ],
  projections: [tenancyProjection],
  queries: {
    'tenancy.isGuest': (state, args) => !!guestOf(state, String(args.user)),
    'tenancy.hasRole': (state, args) =>
      !!memberOf(state, String(args.tenant), String(args.user))?.roles.includes(args.role as Role),
  },
  guards: [
    // An id kept for an attendee is registered only with its claim code. Until then it has
    // no identity, so it can't act at all.
    (e, state) => {
      if (e.type !== 'identity.user.registered') return undefined;
      const waiting = guestOf(state, e.actor);
      if (!waiting) return undefined;
      const claim = (e.payload as { claim?: { tenant?: unknown; code?: unknown } }).claim;
      return claim?.tenant === waiting.tenant &&
        typeof claim.code === 'string' &&
        claimHash(claim.code) === waiting.guest.claimHash
        ? undefined
        : 'this account is kept for an attendee: claim it with its link';
    },
    // Inside an organisation, only its members may act (except to create it or join it).
    (e, state) => {
      if (e.context.tenant === GLOBAL_TENANT) return undefined;
      if (e.type === 'tenancy.tenant.created' || e.type === 'tenancy.member.joined')
        return undefined;
      if (!tenantOf(e, state)) return `unknown organisation ${e.context.tenant}`;
      return memberOf(state, e.context.tenant, e.actor) ? undefined : `${e.actor} is not a member`;
    },
  ],
});

// ---- drafts ---------------------------------------------------------------

const ctx = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });

export const tenancyDrafts = {
  create: (actor: string, tenant: string, name: string): EventDraft => ({
    type: 'tenancy.tenant.created',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: ctx(tenant),
    payload: { name },
  }),
  rename: (actor: string, tenant: string, name: string): EventDraft => ({
    type: 'tenancy.tenant.renamed',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: ctx(tenant),
    payload: { name },
  }),
  invite: (
    actor: string,
    tenant: string,
    invite: {
      code: string;
      roles: Role[];
      maxUses?: number;
      expiresAt?: string;
      trainer?: boolean;
    },
  ): EventDraft => ({
    type: 'tenancy.invite.created',
    actor,
    object: { kind: 'invite', id: invite.code },
    context: ctx(tenant),
    payload: { maxUses: 1, ...invite },
  }),
  revokeInvite: (actor: string, tenant: string, code: string): EventDraft => ({
    type: 'tenancy.invite.revoked',
    actor,
    object: { kind: 'invite', id: code },
    context: ctx(tenant),
  }),
  join: (actor: string, tenant: string, code: string): EventDraft => ({
    type: 'tenancy.member.joined',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: ctx(tenant),
    payload: { code },
  }),
  setRoles: (actor: string, tenant: string, userId: string, roles: Role[]): EventDraft => ({
    type: 'tenancy.member.rolesChanged',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
    payload: { roles },
  }),
  /** Someone who attends without an account; `code` goes in their claim link only. */
  addGuest: (
    actor: string,
    tenant: string,
    userId: string,
    guest: { name: string; code: string },
  ): EventDraft => ({
    type: 'tenancy.guest.added',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
    payload: { name: guest.name, claimHash: claimHash(guest.code) },
  }),
  /** A new claim link for an attendee; the previous one stops working. */
  relinkGuest: (actor: string, tenant: string, userId: string, code: string): EventDraft => ({
    type: 'tenancy.guest.linked',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
    payload: { claimHash: claimHash(code) },
  }),
  /** An administrator adds the device that opened a recovery link to a member's account. */
  recover: (actor: string, tenant: string, userId: string, publicKey: string): EventDraft => ({
    type: 'tenancy.member.recovered',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
    payload: { publicKey },
  }),
  /** Their legal name, for official documents; an empty name forgets it. */
  setLegalName: (actor: string, tenant: string, userId: string, name: string): EventDraft => ({
    type: 'tenancy.member.legalNameSet',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
    payload: { name: name.trim() },
  }),
  remove: (actor: string, tenant: string, userId: string): EventDraft => ({
    type: 'tenancy.member.removed',
    actor,
    object: { kind: 'user', id: userId },
    context: ctx(tenant),
  }),
};
