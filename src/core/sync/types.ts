import type { Sealed } from '../crypto/encryption';

/**
 * A shared, grow-only set of sealed events, replicated between devices by a transport
 * (a Yjs document over WebRTC, a relay, a file...). Entries are keyed by event id.
 */
export interface SyncRoom {
  ids(): string[];
  has(id: string): boolean;
  get(id: string): Sealed | undefined;
  /** Add entries; existing ids are left alone. */
  put(entries: Record<string, Sealed>): void;
  /** Called with the ids that appeared, wherever they were added. */
  observe(listener: (ids: string[]) => void): () => void;
}

/** Which events a room carries. */
export interface SyncScope {
  tenant: string;
  /**
   * Events outside the tenant that travel with the people in it, such as their public
   * keys and names: shared only for actors who appear in the room.
   */
  isShared(event: { context: { tenant: string } }): boolean;
  /** Actors present even before they have events here (this device's profiles). */
  localActors?(): string[];
}

export interface SyncStats {
  sent: number;
  received: number;
  /** Entries this device cannot read: another key, tampered, or not an event. */
  unreadable: number;
}
