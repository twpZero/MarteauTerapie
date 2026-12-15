import {
  defineModule,
  defineProjection,
  Verbs,
  type DomainEvent,
  type EventDraft,
  type StateView,
} from '@/core';
import { can, memberOf } from '../tenancy';

/** Members learn, managers run the group, viewers follow its statistics. */
export type GroupRole = 'member' | 'manager' | 'viewer';
export const GROUP_ROLES: readonly GroupRole[] = ['member', 'manager', 'viewer'];

export interface Group {
  id: string;
  tenant: string;
  name: string;
  description: string;
  createdBy: string;
  createdAt: string;
  archived: boolean;
  members: Record<string, GroupRole>;
}

export interface GroupsState {
  groups: Record<string, Group>;
}

export const GROUPS = 'groups';
export const groupsState = (state: StateView) => state.get<GroupsState>(GROUPS);

/** Learners of a group: its members, managers and viewers aside. */
export function learnersOfGroup(group: Group): string[] {
  return Object.entries(group.members)
    .filter(([, role]) => role === 'member')
    .map(([u]) => u)
    .sort();
}

/** Live groups of an organisation where a user holds one of these roles. */
export function groupsWithRole(
  state: StateView,
  tenant: string,
  userId: string,
  roles: readonly GroupRole[],
): Group[] {
  return Object.values(groupsState(state).groups).filter(
    (g) => g.tenant === tenant && !g.archived && roles.includes(g.members[userId]!),
  );
}

/** Groups of an organisation a user belongs to. */
export function groupsOf(state: StateView, tenant: string, userId: string): Group[] {
  return Object.values(groupsState(state).groups).filter(
    (g) => g.tenant === tenant && !g.archived && g.members[userId],
  );
}

export function canManageGroup(
  state: StateView,
  group: Group | undefined,
  userId: string,
): boolean {
  if (!group || group.archived) return false;
  return group.members[userId] === 'manager' || can(state, group.tenant, userId, 'tenant.manage');
}

interface GroupPayload {
  name: string;
  description?: string;
}
interface MemberPayload {
  userId: string;
  role?: GroupRole;
}

const update = (s: GroupsState, id: string, f: (g: Group) => Group): GroupsState => {
  const g = s.groups[id];
  return g ? { groups: { ...s.groups, [id]: f(g) } } : s;
};

export const groupsProjection = defineProjection<GroupsState>({
  name: GROUPS,
  initial: () => ({ groups: {} }),
  apply: (s, e) => {
    const id = e.object.id;
    switch (e.type) {
      case 'groups.group.created': {
        const p = e.payload as GroupPayload;
        return {
          groups: {
            ...s.groups,
            [id]: {
              id,
              tenant: e.context.tenant,
              name: p.name.trim(),
              description: p.description?.trim() ?? '',
              createdBy: e.actor,
              createdAt: e.time,
              archived: false,
              members: { [e.actor]: 'manager' },
            },
          },
        };
      }
      case 'groups.group.updated': {
        const p = e.payload as GroupPayload;
        return update(s, id, (g) => ({
          ...g,
          name: p.name.trim(),
          description: p.description?.trim() ?? g.description,
        }));
      }
      case 'groups.group.archived':
        return update(s, id, (g) => ({ ...g, archived: true }));
      case 'groups.member.added': {
        const p = e.payload as MemberPayload;
        return update(s, id, (g) => ({
          ...g,
          members: { ...g.members, [p.userId]: p.role ?? 'member' },
        }));
      }
      case 'groups.member.removed': {
        const p = e.payload as MemberPayload;
        return update(s, id, (g) => {
          const { [p.userId]: _gone, ...members } = g.members;
          return { ...g, members };
        });
      }
      default:
        return s;
    }
  },
});

