import {
  defineProjection,
  leaves,
  meets,
  type DomainEvent,
  type ObjectRef,
  type RequirementExpr,
  type StateView,
} from '@/core';
import { builtInGuide } from './seed/guides';
import {
  ANY_SORT,
  APTITUDE_DIMENSION,
  LOCALES,
  type Alignment,
  type Competency,
  type CompetencyInput,
  type CompetencyState,
  type Dimension,
  type DimensionInput,
  type DimensionValue,
  type Evidence,
  type FrameworkBundle,
  type LevelGuide,
  type LevelScale,
  type MappingInput,
  type ScaleInput,
  type ScaleStep,
  type MappingRef,
  type Standing,
  type TenantCompetencies,
  type Locale,
  type Translations,
  type ValueInput,
} from './types';

export const COMPETENCY = 'competency';
export const competencyOf = (state: StateView) => state.get<CompetencyState>(COMPETENCY);

export const emptyTenant = (): TenantCompetencies => ({
  frameworks: {},
  dimensions: {},
  values: {},
  competencies: {},
  mappings: {},
  scales: {},
  alignments: {},
  learners: {},
  targets: {},
});
const EMPTY_TENANT = emptyTenant();
const EMPTY_STANDING: Standing = { granted: 0, points: 0, evidence: [] };

export function tenantOf(state: StateView, tenant: string): TenantCompetencies {
  return competencyOf(state).tenants[tenant] ?? EMPTY_TENANT;
}

/** Default aptitude points per level: 10, 30, 60, 100... */
export const defaultThresholds = (levels: number) =>
  Array.from({ length: levels }, (_, i) => ((i + 1) * (i + 2) * 10) / 2);

export const alignmentId = (target: ObjectRef, competency: string) =>
  `${target.kind}:${target.id}:${competency}`;

// ---- pure updates, shared by the projection and by import validation -----------

function without<T>(record: Record<string, T>, ids: Iterable<string>): Record<string, T> {
  const drop = new Set(ids);
  return Object.fromEntries(Object.entries(record).filter(([id]) => !drop.has(id)));
}

export function saveDimension(t: TenantCompetencies, d: DimensionInput, source?: string) {
  const previous = t.dimensions[d.id];
  const dimension = {
    id: d.id,
    name: d.name.trim(),
    description: d.description?.trim() ?? '',
    ...((source ?? previous?.source) ? { source: source ?? previous?.source } : {}),
    ...translated(d.translations ?? previous?.translations),
  };
  return { ...t, dimensions: { ...t.dimensions, [d.id]: dimension } };
}

/** Keeps translations that say something; none at all leaves the field out. */
function translated<K extends string>(t: Translations<K> | undefined) {
  if (!t) return {};
  const clean: Translations<K> = {};
  for (const locale of LOCALES) {
    const fields = Object.entries(t[locale] ?? {}).filter(
      ([, v]) => typeof v === 'string' && v.trim(),
    );
    if (fields.length) {
      clean[locale] = Object.fromEntries(
        fields.map(([k, v]) => [k, (v as string).trim()]),
      ) as Partial<Record<K, string>>;
    }
  }
  return Object.keys(clean).length ? { translations: clean } : {};
}

/** A name, label or description in `locale`, else as written. */
export function localized<K extends string>(
  item: { translations?: Translations<K> } & Partial<Record<K, string>>,
  field: K,
  locale: Locale,
): string {
  return item.translations?.[locale]?.[field] || item[field] || '';
}

export function saveValue(t: TenantCompetencies, v: ValueInput, source?: string) {
  const previous = t.values[v.id];
  const parent = v.parent === undefined ? previous?.parent : (v.parent ?? undefined);
  const value = {
    id: v.id,
    dimension: v.dimension,
    label: v.label.trim(),
    description: v.description?.trim() ?? '',
    ...(parent ? { parent } : {}),
    ...((source ?? previous?.source) ? { source: source ?? previous?.source } : {}),
    ...translated(v.translations ?? previous?.translations),
  };
  return { ...t, values: { ...t.values, [v.id]: value } };
}

