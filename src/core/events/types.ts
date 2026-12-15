/** Who can see an event. Encryption keys are chosen per scope. */
export type Scope =
  { kind: 'tenant' } | { kind: 'group'; id: string } | { kind: 'private'; userId: string };

export interface ObjectRef {
  kind: string;
  id: string;
}

export interface EventResult {
  score?: number;
  success?: boolean;
  completion?: boolean;
  extra?: Record<string, unknown>;
}

export type EventSource = 'user' | 'rule' | 'system';

export interface EventContext {
  tenant: string;
  scope: Scope;
  /** Id of the event that caused this one (rule outputs). */
  causedBy?: string;
  source: EventSource;
  /** Rule that produced the event, when source is 'rule'. */
  rule?: string;
}

/**
 * Single source of truth. xAPI-shaped so the log can be forwarded to an LRS.
 * Events are immutable: corrections are new events.
 */
export interface DomainEvent<P = unknown> {
  id: string;
  /** module.entity.verb, e.g. "catalog.lesson.completed" */
  type: string;
  /** xAPI verb IRI */
  verb: string;
  actor: string;
  object: ObjectRef;
  result?: EventResult;
  context: EventContext;
  payload: P;
  /** ISO time from the author's clock */
  time: string;
  /** Hybrid logical clock, gives a total order across devices */
  hlc: string;
  /** Ed25519 signature (base64url) over the canonical event without `sig` */
  sig?: string;
  /** Signer's Ed25519 public key (base64url): events are self-certifying */
  signer?: string;
}

/** What callers provide; ids, clocks and signatures are filled in by the runtime. */
export interface EventDraft<P = unknown> {
  type: string;
  verb?: string;
  actor: string;
  object: ObjectRef;
  result?: EventResult;
  context: Omit<EventContext, 'source'> & { source?: EventSource };
  payload?: P;
}
