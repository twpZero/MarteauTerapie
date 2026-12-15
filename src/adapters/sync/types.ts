import type { SyncRoom } from '@/core';

/** What a device tells the others in a room: who is here, and pairing requests. */
export interface PresenceState {
  device: string;
  user?: string;
  pairing?: PairingRequest;
}

/** A new device asking to act for a profile (see the pairing flow in docs). */
export interface PairingRequest {
  user: string;
  nonce: string;
  publicKey: string;
}

export type Link = 'offline' | 'waiting' | 'live';

/** A room plus the live side of its transport. */
export interface Connection {
  room: SyncRoom;
  setPresence(state: PresenceState | null): void;
  /** Other devices present. */
  others(): PresenceState[];
  link(): Link;
  /** Presence or link changed. */
  observe(listener: () => void): () => void;
  destroy(): void;
}

/** Opens the connection of a room from its (opaque) name and password. */
export type ConnectionFactory = (name: string, password: string) => Connection;
