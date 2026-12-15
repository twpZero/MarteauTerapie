import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useSession } from '../session/SessionProvider';

export type Link = 'off' | 'offline' | 'waiting' | 'live';

export interface PairingRequest {
  user: string;
  nonce: string;
  publicKey: string;
}

export interface Presence {
  device: string;
  user?: string;
  pairing?: PairingRequest;
}

export interface TenantSync {
  link: Link;
  others: Presence[];
}

/** Live sync between devices; the app wires WebRTC, tests wire memory. */
export interface SyncService {
  readonly device: string;
  keyFor(tenant: string): string | undefined;
  /** Start syncing an organisation, with its key or a new one. Returns the key. */
  enable(tenant: string, key?: string): Promise<string>;
  /** Share someone's public key and name with an organisation before they join it. */
  introduce(tenant: string, user: string): void;
  setPresence(presence: { user?: string | undefined; pairing?: PairingRequest | undefined }): void;
  status(tenant: string): TenantSync;
  subscribe(listener: () => void): () => void;
}

interface Ctx {
  service: SyncService;
  setPairing(request: PairingRequest | undefined): void;
}

const SyncCtx = createContext<Ctx | null>(null);

export function SyncProvider({ service, children }: { service: SyncService; children: ReactNode }) {
  const { user } = useSession();
  const [pairing, setPairing] = useState<PairingRequest | undefined>();
  const userId = user?.id;
  // Others see who is active on this device, and any pairing request.
  useEffect(() => service.setPresence({ user: userId, pairing }), [service, userId, pairing]);
  const value = useMemo(() => ({ service, setPairing }), [service]);
  return <SyncCtx.Provider value={value}>{children}</SyncCtx.Provider>;
}

function useCtx(): Ctx {
  const ctx = useContext(SyncCtx);
  if (!ctx) throw new Error('SyncProvider is missing');
  return ctx;
}

export const useSync = (): SyncService => useCtx().service;

/** Announce (or withdraw) this device's pairing request. */
export const useSetPairing = () => useCtx().setPairing;

export function useSyncStatus(tenant: string | undefined): TenantSync {
  const service = useSync();
  return useSyncExternalStore(
    (listener) => service.subscribe(listener),
    () => (tenant ? service.status(tenant) : OFF),
  );
}

const OFF: TenantSync = { link: 'off', others: [] };

/** A sync service that never connects: for tests and devices without WebRTC. */
export function localOnlySync(): SyncService {
  const keys = new Map<string, string>();
  const listeners = new Set<() => void>();
  const waiting: TenantSync = { link: 'waiting', others: [] };
  return {
    device: 'this-device',
    keyFor: (t) => keys.get(t),
    enable: async (t, key) => {
      const k = key ?? keys.get(t) ?? `key-${crypto.randomUUID()}`;
      keys.set(t, k);
      listeners.forEach((l) => l());
      return k;
    },
    introduce: () => undefined,
    setPresence: () => undefined,
    status: (t) => (keys.has(t) ? waiting : OFF),
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
