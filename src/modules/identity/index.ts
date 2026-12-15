import { defineModule, defineProjection, Verbs, type EventDraft, type StateView } from '@/core';

/** Identity events are not tied to an organisation. */
export const GLOBAL_TENANT = 'global';

export interface UserProfile {
  id: string;
  displayName: string;
  /** Public keys (base64url Ed25519), one per device. */
  keys: string[];
  registeredAt: string;
}

export interface IdentityState {
  users: Record<string, UserProfile>;
  /** public key -> user id */
  keyOwner: Record<string, string>;
}

export const IDENTITY = 'identity';

export const identityProjection = defineProjection<IdentityState>({
  name: IDENTITY,
  initial: () => ({ users: {}, keyOwner: {} }),
  apply: (s, e) => {
    switch (e.type) {
      case 'identity.user.registered': {
        const p = e.payload as RegisteredPayload;
        return {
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
        const { publicKey } = e.payload as KeyPayload;
        if (!user) return s;
        return {
          users: { ...s.users, [e.actor]: { ...user, keys: [...user.keys, publicKey] } },
          keyOwner: { ...s.keyOwner, [publicKey]: e.actor },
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
}

const displayNameErrors = (p: unknown): string[] => {
  const name = (p as { displayName?: unknown }).displayName;
  if (typeof name !== 'string' || name.trim().length === 0) return ['displayName is required'];
  if (name.trim().length > 60) return ['displayName must be at most 60 characters'];
  return [];
};
const keyErrors = (p: unknown): string[] =>
  typeof (p as { publicKey?: unknown }).publicKey === 'string' ? [] : ['publicKey is required'];

export const identityOf = (state: StateView) => state.get<IdentityState>(IDENTITY);

export const identityModule = defineModule({
  id: 'identity',
  eventTypes: {
    'identity.user.registered': {
      verb: Verbs.joined,
      validate: (p) => [...displayNameErrors(p), ...keyErrors(p)],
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
      return undefined;
    },
  ],
});

const globalContext = { tenant: GLOBAL_TENANT, scope: { kind: 'tenant' as const } };

export function registerUser(userId: string, displayName: string, publicKey: string): EventDraft {
  return {
    type: 'identity.user.registered',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { displayName, publicKey },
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

export function addDeviceKey(userId: string, publicKey: string): EventDraft {
  return {
    type: 'identity.key.added',
    actor: userId,
    object: { kind: 'user', id: userId },
    context: globalContext,
    payload: { publicKey },
  };
}