export function saveCompetency(t: TenantCompetencies, c: CompetencyInput, source?: string) {
  const previous = t.competencies[c.id];
  const levels = c.levels ?? previous?.levels ?? 3;
  const thresholds =
    c.thresholds ??
    (previous && previous.levels === levels ? previous.thresholds : defaultThresholds(levels));
  const parent = c.parent === undefined ? previous?.parent : (c.parent ?? undefined);
  const requires = c.requires === undefined ? previous?.requires : (c.requires ?? undefined);
  const buildsOn = c.buildsOn === undefined ? previous?.buildsOn : (c.buildsOn ?? undefined);
  const scale = c.scale === undefined ? previous?.scale : (c.scale ?? undefined);
  const guides = c.guides === undefined ? previous?.guides : (c.guides ?? undefined);
  const guideTranslations =
    c.guideTranslations === undefined
      ? previous?.guideTranslations
      : (c.guideTranslations ?? undefined);
  const competency: Competency = {
    id: c.id,
    name: c.name.trim(),
    description: c.description?.trim() ?? previous?.description ?? '',
    tags: c.tags ?? previous?.tags ?? [],
    levels,
    thresholds,
    archived: previous?.archived ?? false,
    ...(parent ? { parent } : {}),
    ...(requires ? { requires } : {}),
    ...(buildsOn?.length ? { buildsOn: [...new Set(buildsOn)] } : {}),
    ...(scale ? { scale } : {}),
    // Guides describe each level: they only hold while the number of levels matches.
    ...(guides?.length === levels ? { guides } : {}),
    ...(guides?.length === levels && guideTranslations ? { guideTranslations } : {}),
    ...((source ?? previous?.source) ? { source: source ?? previous?.source } : {}),
    ...translated(c.translations ?? previous?.translations),
  };
  return { ...t, competencies: { ...t.competencies, [c.id]: competency } };
}

export function saveScale(t: TenantCompetencies, s: ScaleInput, source?: string) {
  const previous = t.scales?.[s.id];
  const scale: LevelScale = {
    id: s.id,
    name: s.name.trim(),
    description: s.description?.trim() ?? '',
    steps: s.steps,
    ...((source ?? previous?.source) ? { source: source ?? previous?.source } : {}),
    ...translated(s.translations ?? previous?.translations),
  };
  return { ...t, scales: { ...t.scales, [s.id]: scale } };
}

/** The scale step for a level of a competency, if its scale describes it. */
export function stepOf(t: TenantCompetencies, c: Competency, level: number): ScaleStep | undefined {
  const scale = c.scale ? t.scales?.[c.scale] : undefined;
  return scale?.steps.length === c.levels ? scale.steps[level - 1] : undefined;
}

/** The item type a scale's sentences are keyed by: the first tag the step has a sentence for. */
export function sortOf(step: ScaleStep, c: Competency): string {
  return c.tags.find((tag) => step.sentences[tag] !== undefined) ?? ANY_SORT;
}

/**
 * A competency's guide for a level, in the reader's language when translated: its own,
 * else the one we wrote for a built-in competency.
 */
export function levelGuide(c: Competency, level: number, locale: Locale): LevelGuide | undefined {
  const own = c.guides?.[level - 1];
  if (!own) return builtInGuide(c.source, c.id, level, locale);
  return c.guideTranslations?.[locale]?.[level - 1] ?? own;
}

/**
 * A scale step in the reader's language: name, stage, training, practice hours and what
 * reaching it looks like, from the competency's own guide when it has one for `level`,
 * else the scale's sentence for the item's type.
 */
export function localizedStep(step: ScaleStep, c: Competency, locale: Locale, level?: number) {
  const sort = sortOf(step, c);
  const tr = step.translations?.[locale];
  const guide = level === undefined ? undefined : levelGuide(c, level, locale);
  return {
    name: tr?.name || step.name,
    stage: tr?.stage || step.stage || '',
    reference: step.reference ?? '',
    training: tr?.training || step.training || '',
    hours: step.hours,
    orMore: !!step.orMore,
    sentence: guide?.can || tr?.sentences?.[sort] || step.sentences[sort] || '',
    guide,
  };
}

export function saveMapping(t: TenantCompetencies, m: MappingInput, source?: string) {
  const previous = t.mappings[m.id];
  const mapping = {
    id: m.id,
    from: m.from,
    to: m.to,
    relation: m.relation,
    note: m.note?.trim() ?? '',
    ...((source ?? previous?.source) ? { source: source ?? previous?.source } : {}),
  };
  return { ...t, mappings: { ...t.mappings, [m.id]: mapping } };
}

