import type { ObjectRef, RequirementExpr } from '@/core';

export const LOCALES = ['en', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
/** Text in other languages; a missing field falls back to the one written in the framework. */
export type Translations<K extends string> = Partial<Record<Locale, Partial<Record<K, string>>>>;

/** A way to classify competencies: IT domain, job role, category, a framework's roles... */
export interface Dimension {
  id: string;
  name: string;
  description: string;
  /** Framework that brought it in, absent when created in the organisation */
  source?: string;
  translations?: Translations<'name' | 'description'>;
}

/** A tag inside a dimension, optionally nested (NICE category > work role). */
export interface DimensionValue {
  id: string;
  dimension: string;
  label: string;
  description: string;
  parent?: string;
  source?: string;
  translations?: Translations<'label' | 'description'>;
}

/** Dimension that tells knowledge, know-how and soft skills apart (ECSF key skills seed). */
export const APTITUDE_DIMENSION = 'aptitude';

/** Sentences keyed by the item type (a dimension value id), `*` for any other item. */
export type BySort = Record<string, string>;
export const ANY_SORT = '*';

/** One level of a scale: what it's called and what a person at that level does. */
export interface ScaleStep {
  name: string;
  /** Matching Dreyfus stage */
  stage?: string;
  /** Matching level of a reference framework, e.g. e-CF "e-2" */
  reference?: string;
  /** Training usually followed to get there in the industry */
  training?: string;
  /** What a person at this level does, by item type */
  sentences: BySort;
  /**
   * Order of magnitude of practice by then, in hours: a rough guide, never a condition. The
   * level shows in how the job is done; hours usually go with it, not always.
   */
  hours?: number;
  /** The hours are a floor: this level is reached beyond them */
  orMore?: boolean;
  translations?: Partial<
    Record<Locale, { name?: string; stage?: string; training?: string; sentences?: BySort }>
  >;
}

/**
 * One level of one competency told concretely, as a Training Within Industry breakdown:
 * what reaching it looks like, the important step that gets there, its key points, why
 * it matters and what shows it.
 */
export interface LevelGuide {
  /** What a person at this level can do, with observable criteria: "Can …: …" */
  can: string;
  /** The important step to practise, starting with a verb */
  step: string;
  /** How to do the step well */
  keyPoints: string[];
  /** Why the step matters */
  why: string;
  /** What shows the level is reached */
  evidence: string;
}
/** Level guides in another language, one per level, in the same order. */
export type GuideTranslations = Partial<Record<Locale, LevelGuide[]>>;

/** A shared ladder of levels, like the stars of the trainer framework. */
export interface LevelScale {
  id: string;
  name: string;
  description: string;
  steps: ScaleStep[];
  source?: string;
  translations?: Translations<'name' | 'description'>;
}
export type ScaleInput = Omit<LevelScale, 'description' | 'source'> & { description?: string };

export interface Competency {
  id: string;
  name: string;
  description: string;
  /** Parent in the skill tree */
  parent?: string;
  /** Dimension value ids */
  tags: string[];
  /** Highest level (1..10) */
  levels: number;
  /** Aptitude points needed for each level, ascending, one per level */
  thresholds: number[];
  /** Locks the competency in the tree until met (level stays 0) */
  requires?: RequirementExpr;
  /**
   * Other competencies best learnt first, besides the parent: a recommended order that
   * never locks anything.
   */
  buildsOn?: string[];
  /** Level scale that describes each level; it has as many steps as `levels` */
  scale?: string;
  /** What each level of this competency looks like, one per level */
  guides?: LevelGuide[];
  guideTranslations?: GuideTranslations;
  source?: string;
  archived: boolean;
  translations?: Translations<'name' | 'description'>;
}

export type Relation = 'equivalent' | 'broader' | 'narrower' | 'related';
export const RELATIONS: readonly Relation[] = ['equivalent', 'broader', 'narrower', 'related'];

export interface MappingRef {
  kind: 'value' | 'competency';
  id: string;
}

/** A crosswalk link, e.g. an ECSF profile related to a NICE work role. */
export interface Mapping {
  id: string;
  from: MappingRef;
  to: MappingRef;
  relation: Relation;
  note: string;
  source?: string;
}

/** Content that grants a competency when finished. */
export interface Alignment {
  id: string;
  target: ObjectRef;
  competency: string;
  /** Minimum level granted (0 = points only) */
  level: number;
  points: number;
}

export interface Framework {
  id: string;
  name: string;
  version: string;
  url?: string;
  license?: string;
  note?: string;
  importedAt: string;
  importedBy: string;
}

export interface Evidence {
  event: string;
  kind: 'grant' | 'points' | 'revoke';
  by: string;
  source: 'user' | 'rule' | 'system';
  time: string;
  level?: number;
  points?: number;
  note?: string;
  /** Content or live session that produced it */
  object?: ObjectRef;
  /** Rating given in a live session (1 to 4, 0 when withdrawn) */
  rating?: number;
}

export interface Standing {
  granted: number;
  points: number;
  evidence: Evidence[];
}

export interface TenantCompetencies {
  frameworks: Record<string, Framework>;
  dimensions: Record<string, Dimension>;
  values: Record<string, DimensionValue>;
  competencies: Record<string, Competency>;
  mappings: Record<string, Mapping>;
  /** Level scales; absent in organisations from before scales */
  scales?: Record<string, LevelScale>;
  alignments: Record<string, Alignment>;
  /** user -> competency -> standing */
  learners: Record<string, Record<string, Standing>>;
  /** user -> the job profile (a dimension value) they aim for */
  targets: Record<string, string>;
}

export interface CompetencyState {
  tenants: Record<string, TenantCompetencies>;
}

export interface DimensionInput {
  id: string;
  name: string;
  description?: string;
  translations?: Translations<'name' | 'description'>;
}
export interface ValueInput {
  id: string;
  dimension: string;
  label: string;
  description?: string;
  parent?: string | null;
  translations?: Translations<'label' | 'description'>;
}
/** Payload of `competency.definition.saved` and framework entries; defaults fill the rest. */
export interface CompetencyInput {
  id: string;
  name: string;
  description?: string;
  parent?: string | null;
  tags?: string[];
  levels?: number;
  thresholds?: number[];
  requires?: RequirementExpr | null;
  buildsOn?: string[] | null;
  scale?: string | null;
  /** One per level; null clears them */
  guides?: LevelGuide[] | null;
  guideTranslations?: GuideTranslations | null;
  translations?: Translations<'name' | 'description'>;
}
export interface MappingInput {
  id: string;
  from: MappingRef;
  to: MappingRef;
  relation: Relation;
  note?: string;
}

/** Content of a framework import: a self-contained, signed bundle. */
export interface FrameworkBundle {
  id: string;
  name: string;
  version: string;
  url?: string;
  license?: string;
  note?: string;
  /** Frameworks that must be imported first */
  requires?: string[];
  dimensions?: DimensionInput[];
  values?: ValueInput[];
  /** Saved before the competencies that use them */
  scales?: ScaleInput[];
  competencies?: CompetencyInput[];
  mappings?: MappingInput[];
}
