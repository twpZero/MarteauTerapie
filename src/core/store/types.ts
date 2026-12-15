import type { DomainEvent } from '../events/types';

export type StoreListener = (added: DomainEvent[]) => void;

/**
 * Append-only, deduplicated set of authored events.
 * Implementations: in-memory (tests), IndexedDB, Yjs-synced, server API.
 */
export interface EventStore {
  /** Adds events not already present. Returns the ones actually added. */
  append(events: DomainEvent[]): Promise<DomainEvent[]>;
  /** All events in total order. */
  all(): Promise<DomainEvent[]>;
  has(id: string): boolean;
  subscribe(listener: StoreListener): () => void;
}
