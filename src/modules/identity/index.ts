import { defineModule, defineProjection, Verbs, type EventDraft, type StateView } from '@/core';

/** Identity events are not tied to an organisation. */
export const GLOBAL_TENANT = 'global';

export interface UserProfile {
  id: string;
  displayName: string;
  /** Public keys (base64url Ed25519), one per device. */
  keys: string[];
  registeredAt: string;
  /** The key of the current recovery kit: it can only add a device. */
  recovery?: { publicKey: string; at: string };
}

/** How a device was added without one of the person's devices. */
export type RecoveryMethod = 'kit' | 'admin';

/** A recovery of an account, kept for everyone concerned to see. */
export interface Recovery {
  user: string;
  via: RecoveryMethod;
  /** Who recovered it: the person (kit), or an administrator. */
  by: string;
  /** The organisation the administrator acted for. */
  tenant?: string;
  publicKey: string;
  at: string;
  event: string;
}

export interface IdentityState {
  users: Record<string, UserProfile>;
  /** public key -> user id */
  keyOwner: Record<string, string>;
  /** Oldest first. */
  recoveries: Recovery[];
}

export const IDENTITY = 'identity';

export const identityProjection = defineProjection<IdentityState>({
  name: IDENTITY,
  initial: () => ({ users: {}, keyOwner: {}, recoveries: [] }),
  apply: (s, e) => {
    switch (e.type) {
      case 'identity.user.registered': {
        const p = e.payload as RegisteredPayload;
        return {
          ...s,
          users: {
            ...s.users,
            [e.actor]: {
              id: e.actor,
              displayName: p.displayName.trim(),
              keys: [p.publicKey],
              registeredAt: e.time,
            },
          },
          keyOwner: { ...s.keyOwner, [p.publicKey]: e.actor },
        };
      }
      case 'identity.profile.updated': {
        const user = s.users[e.actor];
        const p = e.payload as ProfilePayload;
        if (!user) return s;
        return {
          ...s,
          users: { ...s.users, [e.actor]: { ...user, displayName: p.displayName.trim() } },
        };
      }
      case 'identity.key.added': {
        const user = s.users[e.actor];
        const p = e.payload as KeyPayload;
        if (!user) return s;
        const recovery: Recovery[] = p.via
          ? [
              {
                user: e.actor,
                via: p.via,
                by: p.by ?? e.actor,
                ...(p.tenant ? { tenant: p.tenant } : {}),
                publicKey: p.publicKey,
                at: e.time,
                event: e.id,
              },
            ]
          : [];
        return {
          users: { ...s.users, [e.actor]: { ...user, keys: [...user.keys, p.publicKey] } },
          keyOwner: { ...s.keyOwner, [p.publicKey]: e.actor },
          recoveries: [...s.recoveries, ...recovery],
        };
      }
      case 'identity.recovery.set': {
        const user = s.users[e.actor];
        const { publicKey } = e.payload as KeyPayload;
        if (!user) return s;
        const keyOwner = { ...s.keyOwner, [publicKey]: e.actor };
        // The previous kit stops working.
        if (user.recovery) delete keyOwner[user.recovery.publicKey];
        return {
          ...s,
          users: { ...s.users, [e.actor]: { ...user, recovery: { publicKey, at: e.time } } },
          keyOwner,
        };
      }
      default:
        return s;
    }
  },
});

interface RegisteredPayload {
  displayName: string;
  publicKey: string;
}
interface ProfilePayload {
  displayName: string;
}
interface KeyPayload {
  publicKey: string;
  /** Set when the device was added by a recovery. */
  via?: RecoveryMethod;
  by?: string;
  tenant?: string;
}

const displayNameErrors = (p: unknown): string[] => {
  const name = (p as { displayName?: unknown }).displayName;
  if (typeof name !== 'string' || name.trim().length === 0) return ['displayName is required'];
  if (name.trim().length > 60) return ['displayName must be at most 60 characters'];
  return [];
};
const keyErrors = (p: unknown): string[] =>
  typeof (p as { publicKey?: unknown }).publicKey === 'string' ? [] : ['publicKey is required'];
const viaErrors = (p: unknown): string[] => {
  const v = p as { via?: unknown; by?: unknown; tenant?: unknown };
  if (v.via === undefined) return [];
  return [
    ...(v.via === 'kit' || v.via === 'admin' ? [] : ['via must be kit or admin']),
    ...(v.by === undefined || typeof v.by === 'string' ? [] : ['by must be a user']),
    ...(v.tenant === undefined || typeof v.tenant === 'string' ? [] : ['tenant must be an id']),
  ];
};

