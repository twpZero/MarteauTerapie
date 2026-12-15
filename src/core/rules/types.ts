import type { Comparison, Expr } from '../expr';
import type { EventResult, ObjectRef, Scope } from '../events/types';

/**
 * Condition leaves:
 * - `fact`: a dot path on the triggering event ("result.score").
 * - `query`: a named query over projections, with args (strings may be templates).
 */
export type ConditionLeaf =
  | ({ fact: string } & Comparison)
  | ({ query: string; args?: Record<string, unknown> } & Comparison);

export type Condition = Expr<ConditionLeaf>;

/** Event emitted by a rule. String values may use {{event.path}} templates. */
export interface EmitSpec {
  type: string;
  verb?: string;
  actor?: string;
  object: ObjectRef;
  result?: EventResult;
  scope?: Scope;
  payload?: Record<string, unknown>;
}

export interface Rule {
  id: string;
  /** Human readable, shown in award explanations. */
  description?: string;
  enabled?: boolean;
  /** Event pattern: dot path -> expected value (or array of accepted values). */
  when: Record<string, unknown>;
  /**
   * Fan out: run `if`/`then`/`onceKey` once per item returned by a query (an array).
   * Templates then also see `{{item.x}}`. Without it the rule runs once per event.
   */
  forEach?: { query: string; args?: Record<string, unknown> };
  if?: Condition;
  then: EmitSpec[];
  /**
   * Fire at most once per key, e.g. "{{event.actor}}" for a badge granted once per user.
   * Defaults to once per triggering event.
   */
  onceKey?: string;
}
