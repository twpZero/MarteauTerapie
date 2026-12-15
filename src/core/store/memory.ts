import { compareEvents } from '../events/order';
import type { DomainEvent } from '../events/types';
import type { EventStore, StoreListener } from './types';

export class InMemoryEventStore implements EventStore {
  private readonly byId = new Map<string, DomainEvent>();
  private readonly listeners = new Set<StoreListener>();

  async append(events: DomainEvent[]): Promise<DomainEvent[]> {
    const added = events.filter((e) => {
      if (this.byId.has(e.id)) return false;
      this.byId.set(e.id, e);
      return true;
    });
    if (added.length > 0) this.listeners.forEach((l) => l(added));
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
}
