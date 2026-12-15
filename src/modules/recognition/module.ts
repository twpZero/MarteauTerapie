import {
  defineModule,
  leaves,
  requirementErrors,
  Verbs,
  type DomainEvent,
  type RequirementExpr,
  type Rule,
  type StateView,
} from '@/core';
import { tenantOf as competenciesOf } from '../competency';
import { can, memberOf } from '../tenancy';
import {
  badgesDue,
  badgesDueAll,
  badgesHeld,
  customRules,
  DEFINITION_CHANGES,
  holds,
  isTrigger,
  levelOn,
  levelsDue,
  levelsDueAll,
  milestoneMet,
  recognitionProjection,
  tenantRecognition,
  TRIGGERS,
} from './state';
import { AUDIENCES, type CustomRule, type RuleGrant } from './types';

// ---- validation ---------------------------------------------------------------------

type Errors = string[];
type Payload = Record<string, unknown>;

const text = (v: unknown, field: string, max: number, required = true): Errors => {
  if (v === undefined && !required) return [];
  if (typeof v !== 'string' || (required && !v.trim())) return [`${field} is required`];
  return v.length > max ? [`${field} must be at most ${max} characters`] : [];
};
const audienceErrors = (v: unknown): Errors =>
  AUDIENCES.includes(v as never) ? [] : ['audience must be everyone, learners or teachers'];
const required = (v: unknown, field: string): Errors =>
  v === undefined || v === null ? [`${field} is required`] : requirementErrors(v, field);

const badgeErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 2000, false),
    ...(typeof v.icon === 'string' && v.icon.length > 0 && [...v.icon].length <= 4
      ? []
      : ['icon must be one to four characters']),
    ...(typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color)
      ? []
      : ['color must look like #1a7f5a']),
    ...audienceErrors(v.audience),
    ...requirementErrors(v.criteria, 'criteria'),
  ];
};

const trackErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const errors = [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 2000, false),
    ...audienceErrors(v.audience),
  ];
  const steps = v.steps;
  if (!Array.isArray(steps) || steps.length === 0 || steps.length > 20) {
    return [...errors, 'steps must be a list of 1 to 20 levels'];
  }
  const ids = new Set<string>();
  steps.forEach((s: Payload, i) => {
    const at = `step ${i + 1}`;
    errors.push(...text(s?.id, `${at} id`, 200), ...text(s?.name, `${at} name`, 80));
    errors.push(...required(s?.requires, `${at} requires`));
    if (typeof s?.id === 'string') {
      if (ids.has(s.id)) errors.push(`${at} id is used twice`);
      ids.add(s.id);
    }
  });
  return errors;
};

const milestoneErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 2000, false),
    ...required(v.requires, 'requires'),
  ];
};

const grantErrors = (g: unknown, i: number): Errors => {
  const v = (g ?? {}) as Payload;
  const at = `grant ${i + 1}`;
  if (v.kind === 'badge') return text(v.ref, `${at} badge`, 200);
  if (v.kind !== 'competency') return [`${at} must grant a competency or a badge`];
  const level = v.level as number;
  const points = v.points as number;
  const ok =
    Number.isInteger(level) &&
    level >= 0 &&
    level <= 10 &&
    Number.isInteger(points) &&
    points >= 0 &&
    points <= 1000 &&
    level + points > 0;
  return [
    ...text(v.ref, `${at} competency`, 200),
    ...(ok ? [] : [`${at} grants a level (0-10) or points (0-1000)`]),
  ];
};

const ruleErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const grants = v.grants;
  return [
    ...text(v.description, 'description', 200),
    ...(v.enabled === undefined || typeof v.enabled === 'boolean'
      ? []
      : ['enabled must be true or false']),
    ...(typeof v.trigger === 'string' && isTrigger(v.trigger) ? [] : ['unknown trigger']),
    ...text(v.object, 'object', 200, false),
    ...(Array.isArray(grants) && grants.length > 0 && grants.length <= 10
      ? grants.flatMap(grantErrors)
      : ['grants must be a list of 1 to 10 grants']),
  ];
};

