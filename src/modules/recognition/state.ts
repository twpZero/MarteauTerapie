import { defineProjection, meets, type RequirementExpr, type Rule, type StateView } from '@/core';
import { memberOf, tenancyOf, type Role } from '../tenancy';
import type {
  Audience,
  Award,
  Badge,
  CustomRule,
  Milestone,
  RecognitionState,
  TenantRecognition,
  Track,
} from './types';

export const RECOGNITION = 'recognition';
export const recognitionOf = (state: StateView) => state.get<RecognitionState>(RECOGNITION);

const emptyTenant = (): TenantRecognition => ({
  badges: {},
  tracks: {},
  milestones: {},
  rules: {},
  awards: {},
  levels: {},
});
const EMPTY = emptyTenant();

export function tenantRecognition(state: StateView, tenant: string): TenantRecognition {
  return recognitionOf(state).tenants[tenant] ?? EMPTY;
}

/**
 * Events that can trigger recognition, and whose progress they move: the actor's, or the
 * user named in the payload (a teacher grants a competency to someone else).
 */
export const TRIGGERS = {
  'catalog.exercise.passed': 'actor',
  'catalog.lesson.completed': 'actor',
  'catalog.course.completed': 'actor',
  'catalog.path.completed': 'actor',
  'competency.granted': 'payload.user',
  'competency.points.adjusted': 'payload.user',
  'recognition.badge.awarded': 'payload.user',
  'recognition.level.reached': 'payload.user',
  'feedback.review.submitted': 'payload.user',
  'feedback.course.rated': 'payload.user',
  'gamification.reward.granted': 'payload.user',
  'range.objective.passed': 'actor',
} as const satisfies Record<string, 'actor' | 'payload.user'>;
export type Trigger = keyof typeof TRIGGERS;
export const isTrigger = (type: string): type is Trigger => type in TRIGGERS;

/** Definition changes that can make someone eligible without them doing anything. */
export const DEFINITION_CHANGES = [
  'recognition.badge.saved',
  'recognition.badge.restored',
  'recognition.track.saved',
  'recognition.track.restored',
  'recognition.milestone.saved',
  'tenancy.member.joined',
  'tenancy.member.rolesChanged',
];

// ---- projection ---------------------------------------------------------------------

type Payload = Record<string, unknown>;

function inTenant(
  s: RecognitionState,
  tenant: string,
  f: (t: TenantRecognition) => TenantRecognition,
): RecognitionState {
  return { tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? emptyTenant()) } };
}

function without<T>(record: Record<string, T>, id: string): Record<string, T> {
  const { [id]: _gone, ...rest } = record;
  return rest;
}

const note = (p: Payload) =>
  typeof p.note === 'string' && p.note.trim() ? { note: p.note.trim() } : {};
const criteria = (r: unknown) => (r ? { criteria: r as RequirementExpr } : {});

function setArchived<K extends 'badges' | 'tracks'>(
  t: TenantRecognition,
  kind: K,
  id: string,
  archived: boolean,
): TenantRecognition {
  const item = t[kind][id];
  return item ? { ...t, [kind]: { ...t[kind], [id]: { ...item, archived } } } : t;
}

