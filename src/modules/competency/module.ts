import { defineModule, requirementErrors, Verbs, type DomainEvent, type StateView } from '@/core';
import { canAccess } from '../access';
import { canEditCourse, exerciseOf, lessonOf, pathOf } from '../catalog';
import { can, memberOf } from '../tenancy';
import {
  alignmentId,
  alignmentsFor,
  competenciesReached,
  competencyProjection,
  importBundle,
  integrityErrors,
  levelOf,
  saveCompetency,
  saveDimension,
  saveMapping,
  saveValue,
  tenantOf,
} from './state';
import {
  APTITUDE_DIMENSION,
  LOCALES,
  RELATIONS,
  type CompetencyInput,
  type FrameworkBundle,
  type MappingInput,
  type TenantCompetencies,
  type ValueInput,
} from './types';

// ---- validation -----------------------------------------------------------------

type Errors = string[];
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

const text = (v: unknown, field: string, max: number, required = true): Errors => {
  if (v === undefined && !required) return [];
  if (typeof v !== 'string' || (required && !v.trim())) return [`${field} is required`];
  return v.length > max ? [`${field} must be at most ${max} characters`] : [];
};
const optionalRef = (v: unknown, field: string): Errors =>
  v === undefined || v === null || (typeof v === 'string' && v.length > 0 && v.length <= 200)
    ? []
    : [`${field} must be an id`];
const int = (v: unknown, field: string, min: number, max: number, required = false): Errors => {
  if (v === undefined && !required) return [];
  return Number.isInteger(v) && (v as number) >= min && (v as number) <= max
    ? []
    : [`${field} must be a whole number from ${min} to ${max}`];
};
const withId = (v: unknown, field: string): Errors =>
  isObject(v) ? text(v.id, `${field} id`, 200) : [`${field} must be an object`];

/** Optional text per language: `{ fr: { name: '...' } }`. */
const translationErrors = (v: unknown, limits: Record<string, number>): Errors => {
  if (v === undefined) return [];
  if (!isObject(v)) return ['translations must be an object'];
  return Object.entries(v).flatMap(([locale, fields]) => {
    if (!LOCALES.includes(locale as never)) return [`unknown language ${locale}`];
    if (!isObject(fields)) return [`translations.${locale} must be an object`];
    return Object.entries(fields).flatMap(([k, text]) =>
      limits[k] === undefined
        ? [`translations.${locale}.${k} is not translatable`]
        : typeof text !== 'string' || text.length > limits[k]
          ? [`translations.${locale}.${k} must be at most ${limits[k]} characters`]
          : [],
    );
  });
};

const dimensionErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  return [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 1000, false),
    ...translationErrors(v.translations, { name: 80, description: 1000 }),
  ];
};

const valueErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  return [
    ...text(v.dimension, 'dimension', 200),
    ...text(v.label, 'label', 120),
    ...text(v.description, 'description', 2000, false),
    ...optionalRef(v.parent, 'parent'),
    ...translationErrors(v.translations, { label: 120, description: 2000 }),
  ];
};

/** One level guide: short texts and a few key points. */
const guideErrors = (g: unknown, field: string): Errors => {
  if (!isObject(g)) return [`${field} must be an object`];
  const errors = [
    ...text(g.can, `${field} can`, 600),
    ...text(g.step, `${field} step`, 300),
    ...text(g.why, `${field} why`, 400),
    ...text(g.evidence, `${field} evidence`, 400),
  ];
  const points = g.keyPoints;
  const ok =
    Array.isArray(points) &&
    points.length >= 1 &&
    points.length <= 6 &&
    points.every((x) => typeof x === 'string' && x.trim().length > 0 && x.length <= 300);
  if (!ok) errors.push(`${field} keyPoints must be 1 to 6 short texts`);
  return errors;
};

