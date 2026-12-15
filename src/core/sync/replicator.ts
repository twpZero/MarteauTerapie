import { open, seal, type Sealed, type SymmetricKey } from '../crypto/encryption';
import { envelopeErrors } from '../events/envelope';
import type { DomainEvent } from '../events/types';
import type { EventStore } from '../store/types';
import type { SyncRoom, SyncScope, SyncStats } from './types';

export interface ReplicatorOptions {
  store: EventStore;
  room: SyncRoom;
  key: SymmetricKey;
  scope: SyncScope;
  /** Larger entries are ignored (protects against a peer flooding the room). */
  maxEntryBytes?: number;
}

/**
 * Keeps a local event store and a sync room in step, both ways. Events are sealed with
 * the room key before they leave the device. What comes in is only appended to the store:
 * the runtime then checks signatures and permissions like for any other event, so a peer
 * can add noise but cannot forge history.
 */
export class Replicator {
  private readonly actors = new Set<string>();
  private readonly unreadable = new Set<string>();
  private readonly pending = new Set<string>();
  private sent = 0;
  private received = 0;
  private stops: (() => void)[] = [];
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly opts: ReplicatorOptions) {}

  async start(): Promise<void> {
    const { store, room, scope } = this.opts;
    const events = await store.all();
    events
      .filter((e) => e.context.tenant === scope.tenant)
      .forEach((e) => this.actors.add(e.actor));
    scope.localActors?.().forEach((a) => this.actors.add(a));
    this.stops.push(store.subscribe((added) => void this.enqueue(() => this.onLocal(added))));
    this.stops.push(room.observe((ids) => void this.enqueue(() => this.pull(ids))));
    await this.enqueue(() => this.push(events.filter((e) => this.belongs(e))));
    await this.enqueue(() => this.pull(room.ids()));
  }

  /**
   * Bring someone into the room before they have events here, such as a person joining
   * with an invite: their public key and name must reach the others first.
   */
  introduce(actor: string): Promise<void> {
    return this.enqueue(async () => {
      if (this.actors.has(actor)) return;
      this.actors.add(actor);
      const { store, scope } = this.opts;
      const shared = (await store.all()).filter((e) => scope.isShared(e) && e.actor === actor);
      await this.push(shared);
    });
  }

  stop(): void {
    this.stops.forEach((s) => s());
    this.stops = [];
  }

  /** Resolves once everything queued so far is done (for tests and status). */
  idle(): Promise<unknown> {
    return this.queue;
  }

  stats(): SyncStats {
    return { sent: this.sent, received: this.received, unreadable: this.unreadable.size };
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private belongs(e: DomainEvent): boolean {
    const { scope } = this.opts;
    return e.context.tenant === scope.tenant || (scope.isShared(e) && this.actors.has(e.actor));
  }

  private async onLocal(added: DomainEvent[]): Promise<void> {
    const { scope, store } = this.opts;
    const newcomers = added
      .filter((e) => e.context.tenant === scope.tenant && !this.actors.has(e.actor))
      .map((e) => e.actor);
    newcomers.forEach((a) => this.actors.add(a));
    let events = added.filter((e) => this.belongs(e));
    if (newcomers.length) {
      // Someone new appeared here: bring their public keys and name along.
      const shared = (await store.all()).filter(
        (e) => scope.isShared(e) && newcomers.includes(e.actor),
      );
      events = [...events, ...shared];
    }
    await this.push(events);
  }

  private async push(events: DomainEvent[]): Promise<void> {
    const { room, key } = this.opts;
    const fresh = events.filter((e) => !room.has(e.id));
    if (fresh.length === 0) return;
    const entries: Record<string, Sealed> = {};
    for (const e of fresh) entries[e.id] = await seal(e, key);
    // Another device may have added some while we were sealing.
    for (const id of Object.keys(entries)) if (room.has(id)) delete entries[id];
    room.put(entries);
    this.sent += Object.keys(entries).length;
  }

  private async pull(ids: string[]): Promise<void> {
    const { room, store, key } = this.opts;
    const max = this.opts.maxEntryBytes ?? 256 * 1024;
    const events: DomainEvent[] = [];
    for (const id of ids) {
      if (store.has(id) || this.unreadable.has(id) || this.pending.has(id)) continue;
      const sealed = room.get(id);
      if (!sealed) continue;
      try {
        if (typeof sealed.data !== 'string' || sealed.data.length > max) throw new Error('size');
        const event = await open<DomainEvent>(sealed, key);
        if (event?.id !== id || envelopeErrors(event).length) throw new Error('not an event');
        events.push(event);
        this.pending.add(id);
      } catch {
        this.unreadable.add(id);
      }
    }
    if (events.length === 0) return;
    try {
      const added = await store.append(events);
      this.received += added.length;
    } finally {
      events.forEach((e) => this.pending.delete(e.id));
    }
  }
}