const refersTo = (ref: MappingRef, kind: MappingRef['kind'], ids: Set<string>) =>
  ref.kind === kind && ids.has(ref.id);

/** Remove values (and their dimension's tags and mappings); children move up. */
export function removeValues(t: TenantCompetencies, ids: string[]): TenantCompetencies {
  const gone = new Set(ids);
  const values = Object.fromEntries(
    Object.entries(without(t.values, gone)).map(([id, v]) => {
      if (!v.parent || !gone.has(v.parent)) return [id, v];
      let parent: string | undefined = v.parent;
      while (parent && gone.has(parent)) parent = t.values[parent]?.parent;
      const { parent: _old, ...rest } = v;
      return [id, parent ? { ...rest, parent } : rest];
    }),
  );
  const competencies = Object.fromEntries(
    Object.entries(t.competencies).map(([id, c]) => [
      id,
      c.tags.some((tag) => gone.has(tag))
        ? { ...c, tags: c.tags.filter((tag) => !gone.has(tag)) }
        : c,
    ]),
  );
  const mappings = Object.fromEntries(
    Object.entries(t.mappings).filter(
      ([, m]) => !refersTo(m.from, 'value', gone) && !refersTo(m.to, 'value', gone),
    ),
  );
  return { ...t, values, competencies, mappings };
}

export function importBundle(
  t: TenantCompetencies,
  b: FrameworkBundle,
  e: Pick<DomainEvent, 'actor' | 'time'>,
): TenantCompetencies {
  let next: TenantCompetencies = {
    ...t,
    frameworks: {
      ...t.frameworks,
      [b.id]: {
        id: b.id,
        name: b.name,
        version: b.version,
        ...(b.url ? { url: b.url } : {}),
        ...(b.license ? { license: b.license } : {}),
        ...(b.note ? { note: b.note } : {}),
        importedAt: e.time,
        importedBy: e.actor,
      },
    },
  };
  for (const d of b.dimensions ?? []) next = saveDimension(next, d, b.id);
  for (const v of b.values ?? []) next = saveValue(next, v, b.id);
  for (const s of b.scales ?? []) next = saveScale(next, s, b.id);
  for (const c of b.competencies ?? []) next = saveCompetency(next, c, b.id);
  for (const m of b.mappings ?? []) next = saveMapping(next, m, b.id);
  return next;
}

// ---- integrity -----------------------------------------------------------------

/** Walks `next(id)` from `start`; true when it comes back to `start`. */
function loops(start: string, next: (id: string) => string[]): boolean {
  const seen = new Set<string>();
  const stack = next(start);
  while (stack.length) {
    const id = stack.pop()!;
    if (id === start) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...next(id));
  }
  return false;
}

const requiredCompetencies = (r: RequirementExpr | undefined) =>
  r ? leaves(r).flatMap((l) => (l.kind === 'competency' ? [l.ref] : [])) : [];

/** What a competency is best learnt after: its parent, then what it builds on. */
export function foundationsOf(c: Competency | undefined): string[] {
  if (!c) return [];
  return [...(c.parent ? [c.parent] : []), ...(c.buildsOn ?? [])];
}

export function refExists(t: TenantCompetencies, ref: MappingRef): boolean {
  return ref.kind === 'value' ? !!t.values[ref.id] : !!t.competencies[ref.id];
}