export const recognitionProjection = defineProjection<RecognitionState>({
  name: RECOGNITION,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const id = e.object.id;
    const p = e.payload as Payload;
    const tenant = e.context.tenant;
    switch (e.type) {
      case 'recognition.badge.saved':
        return inTenant(s, tenant, (t) => {
          const previous = t.badges[id];
          const badge: Badge = {
            id,
            name: String(p.name).trim(),
            description: typeof p.description === 'string' ? p.description.trim() : '',
            icon: String(p.icon),
            color: String(p.color),
            audience: p.audience as Audience,
            ...criteria(p.criteria),
            archived: previous?.archived ?? false,
            createdBy: previous?.createdBy ?? e.actor,
          };
          return { ...t, badges: { ...t.badges, [id]: badge } };
        });
      case 'recognition.badge.archived':
      case 'recognition.badge.restored':
        return inTenant(s, tenant, (t) =>
          setArchived(t, 'badges', id, e.type === 'recognition.badge.archived'),
        );
      case 'recognition.badge.awarded':
        return inTenant(s, tenant, (t) => {
          const user = String(p.user);
          const mine = t.awards[user] ?? {};
          if (mine[id] && !mine[id].revoked) return t; // already held: awards are idempotent
          const award: Award = {
            badge: id,
            at: e.time,
            event: e.id,
            by: e.actor,
            source: e.context.source ?? 'user',
            ...note(p),
          };
          return { ...t, awards: { ...t.awards, [user]: { ...mine, [id]: award } } };
        });
      case 'recognition.badge.revoked':
        return inTenant(s, tenant, (t) => {
          const user = String(p.user);
          const award = t.awards[user]?.[id];
          if (!award || award.revoked) return t;
          const revoked = { at: e.time, by: e.actor, ...note(p) };
          return {
            ...t,
            awards: { ...t.awards, [user]: { ...t.awards[user], [id]: { ...award, revoked } } },
          };
        });
      case 'recognition.track.saved':
        return inTenant(s, tenant, (t) => {
          const track: Track = {
            id,
            name: String(p.name).trim(),
            description: typeof p.description === 'string' ? p.description.trim() : '',
            audience: p.audience as Audience,
            steps: p.steps as Track['steps'],
            archived: t.tracks[id]?.archived ?? false,
          };
          return { ...t, tracks: { ...t.tracks, [id]: track } };
        });
      case 'recognition.track.archived':
      case 'recognition.track.restored':
        return inTenant(s, tenant, (t) =>
          setArchived(t, 'tracks', id, e.type === 'recognition.track.archived'),
        );
      case 'recognition.level.reached':
        return inTenant(s, tenant, (t) => {
          const user = String(p.user);
          const step = Number(p.step);
          const mine = t.levels[user] ?? {};
          if ((mine[id]?.step ?? 0) >= step) return t;
          return {
            ...t,
            levels: { ...t.levels, [user]: { ...mine, [id]: { step, at: e.time, event: e.id } } },
          };
        });
      case 'recognition.milestone.saved':
        return inTenant(s, tenant, (t) => {
          const milestone: Milestone = {
            id,
            name: String(p.name).trim(),
            description: typeof p.description === 'string' ? p.description.trim() : '',
            requires: p.requires as RequirementExpr,
          };
          return { ...t, milestones: { ...t.milestones, [id]: milestone } };
        });
      case 'recognition.milestone.removed':
        return inTenant(s, tenant, (t) => ({ ...t, milestones: without(t.milestones, id) }));
      case 'recognition.rule.saved':
        return inTenant(s, tenant, (t) => {
          const rule: CustomRule = {
            id,
            description: String(p.description).trim(),
            enabled: p.enabled !== false,
            trigger: String(p.trigger),
            ...(typeof p.object === 'string' && p.object ? { object: p.object } : {}),
            grants: p.grants as CustomRule['grants'],
            createdBy: t.rules[id]?.createdBy ?? e.actor,
          };
          return { ...t, rules: { ...t.rules, [id]: rule } };
        });
      case 'recognition.rule.removed':
        return inTenant(s, tenant, (t) => ({ ...t, rules: without(t.rules, id) }));
      default:
        return s;
    }
  },
});

// ---- selectors ----------------------------------------------------------------------

export function awardOf(
  state: StateView,
  tenant: string,
  user: string,
  badge: string,
): Award | undefined {
  return tenantRecognition(state, tenant).awards[user]?.[badge];
}

export const holds = (state: StateView, tenant: string, user: string, badge: string) => {
  const award = awardOf(state, tenant, user, badge);
  return !!award && !award.revoked;
};

export function badgesHeld(state: StateView, tenant: string, user: string): string[] {
  return Object.entries(tenantRecognition(state, tenant).awards[user] ?? {})
    .filter(([, a]) => !a.revoked)
    .map(([id]) => id);
}

/** Steps reached on a track (0 = none). */
export const levelOn = (state: StateView, tenant: string, user: string, track: string) =>
  tenantRecognition(state, tenant).levels[user]?.[track]?.step ?? 0;

export function inAudience(
  state: StateView,
  tenant: string,
  user: string,
  audience: Audience,
): boolean {
  const roles: readonly Role[] = memberOf(state, tenant, user)?.roles ?? [];
  if (roles.length === 0) return false;
  if (audience === 'learners') return roles.includes('student');
  if (audience === 'teachers') return roles.some((r) => r !== 'student');
  return true;
}

const EVALUATING = new Set<string>();

