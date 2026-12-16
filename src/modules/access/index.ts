import {
  defineModule,
  defineProjection,
  Verbs,
  type DomainEvent,
  type EventDraft,
  type ObjectRef,
  type StateView,
} from '@/core';
import { groupsOf } from '../groups';
import { can, memberOf, type Affiliation } from '../tenancy';

/**
 * internal: only internal members (and users granted by name) may access.
 * external: may also be shared with external members.
 */
export type Classification = Affiliation;
export type Permission = 'view' | 'review' | 'edit';
export type Grantee =
  { kind: 'user'; id: string } | { kind: 'group'; id: string } | { kind: 'tenant' };

export interface Grant {
  to: Grantee;
  permission: Permission;
}

export interface Resource {
  ref: ObjectRef;
  tenant: string;
  owner: string;
  classification: Classification;
  grants: Grant[];
}

export interface AccessState {
  resources: Record<string, Resource>;
}

export const ACCESS = 'access';
export const accessState = (state: StateView) => state.get<AccessState>(ACCESS);
export const resourceKey = (tenant: string, ref: ObjectRef) => `${tenant}|${ref.kind}:${ref.id}`;

const sameGrant = (a: Grant, b: Grant) =>
  a.permission === b.permission &&
  a.to.kind === b.to.kind &&
  (a.to.kind === 'tenant' || a.to.id === (b.to as { id: string }).id);

/** edit and review both include view. */
const covers = (granted: Permission, wanted: Permission) => granted === wanted || wanted === 'view';

export function resourceOf(state: StateView, tenant: string, ref: ObjectRef): Resource | undefined {
  return accessState(state).resources[resourceKey(tenant, ref)];
}

/**
 * The single permission check used by every module and the UI.
 * Admins see everything; owners can do anything on their resources; otherwise a grant is
 * needed, and internal resources never reach external members except through a grant
 * addressed to them personally.
 */
export function canAccess(
  state: StateView,
  tenant: string,
  userId: string,
  ref: ObjectRef,
  permission: Permission,
): boolean {
  const member = memberOf(state, tenant, userId);
  if (!member) return false;
  if (can(state, tenant, userId, 'access.manage')) return true;
  const resource = resourceOf(state, tenant, ref);
  if (!resource) return false;
  if (resource.owner === userId) return true;

  const blockedByAudience =
    resource.classification === 'internal' && member.affiliation === 'external';
  const myGroups = new Set(groupsOf(state, tenant, userId).map((g) => g.id));
  return resource.grants.some((g) => {
    if (!covers(g.permission, permission)) return false;
    if (g.to.kind === 'user') return g.to.id === userId;
    if (blockedByAudience) return false;
    if (g.to.kind === 'group') return myGroups.has(g.to.id);
    return true; // whole organisation
  });
}

interface ClassificationPayload {
  classification: Classification;
}

const update = (s: AccessState, key: string, f: (r: Resource) => Resource): AccessState => {
  const r = s.resources[key];
  return r ? { resources: { ...s.resources, [key]: f(r) } } : s;
};

export const accessProjection = defineProjection<AccessState>({
  name: ACCESS,
  initial: () => ({ resources: {} }),
  apply: (s, e) => {
    const key = resourceKey(e.context.tenant, e.object);
    switch (e.type) {
      case 'access.resource.registered':
        return {
          resources: {
            ...s.resources,
            [key]: {
              ref: e.object,
              tenant: e.context.tenant,
              owner: e.actor,
              classification: (e.payload as ClassificationPayload).classification,
              grants: [],
            },
          },
        };
      case 'access.resource.classified':
        return update(s, key, (r) => ({
          ...r,
          classification: (e.payload as ClassificationPayload).classification,
        }));
      case 'access.grant.given':
        return update(s, key, (r) => {
          const g = e.payload as Grant;
          return r.grants.some((x) => sameGrant(x, g)) ? r : { ...r, grants: [...r.grants, g] };
        });
      case 'access.grant.revoked':
        return update(s, key, (r) => ({
          ...r,
          grants: r.grants.filter((x) => !sameGrant(x, e.payload as Grant)),
        }));
      default:
        return s;
    }
  },
});

