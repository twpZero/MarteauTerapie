import { ulid } from 'ulid';
import { envelopeErrors } from '../events/envelope';
import { HybridClock } from '../events/hlc';
import { compareEvents } from '../events/order';
import type { DomainEvent, EventDraft } from '../events/types';
import { signEvent, verifyEvent, type SigningIdentity } from '../crypto/signing';
import type { EventTypeDefinition, Guard, ModuleDefinition } from '../module/types';
import { ProjectionEngine, replay } from '../projection/engine';
import type { StateView } from '../projection/types';
import { RulesEngine } from '../rules/engine';
import type { Rule } from '../rules/types';
import type { EventStore } from '../store/types';
import { isSealedPayload, type PayloadVault } from './vault';

/** `sealed`: a private event this device has no key for; kept, but not in its state. */
export type EventStatus =
  'applied' | 'rejected' | 'unknown-type' | 'invalid-signature' | 'malformed' | 'sealed';

export interface LogEntry {
  event: DomainEvent;
  status: EventStatus;
  reason?: string;
  /** true when produced by a rule during processing (not stored, re-derived on replay) */
  derived: boolean;
}

export interface RuntimeOptions {
  store: EventStore;
  /** Device/node id used by the hybrid clock. */
  node: string;
  /** Key used to sign events authored by `actor` on this device. */
  signerFor?: (actor: string) => SigningIdentity | undefined;
  /** Reject authored events that are unsigned or whose signature does not verify. */
  requireSignatures?: boolean;
  /** Override the signature check (defaults to verifying against `event.signer`). */
  verify?: (event: DomainEvent) => Promise<boolean>;
  now?: () => number;
  newId?: () => string;
  /** Called when processing fails unexpectedly (defaults to console.error). */
  onError?: (error: unknown) => void;
  /** Max chain length of rule -> event -> rule. Protects against rule loops. */
  maxRuleDepth?: number;
  /** Keys for private event types (see `sealWith`). Can also be set with `useVault`. */
  vault?: PayloadVault;
}

export class DispatchError extends Error {}

type Listener = (entries: LogEntry[]) => void;

/**
 * Wires store, projections and rules. Authored events are stored and synced;
 * rule outputs are derived deterministically on every device during processing.
 */