const claimErrors = (p: unknown): string[] => {
  const claim = (p as { claim?: { tenant?: unknown; code?: unknown } }).claim;
  return claim === undefined || (typeof claim.tenant === 'string' && typeof claim.code === 'string')
    ? []
    : ['claim needs an organisation and a code'];
};

/** Is this the key of the user's current recovery kit? */
const isRecoveryKey = (state: StateView, user: string, key: string | undefined) =>
  !!key && identityOf(state).users[user]?.recovery?.publicKey === key;

export const identityOf = (state: StateView) => state.get<IdentityState>(IDENTITY);

export const identityModule = defineModule({
  id: 'identity',
  eventTypes: {
    'identity.user.registered': {
      verb: Verbs.joined,
      validate: (p) => [...displayNameErrors(p), ...keyErrors(p), ...claimErrors(p)],
      authorize: (e, state) => {
        const { users, keyOwner } = identityOf(state);
        const { publicKey } = e.payload as RegisteredPayload;
        // Self-registration: the new key must be the one signing (when signatures are on).
        return (
          e.object.id === e.actor &&
          !users[e.actor] &&
          !keyOwner[publicKey] &&
          (!e.signer || e.signer === publicKey)
        );
      },
    },
    'identity.profile.updated': {
      verb: Verbs.updated,
      validate: displayNameErrors,
      authorize: (e) => e.object.id === e.actor,
    },
    'identity.key.added': {
      verb: Verbs.updated,
      validate: (p) => [...keyErrors(p), ...viaErrors(p)],
      authorize: (e, state) => {
        const p = e.payload as KeyPayload;
        if (e.object.id !== e.actor || identityOf(state).keyOwner[p.publicKey]) return false;
        // An administrator's recovery comes from the tenancy rules only.
        if (p.via === 'admin' || p.by !== undefined || p.tenant !== undefined) return false;
        // A kit's recovery is signed by the kit's key (and a kit must exist).
        if (p.via === 'kit') {
          return (
            !!identityOf(state).users[e.actor]?.recovery &&
            (!e.signer || isRecoveryKey(state, e.actor, e.signer))
          );
        }
        return true;
      },
    },
    'identity.recovery.set': {
      verb: Verbs.updated,
      validate: keyErrors,
      authorize: (e, state) =>
        e.object.id === e.actor && !identityOf(state).keyOwner[(e.payload as KeyPayload).publicKey],
    },
  },
  projections: [identityProjection],
  queries: {
    'identity.isRegistered': (state, args) => Boolean(identityOf(state).users[String(args.user)]),
  },
  guards: [
    // Every other event must come from a registered user, signed by one of their keys.
    (e, state) => {
      if (e.type === 'identity.user.registered') return undefined;
      const { users, keyOwner } = identityOf(state);
      if (!users[e.actor]) return `unknown user ${e.actor}`;
      if (e.signer && keyOwner[e.signer] !== e.actor) return `key does not belong to ${e.actor}`;
      // A recovery kit's key adds a device, and does nothing else.
      if (
        isRecoveryKey(state, e.actor, e.signer) &&
        (e.type !== 'identity.key.added' || (e.payload as KeyPayload).via !== 'kit')
      ) {
        return 'a recovery key only adds a device';
      }
      return undefined;
    },
  ],
});

const globalContext = { tenant: GLOBAL_TENANT, scope: { kind: 'tenant' as const } };

/**
 * A new person, with this device's key. `claim` takes over an id an organisation kept for
 * them while they attended without an account.
 */
export function registerUser(
  userId: string,
  displayName: string,
  publicKey: string,
  claim?: { tenant: string; code: string },
): EventDraft {
  return {
    type: 'identity.user.registered',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { displayName, publicKey, ...(claim ? { claim } : {}) },
  };
}

export function updateProfile(userId: string, displayName: string): EventDraft {
  return {
    type: 'identity.profile.updated',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { displayName },
  };
}

/** Adds a device: approved by another device of the person, or recovered with a kit. */
export function addDeviceKey(userId: string, publicKey: string, via?: 'kit'): EventDraft {
  return {
    type: 'identity.key.added',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { publicKey, ...(via ? { via } : {}) },
  };
}

/** Registers the key of a new recovery kit; the previous kit stops working. */
export function setRecoveryKey(userId: string, publicKey: string): EventDraft {
  return {
    type: 'identity.recovery.set',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { publicKey },
  };
}

/** Recoveries of these people's accounts, newest first. */
export function recoveriesOf(state: StateView, users: string[]): Recovery[] {
  const wanted = new Set(users);
  return identityOf(state)
    .recoveries.filter((r) => wanted.has(r.user))
    .reverse();
}
