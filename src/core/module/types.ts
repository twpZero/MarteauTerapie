import type { DomainEvent } from '../events/types';
import type { AnyProjection, ProgressFn, StateView } from '../projection/types';
import type { Query, RuleSource } from '../rules/engine';
import type { Rule } from '../rules/types';

export interface EventTypeDefinition {
  /** Default xAPI verb IRI for this event type. */
  verb: string;
  /** Returns validation errors for the payload (wrap a schema library here). */
  validate?: (payload: unknown) => string[];
  /**
   * Who may emit this event, evaluated against the state *at that point of history*.
   * Applied on dispatch and on replay, so forged events from other devices are ignored.
   * Rule-generated events are authorized by the rule, not by this check.
   */
  authorize?: (event: DomainEvent, state: StateView) => boolean;
  /**
   * Makes the payload private: returns the key reference (e.g. "staff", "member:sara") it
   * is sealed with before it is stored. Devices without that key keep the event, check
   * who wrote it, and leave it out of their state. `authorize` only sees the envelope
   * (the payload is sealed), so it must not depend on the payload.
   */
  sealWith?: (payload: unknown, event: DomainEvent) => string;
}

/**
 * Check applied to every authored event of every type, before type-level `authorize`.
 * Returns a rejection reason, or undefined to let the event through.
 */
export type Guard = (event: DomainEvent, state: StateView) => string | undefined;

/** Everything a feature brings. Core never imports modules; the app registers them. */
export interface ModuleDefinition {
  id: string;
  eventTypes: Record<string, EventTypeDefinition>;
  projections?: AnyProjection[];
  queries?: Record<string, Query>;
  rules?: Rule[];
  /** Rules defined in state, e.g. written by an organisation in a rules editor. */
  ruleSources?: RuleSource[];
  guards?: Guard[];
  /** Requirement kinds this module can answer for unlocks ("completed", "badge"...). */
  progress?: Record<string, ProgressFn>;
}

export function defineModule(m: ModuleDefinition): ModuleDefinition {
  for (const type of Object.keys(m.eventTypes)) {
    if (!type.startsWith(`${m.id}.`)) {
      throw new Error(`Event type "${type}" must be prefixed with module id "${m.id}."`);
    }
  }
  return m;
}