const awardErrors = (p: unknown): Errors => [
  ...text((p as Payload).user, 'user', 200),
  ...text((p as Payload).note, 'note', 1000, false),
];

// ---- authorization ------------------------------------------------------------------

const tenantId = (e: DomainEvent) => e.context.tenant;
const manages = (e: DomainEvent, state: StateView) =>
  can(state, tenantId(e), e.actor, 'recognition.manage');
const mine = (state: StateView, e: DomainEvent) => tenantRecognition(state, tenantId(e));

/** Milestones that require each other would never be met: refuse the save. */
function milestoneCycle(state: StateView, e: DomainEvent): boolean {
  const all = { ...mine(state, e).milestones };
  const requires = (id: string): string[] => {
    const r = id === e.object.id ? (e.payload as Payload).requires : all[id]?.requires;
    return r
      ? leaves(r as RequirementExpr).flatMap((l) => (l.kind === 'milestone' ? [l.ref] : []))
      : [];
  };
  const seen = new Set<string>();
  const stack = requires(e.object.id);
  while (stack.length) {
    const id = stack.pop()!;
    if (id === e.object.id) return true;
    if (!seen.has(id)) {
      seen.add(id);
      stack.push(...requires(id));
    }
  }
  return false;
}

function grantsExist(state: StateView, e: DomainEvent, grants: RuleGrant[]): boolean {
  const skills = competenciesOf(state, tenantId(e)).competencies;
  const badges = mine(state, e).badges;
  return grants.every((g) => {
    if (g.kind === 'badge') return !!badges[g.ref] && !badges[g.ref]!.archived;
    const c = skills[g.ref];
    return !!c && !c.archived && g.level <= c.levels;
  });
}

const archivable =
  (kind: 'badges' | 'tracks', archived: boolean) => (e: DomainEvent, state: StateView) => {
    const item = mine(state, e)[kind][e.object.id];
    return manages(e, state) && !!item && item.archived !== archived;
  };

// ---- rules ----------------------------------------------------------------------------

const ctx = '{{event.context.tenant}}';

/** Check badges and levels for whoever an event moved forward. */
function progressRules(group: 'actor' | 'payload.user'): Rule[] {
  const user = group === 'actor' ? '{{event.actor}}' : '{{event.payload.user}}';
  const when = {
    type: Object.entries(TRIGGERS)
      .filter(([, subject]) => subject === group)
      .map(([type]) => type),
  };
  const name = group === 'actor' ? 'actor' : 'subject';
  return [
    {
      id: `recognition.badges-for-${name}`,
      description: 'Badges whose criteria are now met are awarded.',
      when,
      forEach: { query: 'recognition.badgesDue', args: { tenant: ctx, user } },
      onceKey: `${user}|${ctx}|{{item}}`,
      then: [
        {
          type: 'recognition.badge.awarded',
          actor: user,
          object: { kind: 'badge', id: '{{item}}' },
          payload: { user },
        },
      ],
    },
    {
      id: `recognition.levels-for-${name}`,
      description: 'Level steps whose requirements are now met are reached.',
      when,
      forEach: { query: 'recognition.levelsDue', args: { tenant: ctx, user } },
      onceKey: `${user}|${ctx}|{{item.track}}|{{item.step}}`,
      then: [
        {
          type: 'recognition.level.reached',
          actor: user,
          object: { kind: 'track', id: '{{item.track}}' },
          payload: { user, step: '{{item.step}}', name: '{{item.name}}' },
        },
      ],
    },
  ];
}

const definitionRules: Rule[] = [
  {
    id: 'recognition.badges-on-change',
    description: 'A new or changed badge goes to every member who already meets it.',
    when: { type: DEFINITION_CHANGES },
    forEach: { query: 'recognition.badgesDueAll', args: { tenant: ctx } },
    onceKey: `{{item.user}}|${ctx}|{{item.badge}}`,
    then: [
      {
        type: 'recognition.badge.awarded',
        actor: '{{item.user}}',
        object: { kind: 'badge', id: '{{item.badge}}' },
        payload: { user: '{{item.user}}' },
      },
    ],
  },
  {
    id: 'recognition.levels-on-change',
    description: 'A new or changed level track places every member at the right step.',
    when: { type: DEFINITION_CHANGES },
    forEach: { query: 'recognition.levelsDueAll', args: { tenant: ctx } },
    onceKey: `{{item.user}}|${ctx}|{{item.track}}|{{item.step}}`,
    then: [
      {
        type: 'recognition.level.reached',
        actor: '{{item.user}}',
        object: { kind: 'track', id: '{{item.track}}' },
        payload: { user: '{{item.user}}', step: '{{item.step}}', name: '{{item.name}}' },
      },
    ],
  },
];

