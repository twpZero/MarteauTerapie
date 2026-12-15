import {
  exportSymmetricKey,
  generateSymmetricKey,
  importSymmetricKey,
  Replicator,
  sha256,
  type DomainEvent,
  type EventStore,
} from '@/core';
import type { Connection, ConnectionFactory, Link, PairingRequest, PresenceState } from './types';

export interface KeyValueStore {
  get<T>(key: string): T | undefined;
  set(key: string, value: unknown): Promise<void>;
}

export interface SyncManagerOptions {
  store: EventStore;
  connect: ConnectionFactory;
  settings: KeyValueStore;
  /** Events outside organisations that travel with people (public keys, names). */
  isShared: (event: DomainEvent) => boolean;
}

export interface TenantSync {
  /** off: this device has no key for the organisation. */
  link: Link | 'off';
  /** Other devices present in the organisation's room. */
  others: PresenceState[];
}

interface Open {
  connection: Connection;
  replicator: Replicator;
}

const KEYS = 'sync.orgKeys';
const DEVICE = 'sync.device';
const OFF: TenantSync = { link: 'off', others: [] };

/**
 * One sync room per organisation this device holds a key for. The room's name and its
 * password are derived from the key, so signaling servers and strangers learn nothing.
 */
export class SyncManager {
  private readonly open = new Map<string, Open>();
  private readonly opening = new Map<string, Promise<void>>();
  private readonly introduced = new Map<string, Set<string>>();
  private readonly listeners = new Set<() => void>();
  private readonly snapshots = new Map<string, TenantSync>();
  private presence: Omit<PresenceState, 'device'> = {};
  /** Kept here as well: settings only show a value once it is written to disk. */
  private orgKeys: Record<string, string>;
  readonly device: string;

  constructor(private readonly opts: SyncManagerOptions) {
    this.orgKeys = opts.settings.get<Record<string, string>>(KEYS) ?? {};
    this.device = opts.settings.get<string>(DEVICE) ?? crypto.randomUUID();
    if (!opts.settings.get<string>(DEVICE)) void opts.settings.set(DEVICE, this.device);
  }

  /** Reconnect every organisation this device holds a key for. */
  async start(): Promise<void> {
    await Promise.all(Object.keys(this.keys()).map((t) => this.connect(t)));
  }

  stop(): void {
    this.open.forEach(({ connection, replicator }) => {
      replicator.stop();
      connection.destroy();
    });
    this.open.clear();
  }

  keyFor(tenant: string): string | undefined {
    return this.keys()[tenant];
  }

  /** Start syncing an organisation, with its key (joining) or a new one (creating). */
  async enable(tenant: string, key?: string): Promise<string> {
    const current = this.keyFor(tenant);
    const raw = key ?? current ?? (await exportSymmetricKey(await generateSymmetricKey(tenant)));
    if (current !== raw) {
      if (current) this.close(tenant);
      this.orgKeys = { ...this.orgKeys, [tenant]: raw };
      await this.opts.settings.set(KEYS, this.orgKeys);
    }
    await this.connect(tenant);
    return raw;
  }

  /** Share someone's public key and name with an organisation before they join it. */
  introduce(tenant: string, user: string): void {
    const set = this.introduced.get(tenant) ?? new Set<string>();
    set.add(user);
    this.introduced.set(tenant, set);
    void this.open.get(tenant)?.replicator.introduce(user);
  }

  /** Who is active on this device, and any pairing request, for every room. */
  setPresence(presence: { user?: string | undefined; pairing?: PairingRequest | undefined }): void {
    this.presence = {
      ...(presence.user ? { user: presence.user } : {}),
      ...(presence.pairing ? { pairing: presence.pairing } : {}),
    };
    this.open.forEach(({ connection }) => connection.setPresence(this.state()));
  }

  /** Stable snapshot, for React's useSyncExternalStore. */
  status(tenant: string): TenantSync {
    const open = this.open.get(tenant);
    if (!open) return OFF;
    const next: TenantSync = { link: open.connection.link(), others: open.connection.others() };
    const last = this.snapshots.get(tenant);
    if (last && JSON.stringify(last) === JSON.stringify(next)) return last;
    this.snapshots.set(tenant, next);
    return next;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Resolves once queued replication is done (tests). */
  async idle(): Promise<void> {
    await Promise.all([...this.opening.values()]);
    await Promise.all([...this.open.values()].map((o) => o.replicator.idle()));
  }

  private keys(): Record<string, string> {
    return this.orgKeys;
  }

  private state(): PresenceState {
    return { device: this.device, ...this.presence };
  }

  private notify = () => this.listeners.forEach((l) => l());

  private connect(tenant: string): Promise<void> {
    if (this.open.has(tenant)) return Promise.resolve();
    const pending = this.opening.get(tenant);
    if (pending) return pending;
    const task = this.doConnect(tenant).finally(() => this.opening.delete(tenant));
    this.opening.set(tenant, task);
    return task;
  }

  private async doConnect(tenant: string): Promise<void> {
    const raw = this.keyFor(tenant);
    if (!raw) return;
    const key = await importSymmetricKey(tenant, raw);
    const name = `marteauterapie-${(await sha256(`${tenant}:${raw}`)).slice(0, 32)}`;
    const connection = this.opts.connect(name, raw);
    const replicator = new Replicator({
      store: this.opts.store,
      room: connection.room,
      key,
      scope: {
        tenant,
        isShared: (e) => this.opts.isShared(e as DomainEvent),
        localActors: () => [...(this.introduced.get(tenant) ?? [])],
      },
    });
    this.open.set(tenant, { connection, replicator });
    connection.observe(this.notify);
    connection.setPresence(this.state());
    await replicator.start();
    this.notify();
  }

  private close(tenant: string): void {
    const open = this.open.get(tenant);
    if (!open) return;
    open.replicator.stop();
    open.connection.destroy();
    this.open.delete(tenant);
    this.snapshots.delete(tenant);
  }
}
