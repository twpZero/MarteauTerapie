import type { RequirementExpr } from '@/core';

/** Who can earn a badge or climb a level track, from their organisation roles. */
export type Audience = 'everyone' | 'learners' | 'teachers';
export const AUDIENCES: readonly Audience[] = ['everyone', 'learners', 'teachers'];

export interface Badge {
  id: string;
  name: string;
  description: string;
  /** A short emoji or symbol */
  icon: string;
  /** #rrggbb */
  color: string;
  audience: Audience;
  /** Awarded automatically when met; absent for badges only reviewers award */
  criteria?: RequirementExpr;
  archived: boolean;
  createdBy: string;
}

export interface LevelStep {
  id: string;
  name: string;
  requires: RequirementExpr;
}

/** A ladder of levels, e.g. "Novice, Practitioner, Expert". Steps are climbed in order. */
export interface Track {
  id: string;
  name: string;
  description: string;
  audience: Audience;
  steps: LevelStep[];
  archived: boolean;
}

/** A named checkpoint that content can require ("Recon ready"). Computed, never stored. */
export interface Milestone {
  id: string;
  name: string;
  description: string;
  requires: RequirementExpr;
}

export type RuleGrant =
  | { kind: 'competency'; ref: string; level: number; points: number }
  | { kind: 'badge'; ref: string };

/** An organisation's own "when this happens, grant that" rule. */
export interface CustomRule {
  id: string;
  description: string;
  enabled: boolean;
  /** Event type that triggers it, from TRIGGERS */
  trigger: string;
  /** Only for this object id (a course, an exercise...) */
  object?: string;
  grants: RuleGrant[];
  createdBy: string;
}

export interface Award {
  badge: string;
  at: string;
  event: string;
  by: string;
  source: 'user' | 'rule' | 'system';
  note?: string;
  revoked?: { at: string; by: string; note?: string };
}

export interface LevelRecord {
  /** Steps reached, 1-based (0 = none) */
  step: number;
  at: string;
  event: string;
}

export interface TenantRecognition {
  badges: Record<string, Badge>;
  tracks: Record<string, Track>;
  milestones: Record<string, Milestone>;
  rules: Record<string, CustomRule>;
  /** user -> badge -> award */
  awards: Record<string, Record<string, Award>>;
  /** user -> track -> level */
  levels: Record<string, Record<string, LevelRecord>>;
}

export interface RecognitionState {
  tenants: Record<string, TenantRecognition>;
}
