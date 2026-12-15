import { compareEvents, type DomainEvent, type EventStore, type StoreListener } from '@/core';
import { openDatabase, requestToPromise, transactionDone } from './idb';

/**
 * Durable local event log. Keeps an in-memory index for fast reads and tells other
 * tabs of the same browser about new events, so they update in real time.
 */
export class IndexedDbEventStore implements EventStore {
  private readonly byId = new Map<string, DomainEvent>();
  private readonly listeners = new Set<StoreListener>();
  private channel: BroadcastChannel | undefined;

  private constructor(private readonly db: IDBDatabase) {}

  static async open(name = 'marteauterapie', channelName: string | null = `${name}-events`) {
    const store = new IndexedDbEventStore(await openDatabase(name));
    const all = await requestToPromise(
      store.db.transaction('events').objectStore('events').getAll() as IDBRequest<DomainEvent[]>,
    );
    all.forEach((e) => store.byId.set(e.id, e));
    if (channelName && typeof BroadcastChannel !== 'undefined') {
      store.channel = new BroadcastChannel(channelName);
      store.channel.onmessage = (msg: MessageEvent<DomainEvent[]>) => store.receive(msg.data);
    }
    return store;
  }

  async append(events: DomainEvent[]): Promise<DomainEvent[]> {
    const added = this.remember(events);
    if (added.length === 0) return added;
    const tx = this.db.transaction('events', 'readwrite');
    added.forEach((e) => tx.objectStore('events').put(e));
    await transactionDone(tx);
    this.channel?.postMessage(added);
    this.notify(added);
    return added;
  }

  async all(): Promise<DomainEvent[]> {
    return [...this.byId.values()].sort(compareEvents);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.channel?.close();
    this.db.close();
  }

  /** Events written by another tab: already persisted there, just index and notify. */
  private receive(events: DomainEvent[]): void {
    this.notify(this.remember(events));
  }

  private remember(events: DomainEvent[]): DomainEvent[] {
    return events.filter((e) => {
      if (this.byId.has(e.id)) return false;
      this.byId.set(e.id, e);
      return true;
    });
  }

  private notify(added: DomainEvent[]): void {
    if (added.length) this.listeners.forEach((l) => l(added));
  }
}