/** Milestones are computed: met when their requirements are, right now. */
export function milestoneMet(
  state: StateView,
  tenant: string,
  user: string,
  milestone: string,
): boolean {
  const m = tenantRecognition(state, tenant).milestones[milestone];
  const key = `${tenant}|${user}|${milestone}`;
  // Cycles are refused when saving; the guard keeps a bad history from looping.
  if (!m || EVALUATING.has(key)) return false;
  EVALUATING.add(key);
  try {
    return meets(state, m.requires, { tenant, user }).ok;
  } finally {
    EVALUATING.delete(key);
  }
}

/** Badges a member meets the criteria of and never received (revoked ones stay revoked). */
export function badgesDue(state: StateView, tenant: string, user: string): string[] {
  const t = tenantRecognition(state, tenant);
  return Object.values(t.badges)
    .filter(
      (b) =>
        b.criteria &&
        !b.archived &&
        !t.awards[user]?.[b.id] &&
        inAudience(state, tenant, user, b.audience) &&
        meets(state, b.criteria, { tenant, user }).ok,
    )
    .map((b) => b.id)
    .sort();
}

/** How far a member can climb a track now: consecutive steps met from the first. */
export function stepsMet(state: StateView, tenant: string, user: string, track: Track): number {
  let n = 0;
  for (const step of track.steps) {
    if (!meets(state, step.requires, { tenant, user }).ok) break;
    n += 1;
  }
  return n;
}

export interface DueLevel {
  track: string;
  step: number;
  name: string;
}

/** New steps to record, one per step so each "level up" is its own event. */
export function levelsDue(state: StateView, tenant: string, user: string): DueLevel[] {
  const t = tenantRecognition(state, tenant);
  return Object.values(t.tracks)
    .filter((track) => !track.archived && inAudience(state, tenant, user, track.audience))
    .flatMap((track) => {
      const from = levelOn(state, tenant, user, track.id);
      const to = stepsMet(state, tenant, user, track);
      return track.steps
        .slice(from, to)
        .map((step, i) => ({ track: track.id, step: from + i + 1, name: step.name }));
    })
    .sort((a, b) => a.track.localeCompare(b.track) || a.step - b.step);
}

const membersOf = (state: StateView, tenant: string) =>
  Object.keys(tenancyOf(state).tenants[tenant]?.members ?? {}).sort();

export const badgesDueAll = (state: StateView, tenant: string) =>
  membersOf(state, tenant).flatMap((user) =>
    badgesDue(state, tenant, user).map((badge) => ({ user, badge })),
  );

export const levelsDueAll = (state: StateView, tenant: string) =>
  membersOf(state, tenant).flatMap((user) =>
    levelsDue(state, tenant, user).map((level) => ({ user, ...level })),
  );

// ---- custom rules -------------------------------------------------------------------

/** An organisation rule as an engine rule, scoped to that organisation's events. */
export function compileRule(tenant: string, r: CustomRule): Rule {
  const subject =
    TRIGGERS[r.trigger as Trigger] === 'payload.user'
      ? '{{event.payload.user}}'
      : '{{event.actor}}';
  return {
    id: `recognition.custom.${tenant}.${r.id}`,
    description: r.description,
    enabled: r.enabled,
    when: {
      type: r.trigger,
      'context.tenant': tenant,
      ...(r.object ? { 'object.id': r.object } : {}),
    },
    onceKey: `${subject}|{{event.object.id}}`,
    then: r.grants.map((g) =>
      g.kind === 'badge'
        ? {
            type: 'recognition.badge.awarded',
            actor: subject,
            object: { kind: 'badge', id: g.ref },
            payload: { user: subject },
          }
        : {
            type: 'competency.granted',
            actor: subject,
            object: { kind: 'competency', id: g.ref },
            payload: {
              user: subject,
              level: g.level,
              points: g.points,
              evidence: { kind: '{{event.object.kind}}', id: '{{event.object.id}}' },
            },
          },
    ),
  };
}

const compiled = new WeakMap<RecognitionState, Rule[]>();

/** Rule source: every organisation's custom rules, cached per state version. */
export function customRules(state: StateView): Rule[] {
  const s = recognitionOf(state);
  let rules = compiled.get(s);
  if (!rules) {
    rules = Object.entries(s.tenants).flatMap(([tenant, t]) =>
      Object.values(t.rules).map((r) => compileRule(tenant, r)),
    );
    compiled.set(s, rules);
  }
  return rules;
}