/** Problems with the organisation's framework (dangling references, cycles). */
export function integrityErrors(t: TenantCompetencies): string[] {
  const errors: string[] = [];
  for (const v of Object.values(t.values)) {
    if (!t.dimensions[v.dimension]) errors.push(`${v.id}: unknown dimension ${v.dimension}`);
    if (v.parent) {
      const parent = t.values[v.parent];
      if (!parent) errors.push(`${v.id}: unknown parent ${v.parent}`);
      else if (parent.dimension !== v.dimension)
        errors.push(`${v.id}: parent in another dimension`);
      else if (loops(v.id, (id) => [t.values[id]?.parent ?? ''].filter(Boolean)))
        errors.push(`${v.id}: parent cycle`);
    }
  }
  for (const c of Object.values(t.competencies)) {
    for (const tag of c.tags) if (!t.values[tag]) errors.push(`${c.id}: unknown tag ${tag}`);
    if (c.parent && !t.competencies[c.parent]) errors.push(`${c.id}: unknown parent ${c.parent}`);
    if (c.parent && loops(c.id, (id) => [t.competencies[id]?.parent ?? ''].filter(Boolean)))
      errors.push(`${c.id}: parent cycle`);
    for (const r of requiredCompetencies(c.requires)) {
      if (!t.competencies[r]) errors.push(`${c.id}: requires unknown ${r}`);
    }
    if (loops(c.id, (id) => requiredCompetencies(t.competencies[id]?.requires)))
      errors.push(`${c.id}: requirement cycle`);
    for (const b of c.buildsOn ?? []) {
      if (!t.competencies[b]) errors.push(`${c.id}: builds on unknown ${b}`);
    }
    if (c.buildsOn?.length && loops(c.id, (id) => foundationsOf(t.competencies[id])))
      errors.push(`${c.id}: recommended order cycle`);
    if (c.scale) {
      const scale = t.scales?.[c.scale];
      if (!scale) errors.push(`${c.id}: unknown scale ${c.scale}`);
      else if (scale.steps.length !== c.levels)
        errors.push(
          `${c.id}: scale ${c.scale} has ${scale.steps.length} steps for ${c.levels} levels`,
        );
    }
  }
  for (const m of Object.values(t.mappings)) {
    if (!refExists(t, m.from) || !refExists(t, m.to)) errors.push(`${m.id}: dangling mapping`);
    if (m.from.kind === m.to.kind && m.from.id === m.to.id) errors.push(`${m.id}: maps to itself`);
  }
  return errors;
}

// ---- projection ----------------------------------------------------------------

function inTenant(
  s: CompetencyState,
  tenant: string,
  f: (t: TenantCompetencies) => TenantCompetencies,
): CompetencyState {
  return { tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? emptyTenant()) } };
}

function updateStanding(
  t: TenantCompetencies,
  user: string,
  competency: string,
  f: (s: Standing) => Standing,
): TenantCompetencies {
  const mine = t.learners[user] ?? {};
  return {
    ...t,
    learners: {
      ...t.learners,
      [user]: { ...mine, [competency]: f(mine[competency] ?? EMPTY_STANDING) },
    },
  };
}

const evidenceOf = (e: DomainEvent, kind: Evidence['kind'], extra: Partial<Evidence>) => ({
  event: e.id,
  kind,
  by: e.actor,
  source: e.context.source ?? 'user',
  time: e.time,
  ...extra,
});

const positive = (n: unknown) => (typeof n === 'number' && n > 0 ? Math.floor(n) : 0);

