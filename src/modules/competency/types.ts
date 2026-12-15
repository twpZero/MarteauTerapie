import type { ObjectRef, RequirementExpr } from '@/core';

/** A way to classify competencies: IT domain, job role, category, a framework's roles... */
export interface Dimension {
  id: string;
  name: string;
  description: string;
  /** Framework that brought it in, absent when created in the organisation */
  source?: string;
}

/** A tag inside a dimension, optionally nested (NICE category > work role). */
export interface DimensionValue {
  id: string;
  dimension: string;
  label: string;
  description: string;
  parent?: string;
  source?: string;
}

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
  source?: string;
  archived: boolean;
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
  /** Content that produced it */
  object?: ObjectRef;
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
  alignments: Record<string, Alignment>;
  /** user -> competency -> standing */
  learners: Record<string, Record<string, Standing>>;
}

export interface CompetencyState {
  tenants: Record<string, TenantCompetencies>;
}

export interface DimensionInput {
  id: string;
  name: string;
  description?: string;
}
export interface ValueInput {
  id: string;
  dimension: string;
  label: string;
  description?: string;
  parent?: string | null;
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
  competencies?: CompetencyInput[];
  mappings?: MappingInput[];
}