const classificationErrors = (p: unknown) => {
  const c = (p as Partial<ClassificationPayload>).classification;
  return c === 'internal' || c === 'external'
    ? []
    : ['classification must be internal or external'];
};
const grantErrors = (p: unknown): string[] => {
  const g = p as Partial<Grant>;
  const errors: string[] = [];
  if (!['view', 'review', 'edit'].includes(g.permission as string))
    errors.push('permission must be view, review or edit');
  const to = g.to as Partial<{ kind: string; id: string }> | undefined;
  const validTo =
    !!to &&
    (to.kind === 'tenant' ||
      ((to.kind === 'user' || to.kind === 'group') && typeof to.id === 'string'));
  if (!validTo) errors.push('to must be a user, a group or the tenant');
  return errors;
};

const mayAdminister = (e: DomainEvent, state: StateView) => {
  const r = resourceOf(state, e.context.tenant, e.object);
  return !!r && (r.owner === e.actor || can(state, e.context.tenant, e.actor, 'access.manage'));
};

export const accessModule = defineModule({
  id: 'access',
  eventTypes: {
    'access.resource.registered': {
      verb: Verbs.created,
      validate: classificationErrors,
      authorize: (e, state) =>
        !resourceOf(state, e.context.tenant, e.object) &&
        can(state, e.context.tenant, e.actor, 'content.author'),
    },
    'access.resource.classified': {
      verb: Verbs.updated,
      validate: classificationErrors,
      authorize: mayAdminister,
    },
    'access.grant.given': { verb: Verbs.updated, validate: grantErrors, authorize: mayAdminister },
    'access.grant.revoked': {
      verb: Verbs.updated,
      validate: grantErrors,
      authorize: mayAdminister,
    },
  },
  projections: [accessProjection],
  queries: {
    'access.can': (state, args) =>
      canAccess(
        state,
        String(args.tenant),
        String(args.user),
        { kind: String(args.kind), id: String(args.id) },
        (args.permission as Permission) ?? 'view',
      ),
  },
});

const ctx = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });

export const accessDrafts = {
  register: (
    actor: string,
    tenant: string,
    ref: ObjectRef,
    classification: Classification,
  ): EventDraft => ({
    type: 'access.resource.registered',
    actor,
    object: ref,
    context: ctx(tenant),
    payload: { classification },
  }),
  classify: (
    actor: string,
    tenant: string,
    ref: ObjectRef,
    classification: Classification,
  ): EventDraft => ({
    type: 'access.resource.classified',
    actor,
    object: ref,
    context: ctx(tenant),
    payload: { classification },
  }),
  grant: (actor: string, tenant: string, ref: ObjectRef, grant: Grant): EventDraft => ({
    type: 'access.grant.given',
    actor,
    object: ref,
    context: ctx(tenant),
    payload: grant,
  }),
  revoke: (actor: string, tenant: string, ref: ObjectRef, grant: Grant): EventDraft => ({
    type: 'access.grant.revoked',
    actor,
    object: ref,
    context: ctx(tenant),
    payload: grant,
  }),
};

// ---- one grantee's permission, for grids ---------------------------------------------

const RANK: Record<Permission, number> = { view: 1, review: 2, edit: 3 };

const sameGrantee = (a: Grantee, b: Grantee) =>
  a.kind === b.kind && (a.kind === 'tenant' || a.id === (b as { id: string }).id);

/** The strongest permission a grantee holds on a resource (edit, then review, then view). */
export function permissionOf(resource: Resource, to: Grantee): Permission | undefined {
  return resource.grants
    .filter((g) => sameGrantee(g.to, to))
    .map((g) => g.permission)
    .sort((a, b) => RANK[b] - RANK[a])[0];
}

/**
 * The events that leave a grantee with exactly `permission` on a resource (none when
 * undefined): grants of other permissions are revoked, the wanted one added if missing.
 */
export function setPermissionDrafts(
  actor: string,
  resource: Resource,
  to: Grantee,
  permission: Permission | undefined,
): EventDraft[] {
  const held = resource.grants.filter((g) => sameGrantee(g.to, to));
  return [
    ...held
      .filter((g) => g.permission !== permission)
      .map((g) => accessDrafts.revoke(actor, resource.tenant, resource.ref, g)),
    ...(permission && !held.some((g) => g.permission === permission)
      ? [accessDrafts.grant(actor, resource.tenant, resource.ref, { to, permission })]
      : []),
  ];
}

/** May this user change who can access the resource? Its owner and access managers may. */
export function mayShare(state: StateView, tenant: string, user: string, ref: ObjectRef): boolean {
  const r = resourceOf(state, tenant, ref);
  return !!r && (r.owner === user || can(state, tenant, user, 'access.manage'));
}