export class Runtime {
  readonly projections = new ProjectionEngine();
  readonly rules = new RulesEngine();
  private readonly types = new Map<string, EventTypeDefinition>();
  private readonly modules = new Map<string, ModuleDefinition>();
  private readonly guards: Guard[] = [];
  private readonly clock: HybridClock;
  private readonly verified = new Map<string, boolean>();
  /** Clear payloads of private events, kept in memory only. null: no key for it yet. */
  private readonly opened = new Map<string, unknown>();
  private vault: PayloadVault | undefined;
  private readonly listeners = new Set<Listener>();
  private entries: LogEntry[] = [];
  private changes = 0;
  private lastApplied: DomainEvent | undefined;
  private unsubscribe: (() => void) | undefined;
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly opts: RuntimeOptions) {
    this.clock = new HybridClock(opts.node, opts.now);
    this.vault = opts.vault;
  }

  useVault(vault: PayloadVault): this {
    this.vault = vault;
    return this;
  }

  /** Tries again to open private events, e.g. once a key has reached this device. */
  async reopen(): Promise<void> {
    for (const [id, payload] of this.opened) if (payload === null) this.opened.delete(id);
    await this.enqueue(() => this.rebuild());
  }

  get state(): StateView {
    return this.projections;
  }

  use(module: ModuleDefinition): this {
    if (this.modules.has(module.id)) throw new Error(`Module already registered: ${module.id}`);
    this.modules.set(module.id, module);
    for (const [type, def] of Object.entries(module.eventTypes)) this.types.set(type, def);
    module.projections?.forEach((p) => this.projections.register(p));
    Object.entries(module.queries ?? {}).forEach(([n, q]) => this.rules.addQuery(n, q));
    module.rules?.forEach((r) => this.rules.addRule(r));
    module.ruleSources?.forEach((source) => this.rules.addSource(source));
    module.guards?.forEach((g) => this.guards.push(g));
    Object.entries(module.progress ?? {}).forEach(([k, fn]) =>
      this.projections.registerProgress(k, fn),
    );
    return this;
  }

  /** Load history and follow the store (remote events arriving through sync). */
  async start(): Promise<void> {
    await this.rebuild();
    this.unsubscribe = this.opts.store.subscribe((added) => {
      this.enqueue(() => this.ingest(added));
    });
  }

  stop(): void {
    this.unsubscribe?.();
  }

  /** Replace or add a rule, then replay so history reflects it. */
  async setRule(rule: Rule): Promise<void> {
    const errors = this.rules.validate(rule);
    if (errors.length) throw new DispatchError(errors.join('; '));
    this.rules.addRule(rule);
    await this.enqueue(() => this.rebuild());
  }

  /**
   * Validates, signs and appends an authored event. `signer` replaces this device's key
   * for the actor, for a key that isn't kept on the device (a recovery kit's).
   */
  async dispatch<P>(
    draft: EventDraft<P>,
    options: { signer?: SigningIdentity } = {},
  ): Promise<DomainEvent<P>> {
    const def = this.types.get(draft.type);
    if (!def) throw new DispatchError(`Unknown event type: ${draft.type}`);
    const errors = def.validate?.(draft.payload ?? {}) ?? [];
    if (errors.length) throw new DispatchError(`Invalid ${draft.type}: ${errors.join('; ')}`);

    let event = this.materialize(draft, def) as DomainEvent<P>;
    if (def.sealWith) {
      if (!this.vault) throw new DispatchError(`No keys on this device for ${draft.type}`);
      const clear = event.payload;
      const keyRef = def.sealWith(clear, event);
      const sealed = await this.vault.seal(event, keyRef);
      event = { ...event, payload: { sealed } as P };
      this.opened.set(event.id, clear);
    }
    const signer = options.signer ?? this.opts.signerFor?.(draft.actor);
    if (signer) event = (await signEvent(event, signer)) as DomainEvent<P>;
    else if (this.opts.requireSignatures) {
      throw new DispatchError(`No signing key for ${draft.actor} on this device`);
    }
    const denied = this.deny(event, def);
    if (denied) throw new DispatchError(`Not allowed: ${denied}`);
    this.verified.set(event.id, true);
    // The store notifies us; processing happens through ingest().
    await this.opts.store.append([event]);
    await this.queue;
    return event;
  }

  /** Counts processing rounds: changes even when a rebuild leaves the log the same length. */
  get version(): number {
    return this.changes;
  }

  /** Full log: authored and derived events with their status, in processing order. */
  log(): readonly LogEntry[] {
    return this.entries;
  }

  /** Chain of events that led to `eventId`, oldest first ("why did I get this badge?"). */
  explain(eventId: string): DomainEvent[] {
    const byId = new Map(this.entries.map((e) => [e.event.id, e.event]));
    const chain: DomainEvent[] = [];
    let current = byId.get(eventId);
    while (current) {
      chain.unshift(current);
      current = current.context.causedBy ? byId.get(current.context.causedBy) : undefined;
    }
    return chain;
  }

  /**
   * State as it was after the first `count` log entries (time travel).
   * Only applied events count; rejected ones never changed state.
   */
  stateAt(count: number): StateView {
    const events = this.entries
      .slice(0, count)
      .filter((e) => e.status === 'applied')
      .map((e) => e.event);
    return replay(
      this.projections.definitions(),
      events,
      undefined,
      this.projections.progressKinds(),
    );
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Recompute everything from the stored log. */
  async rebuild(): Promise<void> {
    const events = await this.opts.store.all();
    await this.verifyAll(events);
    await this.openAll(events);
    this.projections.reset();
    this.rules.reset();
    this.entries = [];
    this.lastApplied = undefined;
    const added = events.flatMap((e) => this.process(e));
    this.emit(added);
  }

  private async ingest(added: DomainEvent[]): Promise<void> {
    added.forEach((e) => this.clock.receive(e.hlc));
    const sorted = [...added].sort(compareEvents);
    const outOfOrder = this.lastApplied && compareEvents(sorted[0]!, this.lastApplied) < 0;
    if (outOfOrder) return this.rebuild();
    await this.verifyAll(sorted);
    await this.openAll(sorted);
    this.emit(sorted.flatMap((e) => this.process(e)));
  }

  private process(event: DomainEvent, depth = 0): LogEntry[] {
    // Rule outputs only exist at depth > 0; authored events come from the store.
    const derived = depth > 0;
    const problems = derived ? [] : envelopeErrors(event);
    if (!derived && problems.length === 0) this.lastApplied = event;
    const def = this.types.get(event.type);
    const entry = (status: EventStatus, reason?: string): LogEntry => ({
      event,
      status,
      derived,
      ...(reason ? { reason } : {}),
    });

    if (problems.length) return this.record(entry('malformed', `invalid ${problems.join(', ')}`));
    if (!def) return this.record(entry('unknown-type'));
    if (!derived && this.verified.get(event.id) === false) {
      return this.record(entry('invalid-signature'));
    }
    if (!derived && event.context.source === 'rule') {
      // Rule outputs are never accepted from the wire: they are re-derived locally.
      return this.record(entry('rejected', 'rule events cannot be authored'));
    }
    if (!derived) {
      const denied = this.deny(event, def);
      if (denied) return this.record(entry('rejected', denied));
    }

    // Private events: projections and rules see the clear payload, where there is one.
    let view = event;
    if (!derived && def.sealWith && isSealedPayload(event.payload)) {
      const clear = this.opened.get(event.id);
      if (clear === undefined || clear === null) return this.record(entry('sealed'));
      const invalid = def.validate?.(clear) ?? [];
      if (invalid.length) return this.record(entry('rejected', `invalid ${invalid.join(', ')}`));
      view = { ...event, payload: clear };
    } else if (!derived && def.sealWith) {
      return this.record(entry('rejected', 'private payload is not sealed'));
    }

    this.projections.apply(view);
    const out = this.record({ event: view, status: 'applied', derived });
    const maxDepth = this.opts.maxRuleDepth ?? 8;
    if (depth >= maxDepth) return out;

    for (const { drafts } of this.rules.evaluate(view, this.state)) {
      drafts.forEach((d, i) => {
        const child = this.derive(view, d, i);
        out.push(...this.process(child, depth + 1));
      });
    }
    return out;
  }

  /** Guards, then the type's own authorization. Returns a reason when refused. */
  private deny(event: DomainEvent, def: EventTypeDefinition): string | undefined {
    for (const guard of this.guards) {
      const reason = guard(event, this.state);
      if (reason) return reason;
    }
    if (def.authorize && !def.authorize(event, this.state)) {
      return `${event.actor} cannot emit ${event.type} at this point in history`;
    }
    return undefined;
  }

  private record(entry: LogEntry): LogEntry[] {
    this.entries.push(entry);
    return [entry];
  }

  private materialize(draft: EventDraft, def: EventTypeDefinition): DomainEvent {
    return {
      id: this.opts.newId?.() ?? ulid(this.opts.now?.()),
      type: draft.type,
      verb: draft.verb ?? def.verb,
      actor: draft.actor,
      object: draft.object,
      ...(draft.result ? { result: draft.result } : {}),
      context: { ...draft.context, source: draft.context.source ?? 'user' },
      payload: draft.payload ?? {},
      time: new Date(this.opts.now?.() ?? Date.now()).toISOString(),
      hlc: this.clock.tick(),
    };
  }

  /** Deterministic id and clock so every device derives identical events. */
  private derive(trigger: DomainEvent, draft: EventDraft, index: number): DomainEvent {
    const def = this.types.get(draft.type);
    return {
      id: `${trigger.id}~${draft.context.rule ?? 'rule'}~${index}`,
      type: draft.type,
      verb: draft.verb ?? def?.verb ?? '',
      actor: draft.actor,
      object: draft.object,
      ...(draft.result ? { result: draft.result } : {}),
      context: { ...draft.context, source: 'rule' },
      payload: draft.payload ?? {},
      time: trigger.time,
      hlc: trigger.hlc,
    };
  }

  private async verifyAll(events: DomainEvent[]): Promise<void> {
    const { verify, requireSignatures } = this.opts;
    if (!verify && !requireSignatures) return;
    const check = verify ?? ((e: DomainEvent) => verifyEvent(e));
    await Promise.all(
      events
        .filter((e) => !this.verified.has(e.id))
        .map(async (e) => this.verified.set(e.id, await check(e))),
    );
  }

  private async openAll(events: DomainEvent[]): Promise<void> {
    const vault = this.vault;
    const todo = events.filter(
      (e) =>
        !this.opened.has(e.id) && this.types.get(e.type)?.sealWith && isSealedPayload(e.payload),
    );
    await Promise.all(
      todo.map(async (e) => {
        const { sealed } = e.payload as { sealed: Parameters<PayloadVault['open']>[1] };
        try {
          const clear = vault ? await vault.open(e.context.tenant, sealed) : undefined;
          this.opened.set(e.id, clear ?? null);
        } catch {
          this.opened.set(e.id, null);
        }
      }),
    );
  }

  /** Serializes processing. A failing task is reported and never blocks the next ones. */
  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = () =>
      task().catch((error: unknown) => {
        (this.opts.onError ?? console.error)(error);
      });
    this.queue = this.queue.then(run);
    return this.queue;
  }

  private emit(entries: LogEntry[]): void {
    if (!entries.length) return;
    this.changes += 1;
    this.listeners.forEach((l) => l(entries));
  }
}