/** One guide per level, when the competency says how many levels it has. */
const guideListErrors = (list: unknown, field: string, levels: unknown): Errors => {
  if (!Array.isArray(list) || list.length < 1 || list.length > 10) {
    return [`${field} must be a list of 1 to 10 level guides`];
  }
  return [
    ...(typeof levels === 'number' && list.length !== levels
      ? [`${field} must have one guide per level`]
      : []),
    ...list.flatMap((g, i) => guideErrors(g, `${field}[${i}]`)),
  ];
};

const competencyErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  const errors = [
    // Long enough for framework statements quoted verbatim (ECSF key skills).
    ...text(v.name, 'name', 300),
    ...text(v.description, 'description', 4000, false),
    ...optionalRef(v.parent, 'parent'),
    ...int(v.levels, 'levels', 1, 10),
    ...optionalRef(v.scale, 'scale'),
    ...requirementErrors(v.requires),
    ...translationErrors(v.translations, { name: 300, description: 4000 }),
    ...(v.guides === undefined || v.guides === null
      ? []
      : guideListErrors(v.guides, 'guides', v.levels)),
  ];
  if (v.guideTranslations !== undefined && v.guideTranslations !== null) {
    if (!isObject(v.guideTranslations)) errors.push('guideTranslations must be an object');
    else
      for (const [locale, list] of Object.entries(v.guideTranslations)) {
        if (!LOCALES.includes(locale as never))
          errors.push(`guideTranslations.${locale} is not a language`);
        else errors.push(...guideListErrors(list, `guideTranslations.${locale}`, v.levels));
      }
  }
  if (v.buildsOn !== undefined && v.buildsOn !== null) {
    const ok =
      Array.isArray(v.buildsOn) &&
      v.buildsOn.length <= 10 &&
      v.buildsOn.every((t) => typeof t === 'string' && t.length > 0 && t.length <= 200);
    if (!ok) errors.push('buildsOn must be a list of at most 10 competency ids');
  }
  if (v.tags !== undefined) {
    const ok =
      Array.isArray(v.tags) && v.tags.length <= 50 && v.tags.every((t) => typeof t === 'string');
    if (!ok) errors.push('tags must be a list of ids');
  }
  if (v.thresholds !== undefined) {
    const t = v.thresholds;
    const ok =
      Array.isArray(t) &&
      t.length === v.levels &&
      t.every((x, i) => Number.isInteger(x) && x > 0 && x <= 100000 && (i === 0 || x > t[i - 1]));
    if (!ok) errors.push('thresholds must be ascending points, one per level');
  }
  return errors;
};

/** Sentences by item type: a few short texts keyed by id. */
const sentenceErrors = (v: unknown, field: string): Errors =>
  isObject(v) &&
  Object.keys(v).length <= 20 &&
  Object.entries(v).every(
    ([k, x]) => k.length > 0 && k.length <= 200 && typeof x === 'string' && x.length <= 600,
  )
    ? []
    : [`${field} must map item types to sentences of at most 600 characters`];

const stepErrors = (step: unknown, i: number): Errors => {
  if (!isObject(step)) return [`steps[${i}] must be an object`];
  const field = `steps[${i}]`;
  const errors = [
    ...text(step.name, `${field} name`, 80),
    ...text(step.stage, `${field} stage`, 80, false),
    ...text(step.reference, `${field} reference`, 40, false),
    ...text(step.training, `${field} training`, 400, false),
    ...sentenceErrors(step.sentences, `${field} sentences`),
  ];
  if (
    step.hours !== undefined &&
    !(
      Number.isInteger(step.hours) &&
      (step.hours as number) > 0 &&
      (step.hours as number) <= 100000
    )
  ) {
    errors.push(`${field} hours must be a whole number of hours`);
  }
  if (step.orMore !== undefined && typeof step.orMore !== 'boolean') {
    errors.push(`${field} orMore must be true or false`);
  }
  if (step.translations !== undefined) {
    if (!isObject(step.translations)) errors.push(`${field} translations must be an object`);
    else
      for (const [locale, tr] of Object.entries(step.translations)) {
        const where = `${field} translations.${locale}`;
        if (!LOCALES.includes(locale as never) || !isObject(tr)) {
          errors.push(`${where} is not a language`);
          continue;
        }
        errors.push(
          ...text(tr.name, `${where} name`, 80, false),
          ...text(tr.stage, `${where} stage`, 80, false),
          ...text(tr.training, `${where} training`, 400, false),
          ...(tr.sentences === undefined ? [] : sentenceErrors(tr.sentences, `${where} sentences`)),
        );
      }
  }
  return errors;
};

const scaleErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  return [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 1000, false),
    ...translationErrors(v.translations, { name: 80, description: 1000 }),
    ...(Array.isArray(v.steps) && v.steps.length >= 1 && v.steps.length <= 10
      ? v.steps.flatMap(stepErrors)
      : ['steps must be a list of 1 to 10 levels']),
  ];
};

const refErrors = (r: unknown, field: string): Errors =>
  isObject(r) && (r.kind === 'value' || r.kind === 'competency') && typeof r.id === 'string'
    ? []
    : [`${field} must reference a value or a competency`];

const mappingErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  return [
    ...refErrors(v.from, 'from'),
    ...refErrors(v.to, 'to'),
    ...(RELATIONS.includes(v.relation as never) ? [] : ['unknown relation']),
    ...text(v.note, 'note', 1000, false),
  ];
};

const TARGETS = ['course', 'lesson', 'exercise', 'path'];

const alignmentErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  const target = v.target;
  const errors = [
    ...(isObject(target) && TARGETS.includes(target.kind as string) && typeof target.id === 'string'
      ? []
      : ['target must be a course, lesson, exercise or path']),
    ...text(v.competency, 'competency', 200),
    ...int(v.level, 'level', 0, 10, true),
    ...int(v.points, 'points', 0, 1000, true),
  ];
  if (!errors.length && !(v.level as number) && !(v.points as number)) {
    errors.push('an alignment grants a level or points');
  }
  return errors;
};

const grantErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  const errors = [
    ...text(v.user, 'user', 200),
    ...int(v.level, 'level', 0, 10),
    ...int(v.points, 'points', 0, 1000),
    ...text(v.note, 'note', 1000, false),
  ];
  if (!errors.length && !v.level && !v.points) errors.push('a grant gives a level or points');
  return errors;
};

const MAX_ITEMS = 2000;
const listErrors = (list: unknown, field: string, item: (v: unknown) => Errors): Errors => {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_ITEMS) {
    return [`${field} must be a list of at most ${MAX_ITEMS}`];
  }
  return list.flatMap((v, i) => {
    const errors = [...withId(v, `${field}[${i}]`), ...(isObject(v) ? item(v) : [])];
    return errors.map((e) => `${field}[${i}]: ${e}`);
  });
};

const frameworkErrors = (p: unknown): Errors => {
  const v = p as Record<string, unknown>;
  return [
    ...text(v.name, 'name', 120),
    ...text(v.version, 'version', 40),
    ...text(v.url, 'url', 500, false),
    ...text(v.license, 'license', 200, false),
    ...text(v.note, 'note', 2000, false),
    ...(v.requires === undefined ||
    (Array.isArray(v.requires) && v.requires.every((r) => typeof r === 'string'))
      ? []
      : ['requires must be a list of framework ids']),
    ...listErrors(v.dimensions, 'dimensions', dimensionErrors),
    ...listErrors(v.values, 'values', valueErrors),
    ...listErrors(v.scales, 'scales', scaleErrors),
    ...listErrors(v.competencies, 'competencies', competencyErrors),
    ...listErrors(v.mappings, 'mappings', mappingErrors),
  ];
};

// ---- authorization ----------------------------------------------------------------

const tenantId = (e: DomainEvent) => e.context.tenant;
const manages = (e: DomainEvent, state: StateView) =>
  can(state, tenantId(e), e.actor, 'competencies.manage');
