import type { DomainEvent } from '../events/types';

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

/** Read-only access to projection states, given to rules, authorizers and the UI. */
export interface StateView {
  get<S>(projection: string): S;
}

export function defineProjection<S>(p: Projection<S>): Projection<S> {
  return p;
}