const nameErrors = (p: unknown): string[] => {
  const v = p as Partial<GroupPayload>;
  const errors: string[] = [];
  if (typeof v.name !== 'string' || !v.name.trim()) errors.push('name is required');
  else if (v.name.trim().length > 80) errors.push('name must be at most 80 characters');
  if (
    v.description !== undefined &&
    (typeof v.description !== 'string' || v.description.length > 500)
  ) {
    errors.push('description must be text of at most 500 characters');
  }
  return errors;
};
const memberErrors = (p: unknown): string[] => {
  const v = p as Partial<MemberPayload>;
  return [
    ...(typeof v.userId === 'string' && v.userId ? [] : ['userId is required']),
    ...(v.role === undefined || GROUP_ROLES.includes(v.role)
      ? []
      : [`role must be ${GROUP_ROLES.join(', ')}`]),
  ];
};

const groupFor = (e: DomainEvent, state: StateView): Group | undefined => {
  const g = groupsState(state).groups[e.object.id];
  return g && g.tenant === e.context.tenant ? g : undefined;
};

export const groupsModule = defineModule({
  id: 'groups',
  eventTypes: {
    'groups.group.created': {
      verb: Verbs.created,
      validate: nameErrors,
      authorize: (e, state) =>
        !groupsState(state).groups[e.object.id] &&
        can(state, e.context.tenant, e.actor, 'groups.manage'),
    },
    'groups.group.updated': {
      verb: Verbs.updated,
      validate: nameErrors,
      authorize: (e, state) => canManageGroup(state, groupFor(e, state), e.actor),
    },
    'groups.group.archived': {
      verb: Verbs.deleted,
      authorize: (e, state) => canManageGroup(state, groupFor(e, state), e.actor),
    },
    'groups.member.added': {
      verb: Verbs.joined,
      validate: memberErrors,
      authorize: (e, state) => {
        const g = groupFor(e, state);
        const { userId, role } = e.payload as MemberPayload;
        // Viewers read the group's records, so only those who may grant that add them.
        if (role === 'viewer' && !can(state, e.context.tenant, e.actor, 'stats.grant'))
          return false;
        return canManageGroup(state, g, e.actor) && !!memberOf(state, e.context.tenant, userId);
      },
    },
    'groups.member.removed': {
      verb: Verbs.deleted,
      validate: memberErrors,
      authorize: (e, state) => {
        const g = groupFor(e, state);
        const { userId } = e.payload as MemberPayload;
        if (!g || g.archived || !g.members[userId]) return false;
        return userId === e.actor || canManageGroup(state, g, e.actor);
      },
    },
  },
  projections: [groupsProjection],
  queries: {
    'groups.isMember': (state, args) =>
      !!groupsState(state).groups[String(args.group)]?.members[String(args.user)],
    'groups.size': (state, args) =>
      Object.keys(groupsState(state).groups[String(args.group)]?.members ?? {}).length,
  },
});

const ctx = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });
const group = (id: string) => ({ kind: 'group', id });

export const groupDrafts = {
  create: (
    actor: string,
    tenant: string,
    id: string,
    name: string,
    description?: string,
  ): EventDraft => ({
    type: 'groups.group.created',
    actor,
    object: group(id),
    context: ctx(tenant),
    payload: { name, ...(description ? { description } : {}) },
  }),
  update: (
    actor: string,
    tenant: string,
    id: string,
    name: string,
    description?: string,
  ): EventDraft => ({
    type: 'groups.group.updated',
    actor,
    object: group(id),
    context: ctx(tenant),
    payload: { name, ...(description !== undefined ? { description } : {}) },
  }),
  archive: (actor: string, tenant: string, id: string): EventDraft => ({
    type: 'groups.group.archived',
    actor,
    object: group(id),
    context: ctx(tenant),
  }),
  addMember: (
    actor: string,
    tenant: string,
    id: string,
    userId: string,
    role: GroupRole = 'member',
  ): EventDraft => ({
    type: 'groups.member.added',
    actor,
    object: group(id),
    context: ctx(tenant),
    payload: { userId, role },
  }),
  removeMember: (actor: string, tenant: string, id: string, userId: string): EventDraft => ({
    type: 'groups.member.removed',
    actor,
    object: group(id),
    context: ctx(tenant),
    payload: { userId },
  }),
};