export const competencyProjection = defineProjection<CompetencyState>({
  name: COMPETENCY,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const id = e.object.id;
    const tenant = e.context.tenant;
    const p = e.payload as Record<string, unknown>;
    switch (e.type) {
      case 'competency.framework.imported':
        return inTenant(s, tenant, (t) =>
          importBundle(t, { ...(p as unknown as FrameworkBundle), id }, e),
        );
      case 'competency.dimension.saved':
        return inTenant(s, tenant, (t) =>
          saveDimension(t, { ...(p as unknown as DimensionInput), id }),
        );
      case 'competency.dimension.removed':
        return inTenant(s, tenant, (t) => {
          const values = Object.values(t.values).filter((v) => v.dimension === id);
          const next = removeValues(
            t,
            values.map((v) => v.id),
          );
          return { ...next, dimensions: without(next.dimensions, [id]) };
        });
      case 'competency.value.saved':
        return inTenant(s, tenant, (t) => saveValue(t, { ...(p as unknown as ValueInput), id }));
      case 'competency.value.removed':
        return inTenant(s, tenant, (t) => removeValues(t, [id]));
      case 'competency.definition.saved':
        return inTenant(s, tenant, (t) =>
          saveCompetency(t, { ...(p as unknown as CompetencyInput), id }),
        );
      case 'competency.definition.archived':
      case 'competency.definition.restored':
        return inTenant(s, tenant, (t) => {
          const c = t.competencies[id];
          if (!c) return t;
          const archived = e.type === 'competency.definition.archived';
          return { ...t, competencies: { ...t.competencies, [id]: { ...c, archived } } };
        });
      case 'competency.mapping.saved':
        return inTenant(s, tenant, (t) =>
          saveMapping(t, { ...(p as unknown as MappingInput), id }),
        );
      case 'competency.mapping.removed':
        return inTenant(s, tenant, (t) => ({ ...t, mappings: without(t.mappings, [id]) }));
      case 'competency.alignment.saved': {
        const a = p as unknown as Omit<Alignment, 'id'>;
        return inTenant(s, tenant, (t) => ({
          ...t,
          alignments: {
            ...t.alignments,
            [id]: {
              id,
              target: a.target,
              competency: a.competency,
              level: positive(a.level),
              points: positive(a.points),
            },
          },
        }));
      }
      case 'competency.alignment.removed':
        return inTenant(s, tenant, (t) => ({ ...t, alignments: without(t.alignments, [id]) }));
      case 'competency.granted': {
        const level = positive(p.level);
        const points = positive(p.points);
        const object = p.evidence as ObjectRef | undefined;
        const note = typeof p.note === 'string' && p.note ? p.note : undefined;
        return inTenant(s, tenant, (t) =>
          updateStanding(t, String(p.user), id, (st) => ({
            granted: Math.max(st.granted, level),
            points: st.points + points,
            evidence: [
              ...st.evidence,
              evidenceOf(e, 'grant', {
                ...(level ? { level } : {}),
                ...(points ? { points } : {}),
                ...(note ? { note } : {}),
                ...(object?.kind ? { object } : {}),
              }),
            ],
          })),
        );
      }
      case 'competency.points.adjusted': {
        const delta = typeof p.delta === 'number' ? Math.trunc(p.delta) : 0;
        const note = typeof p.reason === 'string' ? p.reason : undefined;
        // Points from a live session keep the session and the rating behind them.
        const session =
          typeof p.session === 'string'
            ? {
                object: { kind: 'session', id: p.session },
                ...(typeof p.rating === 'number' ? { rating: p.rating } : {}),
              }
            : {};
        return inTenant(s, tenant, (t) =>
          updateStanding(t, String(p.user), id, (st) => ({
            ...st,
            points: Math.max(0, st.points + delta),
            evidence: [
              ...st.evidence,
              evidenceOf(e, 'points', { points: delta, ...(note ? { note } : {}), ...session }),
            ],
          })),
        );
      }
      case 'competency.target.set':
        return inTenant(s, tenant, (t) => {
          const targets = { ...t.targets };
          if (typeof p.profile === 'string') targets[e.actor] = p.profile;
          else delete targets[e.actor];
          return { ...t, targets };
        });
      case 'competency.revoked': {
        const note = typeof p.note === 'string' && p.note ? p.note : undefined;
        return inTenant(s, tenant, (t) =>
          updateStanding(t, String(p.user), id, (st) => ({
            granted: 0,
            points: 0,
            evidence: [...st.evidence, evidenceOf(e, 'revoke', note ? { note } : {})],
          })),
        );
      }
      default:
        return s;
    }
  },
});

// ---- selectors -----------------------------------------------------------------

export function competencyById(
  state: StateView,
  tenant: string,
  id: string,
): Competency | undefined {
  return tenantOf(state, tenant).competencies[id];
}

export function standingOf(
  state: StateView,
  tenant: string,
  user: string,
  competency: string,
): Standing {
  return tenantOf(state, tenant).learners[user]?.[competency] ?? EMPTY_STANDING;
}

export interface LevelInfo {
  level: number;
  /** Level without prerequisites (what the evidence alone gives) */
  earned: number;
  points: number;
  levels: number;
  locked: boolean;
  missing: { kind: string; ref: string; min?: number }[];
  /** Points needed for the next level, when there is one */
  nextAt?: number;
}

const EVALUATING = new Set<string>();

export function levelInfo(
  state: StateView,
  tenant: string,
  user: string,
  competency: string,
): LevelInfo {
  const c = competencyById(state, tenant, competency);
  const st = standingOf(state, tenant, user, competency);
  if (!c) return { level: 0, earned: 0, points: st.points, levels: 0, locked: false, missing: [] };
  const fromPoints = c.thresholds.filter((x) => st.points >= x).length;
  const earned = Math.min(c.levels, Math.max(st.granted, fromPoints));
  // Requirement cycles are refused when saving; the guard keeps a bad import from looping.
  const key = `${tenant}|${user}|${competency}`;
  let status = { ok: true, missing: [] as LevelInfo['missing'] };
  if (c.requires && !EVALUATING.has(key)) {
    EVALUATING.add(key);
    try {
      status = meets(state, c.requires, { tenant, user });
    } finally {
      EVALUATING.delete(key);
    }
  }
  const nextAt = c.thresholds[fromPoints];
  return {
    level: status.ok ? earned : 0,
    earned,
    points: st.points,
    levels: c.levels,
    locked: !status.ok,
    missing: status.missing,
    ...(nextAt !== undefined ? { nextAt } : {}),
  };
}

