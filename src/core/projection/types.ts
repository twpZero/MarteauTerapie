import type { DomainEvent } from '../events/types';
import type { Requirement } from '../unlock/graph';

/**
 * Pure reducer building a read model from events.
 * Must be deterministic and must not mutate `state`.
 */
export interface Projection<S = unknown> {
  name: string;
  initial: () => S;
  apply: (state: S, event: DomainEvent) => S;
}

/** A projection of any state type, for registries. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyProjection = Projection<any>;

/** Whose progress a requirement is checked against. */
export interface Subject {
  tenant: string;
  user: string;
}

/** How far `subject` is on a requirement kind owned by a module (boolean or level). */
export type ProgressFn = (state: StateView, subject: Subject, req: Requirement) => number | boolean;

/** Read-only access to projection states, given to rules, authorizers and the UI. */
export interface StateView {
  get<S>(projection: string): S;
  /** Progress on any requirement kind registered by a module; unknown kinds are false. */
  progress(req: Requirement, subject: Subject): number | boolean;
}

export function defineProjection<S>(p: Projection<S>): Projection<S> {
  return p;
}