/** Managers only, and the change must leave the organisation's framework consistent. */
const consistent =
  (f: (t: TenantCompetencies, e: DomainEvent) => TenantCompetencies) =>
  (e: DomainEvent, state: StateView) =>
    manages(e, state) && integrityErrors(f(tenantOf(state, tenantId(e)), e)).length === 0;
const has =
  (kind: 'dimensions' | 'values' | 'competencies' | 'mappings') =>
  (e: DomainEvent, state: StateView) =>
    manages(e, state) && !!tenantOf(state, tenantId(e))[kind][e.object.id];
const input = <T>(e: DomainEvent) => ({ ...(e.payload as T), id: e.object.id });

/** Can the actor edit the content an alignment points at? */
export function canEditTarget(
  state: StateView,
  tenant: string,
  user: string,
  target: { kind: string; id: string },
): boolean {
  switch (target.kind) {
    case 'course':
      return canEditCourse(state, tenant, user, target.id);
    case 'lesson': {
      const l = lessonOf(state, tenant, target.id);
      return !!l && canEditCourse(state, tenant, user, l.course);
    }
    case 'exercise': {
      const x = exerciseOf(state, tenant, target.id);
      const l = x && lessonOf(state, tenant, x.lesson);
      return !!l && canEditCourse(state, tenant, user, l.course);
    }
    case 'path':
      return (
        !!pathOf(state, tenant, target.id) &&
        canAccess(state, tenant, user, { kind: 'path', id: target.id }, 'edit')
      );
    default:
      return false;
  }
}

const activeCompetency = (e: DomainEvent, state: StateView, id: string) => {
  const c = tenantOf(state, tenantId(e)).competencies[id];
  return c && !c.archived ? c : undefined;
};

const ctx = '{{event.context.tenant}}';

