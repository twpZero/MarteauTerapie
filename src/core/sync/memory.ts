import type { Sealed } from '../crypto/encryption';
import type { SyncRoom } from './types';

/**
 * In-memory network of rooms, for tests: rooms that are online exchange entries
 * asynchronously, like peers would; going back online merges what was missed.
 */
export class MemoryNetwork {
  private readonly rooms = new Set<MemoryRoom>();

  room(): MemoryRoom {
    const room = new MemoryRoom(this);
    this.rooms.add(room);
    // A new peer gets what the others already have.
    this.catchUp(room);
    return room;
  }

  /** @internal */
  broadcast(from: MemoryRoom, entries: Record<string, Sealed>): void {
    for (const r of this.rooms) if (r !== from && r.online && from.online) r.receive(entries);
  }

  /** @internal */
  catchUp(room: MemoryRoom): void {
    for (const r of this.rooms) {
      if (r === room || !r.online) continue;
      room.receive(r.snapshot());
      r.receive(room.snapshot());
    }
  }
}

export class MemoryRoom implements SyncRoom {
  online = true;
  private readonly entries = new Map<string, Sealed>();
  private readonly listeners = new Set<(ids: string[]) => void>();

  constructor(private readonly network: MemoryNetwork) {}

  ids(): string[] {
    return [...this.entries.keys()];
  }
  has(id: string): boolean {
    return this.entries.has(id);
  }
  get(id: string): Sealed | undefined {
    return this.entries.get(id);
  }
  put(entries: Record<string, Sealed>): void {
    const added = this.add(entries);
    if (Object.keys(added).length) {
      this.notify(Object.keys(added));
      queueMicrotask(() => this.network.broadcast(this, added));
    }
  }
  observe(listener: (ids: string[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setOnline(online: boolean): void {
    this.online = online;
    if (online) this.network.catchUp(this);
  }

  /** @internal */
  snapshot(): Record<string, Sealed> {
    return Object.fromEntries(this.entries);
  }

  /** @internal */
  receive(entries: Record<string, Sealed>): void {
    const added = this.add(entries);
    if (Object.keys(added).length) queueMicrotask(() => this.notify(Object.keys(added)));
  }

  private add(entries: Record<string, Sealed>): Record<string, Sealed> {
    const added: Record<string, Sealed> = {};
    for (const [id, sealed] of Object.entries(entries)) {
      if (this.entries.has(id)) continue;
      this.entries.set(id, sealed);
      added[id] = sealed;
    }
    return added;
  }

  private notify(ids: string[]): void {
    this.listeners.forEach((l) => l(ids));
  }
}
