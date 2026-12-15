import { MemoryNetwork, type MemoryRoom } from '@/core';
import type { Connection, ConnectionFactory, PresenceState } from './types';

/**
 * Rooms and presence in memory, for tests and for devices without WebRTC. Calls to the
 * same factory share a network, like devices that can reach each other.
 */
export function memoryConnections(): ConnectionFactory {
  const networks = new Map<string, MemoryNetwork>();
  const members = new Map<string, Set<MemoryRoom>>();
  const presence = new Map<string, Map<Connection, PresenceState>>();
  const listeners = new Map<string, Set<() => void>>();
  const notify = (name: string) => listeners.get(name)?.forEach((l) => l());
  const of = <T>(map: Map<string, T>, name: string, make: () => T): T => {
    if (!map.has(name)) map.set(name, make());
    return map.get(name)!;
  };

  return (name) => {
    const room = of(networks, name, () => new MemoryNetwork()).room();
    const peers = of(members, name, () => new Set<MemoryRoom>());
    const states = of(presence, name, () => new Map<Connection, PresenceState>());
    const mine = of(listeners, name, () => new Set<() => void>());
    peers.add(room);
    notify(name);

    const connection: Connection = {
      room,
      setPresence: (state) => {
        if (state) states.set(connection, state);
        else states.delete(connection);
        notify(name);
      },
      others: () => [...states.entries()].filter(([c]) => c !== connection).map(([, s]) => s),
      link: () => (peers.size > 1 ? 'live' : 'waiting'),
      observe: (listener) => {
        mine.add(listener);
        return () => mine.delete(listener);
      },
      destroy: () => {
        states.delete(connection);
        peers.delete(room);
        room.setOnline(false);
        notify(name);
      },
    };
    return connection;
  };
}