export const competencyModule = defineModule({
  id: 'competency',
  eventTypes: {
    'competency.framework.imported': {
      verb: Verbs.created,
      validate: frameworkErrors,
      authorize: (e, state) => {
        const t = tenantOf(state, tenantId(e));
        const bundle = input<FrameworkBundle>(e);
        return (
          (bundle.requires ?? []).every((r) => t.frameworks[r]) &&
          consistent((t) => importBundle(t, bundle, e))(e, state)
        );
      },
    },
    'competency.dimension.saved': {
      verb: Verbs.updated,
      validate: dimensionErrors,
      authorize: consistent((t, e) => saveDimension(t, input(e))),
    },
    'competency.dimension.removed': { verb: Verbs.deleted, authorize: has('dimensions') },
    'competency.value.saved': {
      verb: Verbs.updated,
      validate: valueErrors,
      authorize: consistent((t, e) => saveValue(t, input<ValueInput>(e))),
    },
    'competency.value.removed': { verb: Verbs.deleted, authorize: has('values') },
    'competency.definition.saved': {
      verb: Verbs.updated,
      validate: competencyErrors,
      authorize: consistent((t, e) => saveCompetency(t, input<CompetencyInput>(e))),
    },
    'competency.definition.archived': {
      verb: Verbs.deleted,
      authorize: (e, state) =>
        has('competencies')(e, state) && !!activeCompetency(e, state, e.object.id),
    },
    'competency.definition.restored': {
      verb: Verbs.updated,
      authorize: (e, state) =>
        has('competencies')(e, state) && !activeCompetency(e, state, e.object.id),
    },
    'competency.mapping.saved': {
      verb: Verbs.updated,
      validate: mappingErrors,
      authorize: consistent((t, e) => saveMapping(t, input<MappingInput>(e))),
    },
    'competency.mapping.removed': { verb: Verbs.deleted, authorize: has('mappings') },
    'competency.alignment.saved': {
      verb: Verbs.updated,
      validate: alignmentErrors,
      authorize: (e, state) => {
        const p = e.payload as {
          target: { kind: string; id: string };
          competency: string;
          level: number;
        };
        const c = activeCompetency(e, state, p.competency);
        return (
          !!c &&
          p.level <= c.levels &&
          e.object.id === alignmentId(p.target, p.competency) &&
          canEditTarget(state, tenantId(e), e.actor, p.target)
        );
      },
    },
    'competency.alignment.removed': {
      verb: Verbs.deleted,
      authorize: (e, state) => {
        const a = tenantOf(state, tenantId(e)).alignments[e.object.id];
        return (
          !!a &&
          (canEditTarget(state, tenantId(e), e.actor, a.target) ||
            can(state, tenantId(e), e.actor, 'tenant.manage'))
        );
      },
    },
    // Authored by a reviewer for someone else, or derived by rules (not authorized here).
    'competency.granted': {
      verb: Verbs.earned,
      validate: grantErrors,
      authorize: (e, state) => {
        const p = e.payload as { user: string; level?: number };
        const c = activeCompetency(e, state, e.object.id);
        return (
          !!c &&
          (p.level ?? 0) <= c.levels &&
          p.user !== e.actor &&
          !!memberOf(state, tenantId(e), p.user) &&
          can(state, tenantId(e), e.actor, 'content.review')
        );
      },
    },
    'competency.target.set': {
      verb: Verbs.updated,
      validate: (p) => optionalRef((p as { profile?: unknown } | undefined)?.profile, 'profile'),
      authorize: (e, state) => {
        const profile = (e.payload as { profile?: string } | undefined)?.profile;
        const t = tenantOf(state, tenantId(e));
        const value = profile ? t.values[profile] : undefined;
        return (
          e.object.id === e.actor &&
          !!memberOf(state, tenantId(e), e.actor) &&
          (!profile || (!!value && value.dimension !== APTITUDE_DIMENSION))
        );
      },
    },
    'competency.revoked': {
      verb: Verbs.deleted,
      validate: (p) => [
        ...text((p as { user?: unknown }).user, 'user', 200),
        ...text((p as { note?: unknown }).note, 'note', 1000, false),
      ],
      authorize: (e, state) => has('competencies')(e, state),
    },
    // Derived only: feedback consolidation (M5) adjusts aptitude points through rules.
    'competency.points.adjusted': { verb: Verbs.updated, authorize: () => false },
  },
  projections: [competencyProjection],
  queries: {
    'competency.alignmentsFor': (state, args) =>
      alignmentsFor(state, String(args.tenant), {
        kind: String(args.kind),
        id: String(args.id),
      }).map(({ competency, level, points }) => ({ competency, level, points })),
    'competency.level': (state, args) =>
      levelOf(state, String(args.tenant), String(args.user), String(args.competency)),
    'competency.count': (state, args) =>
      competenciesReached(
        state,
        String(args.tenant),
        String(args.user),
        typeof args.min === 'number' ? args.min : 1,
      ).length,
  },
  progress: {
    competency: (state, subject, req) => levelOf(state, subject.tenant, subject.user, req.ref),
    // "any N competencies": the ref is not used.
    competencies: (state, subject) =>
      competenciesReached(state, subject.tenant, subject.user).length,
  },
  rules: [
    {
      id: 'competency.from-alignment',
      description: 'Finishing aligned content grants its competencies (once per learner).',
      when: {
        type: [
          'catalog.exercise.passed',
          'catalog.lesson.completed',
          'catalog.course.completed',
          'catalog.path.completed',
        ],
      },
      forEach: {
        query: 'competency.alignmentsFor',
        args: { tenant: ctx, kind: '{{event.object.kind}}', id: '{{event.object.id}}' },
      },
      onceKey: `{{event.actor}}|${ctx}|{{item.competency}}|{{event.object.kind}}|{{event.object.id}}`,
      then: [
        {
          type: 'competency.granted',
          object: { kind: 'competency', id: '{{item.competency}}' },
          payload: {
            user: '{{event.actor}}',
            level: '{{item.level}}',
            points: '{{item.points}}',
            evidence: { kind: '{{event.object.kind}}', id: '{{event.object.id}}' },
          },
        },
      ],
    },
  ],
});