export const levelOf = (state: StateView, tenant: string, user: string, competency: string) =>
  levelInfo(state, tenant, user, competency).level;

export function alignmentsFor(state: StateView, tenant: string, target: ObjectRef): Alignment[] {
  const t = tenantOf(state, tenant);
  return Object.values(t.alignments)
    .filter(
      (a) =>
        a.target.kind === target.kind &&
        a.target.id === target.id &&
        t.competencies[a.competency] &&
        !t.competencies[a.competency]!.archived,
    )
    .sort((a, b) => a.competency.localeCompare(b.competency));
}

/** Competencies where the user reached at least `min` levels. */
export function competenciesReached(state: StateView, tenant: string, user: string, min = 1) {
  const t = tenantOf(state, tenant);
  return Object.keys(t.learners[user] ?? {}).filter(
    (c) =>
      t.competencies[c] && !t.competencies[c].archived && levelOf(state, tenant, user, c) >= min,
  );
}

// ---- profiles --------------------------------------------------------------------

/** Values that tag active competencies, by dimension (aptitude types aside): job profiles. */
export function profilesOf(
  t: TenantCompetencies,
): { dimension: Dimension; values: DimensionValue[] }[] {
  const used = new Set(
    Object.values(t.competencies)
      .filter((c) => !c.archived)
      .flatMap((c) => c.tags),
  );
  return Object.values(t.dimensions)
    .filter((d) => d.id !== APTITUDE_DIMENSION)
    .map((dimension) => ({
      dimension,
      values: Object.values(t.values).filter((v) => v.dimension === dimension.id && used.has(v.id)),
    }))
    .filter((g) => g.values.length > 0);
}

/** Competencies by aptitude type, in the framework's order; untyped last. */
export function groupByAptitude(
  t: TenantCompetencies,
  items: Competency[],
): { aptitude?: DimensionValue; competencies: Competency[] }[] {
  const types = Object.values(t.values).filter((v) => v.dimension === APTITUDE_DIMENSION);
  const typed = new Set(types.map((v) => v.id));
  const groups = types
    .map((aptitude) => ({
      aptitude,
      competencies: items.filter((c) => c.tags.includes(aptitude.id)),
    }))
    .filter((g) => g.competencies.length > 0);
  const rest = items.filter((c) => !c.tags.some((tag) => typed.has(tag)));
  return rest.length ? [...groups, { competencies: rest }] : groups;
}

/** A profile's active competencies by aptitude type, in the framework's order; untyped last. */
export function aptitudeGroups(
  t: TenantCompetencies,
  profile: string,
): { aptitude?: DimensionValue; competencies: Competency[] }[] {
  return groupByAptitude(
    t,
    Object.values(t.competencies).filter((c) => !c.archived && c.tags.includes(profile)),
  );
}

// ---- target job --------------------------------------------------------------------

/** The job profile a person aims for, if it is still in the framework. */
export function targetOf(state: StateView, tenant: string, user: string): string | undefined {
  const t = tenantOf(state, tenant);
  const target = t.targets?.[user];
  return target && t.values[target] ? target : undefined;
}

export interface ProfileProgress {
  /** active competencies tagged with the profile */
  total: number;
  /** of which the person reached at least one level */
  reached: number;
  /** not reached yet, closest to their first level first */
  missing: { competency: Competency; points: number; needed: number }[];
}

/** How far a person is in a job profile. */
export function profileProgress(
  state: StateView,
  tenant: string,
  user: string,
  profile: string,
): ProfileProgress {
  const items = aptitudeGroups(tenantOf(state, tenant), profile).flatMap((g) => g.competencies);
  const infos = items.map((competency) => ({
    competency,
    info: levelInfo(state, tenant, user, competency.id),
  }));
  const missing = infos
    .filter((x) => x.info.level === 0)
    .map((x) => ({
      competency: x.competency,
      points: x.info.points,
      needed: x.competency.thresholds[0] ?? 0,
    }))
    .sort((a, b) => b.points / (b.needed || 1) - a.points / (a.needed || 1));
  return { total: items.length, reached: items.length - missing.length, missing };
}