const args = (a: Record<string, unknown>) => ({ tenant: String(a.tenant), user: String(a.user) });

export const recognitionModule = defineModule({
  id: 'recognition',
  eventTypes: {
    'recognition.badge.saved': {
      verb: Verbs.updated,
      validate: badgeErrors,
      authorize: manages,
    },
    'recognition.badge.archived': {
      verb: Verbs.deleted,
      authorize: archivable('badges', true),
    },
    'recognition.badge.restored': {
      verb: Verbs.updated,
      authorize: archivable('badges', false),
    },
    // Authored by a reviewer for someone else, or derived by rules (not authorized here).
    'recognition.badge.awarded': {
      verb: Verbs.earned,
      validate: awardErrors,
      authorize: (e, state) => {
        const user = String((e.payload as Payload).user);
        const badge = mine(state, e).badges[e.object.id];
        return (
          !!badge &&
          !badge.archived &&
          user !== e.actor &&
          !!memberOf(state, tenantId(e), user) &&
          !holds(state, tenantId(e), user, badge.id) &&
          can(state, tenantId(e), e.actor, 'content.review')
        );
      },
    },
    'recognition.badge.revoked': {
      verb: Verbs.deleted,
      validate: awardErrors,
      authorize: (e, state) =>
        manages(e, state) &&
        holds(state, tenantId(e), String((e.payload as Payload).user), e.object.id),
    },
    'recognition.track.saved': {
      verb: Verbs.updated,
      validate: trackErrors,
      authorize: manages,
    },
    'recognition.track.archived': {
      verb: Verbs.deleted,
      authorize: archivable('tracks', true),
    },
    'recognition.track.restored': {
      verb: Verbs.updated,
      authorize: archivable('tracks', false),
    },
    'recognition.level.reached': { verb: Verbs.passed, authorize: () => false },
    'recognition.milestone.saved': {
      verb: Verbs.updated,
      validate: milestoneErrors,
      authorize: (e, state) => manages(e, state) && !milestoneCycle(state, e),
    },
    'recognition.milestone.removed': {
      verb: Verbs.deleted,
      authorize: (e, state) => manages(e, state) && !!mine(state, e).milestones[e.object.id],
    },
    'recognition.rule.saved': {
      verb: Verbs.updated,
      validate: ruleErrors,
      authorize: (e, state) =>
        manages(e, state) && grantsExist(state, e, (e.payload as CustomRule).grants),
    },
    'recognition.rule.removed': {
      verb: Verbs.deleted,
      authorize: (e, state) => manages(e, state) && !!mine(state, e).rules[e.object.id],
    },
  },
  projections: [recognitionProjection],
  queries: {
    'recognition.badgesDue': (state, a) => badgesDue(state, args(a).tenant, args(a).user),
    'recognition.levelsDue': (state, a) => levelsDue(state, args(a).tenant, args(a).user),
    'recognition.badgesDueAll': (state, a) => badgesDueAll(state, String(a.tenant)),
    'recognition.levelsDueAll': (state, a) => levelsDueAll(state, String(a.tenant)),
    'recognition.badgeCount': (state, a) => badgesHeld(state, args(a).tenant, args(a).user).length,
  },
  progress: {
    badge: (state, s, req) => holds(state, s.tenant, s.user, req.ref),
    badges: (state, s) => badgesHeld(state, s.tenant, s.user).length,
    level: (state, s, req) => levelOn(state, s.tenant, s.user, req.ref),
    milestone: (state, s, req) => milestoneMet(state, s.tenant, s.user, req.ref),
  },
  rules: [...progressRules('actor'), ...progressRules('payload.user'), ...definitionRules],
  ruleSources: [customRules],
});
