import { LrsClient, type LrsConfig } from './LrsClient';
import { XapiForwarder, type ForwarderStatus, type LogSource } from './XapiForwarder';

export interface KeyValueStore {
  get<T>(key: string): T | undefined;
  set(key: string, value: unknown): Promise<void>;
}

const CONFIG = 'xapi.lrs';
const sentKey = (tenant: string) => `xapi.sent.${tenant}`;

/**
 * LRS forwarding on this device: one forwarder per organisation with a saved LRS. The LRS
 * credentials stay in this device's settings; they are never written to the event log.
 */
export class XapiHub {
  private source: LogSource | undefined;
  private readonly forwarders = new Map<string, XapiForwarder>();
  private readonly listeners = new Set<() => void>();
  private configs: Record<string, LrsConfig>;

  constructor(
    private readonly opts: {
      settings: KeyValueStore;
      fetch?: typeof fetch;
      language?: () => string;
      retryMs?: number;
    },
  ) {
    this.configs = opts.settings.get<Record<string, LrsConfig>>(CONFIG) ?? {};
  }

  /** Start forwarding for every saved LRS, reading the given runtime. */
  start(source: LogSource): void {
    this.source = source;
    Object.keys(this.configs).forEach((t) => this.open(t));
  }

  stop(): void {
    this.forwarders.forEach((f) => f.stop());
    this.forwarders.clear();
    this.source = undefined;
  }

  config(tenant: string): LrsConfig | undefined {
    return this.configs[tenant];
  }

  /** Save (or with undefined, remove) an organisation's LRS on this device. */
  async configure(tenant: string, config: LrsConfig | undefined): Promise<void> {
    this.forwarders.get(tenant)?.stop();
    this.forwarders.delete(tenant);
    const { [tenant]: old, ...rest } = this.configs;
    this.configs = config ? { ...rest, [tenant]: config } : rest;
    await this.opts.settings.set(CONFIG, this.configs);
    // A different LRS has received nothing yet.
    if (!config || config.endpoint !== old?.endpoint)
      await this.opts.settings.set(sentKey(tenant), undefined);
    if (config) this.open(tenant);
    this.notify();
  }

  /** Checks an LRS before saving it. Returns the xAPI versions it supports. */
  check(config: LrsConfig): Promise<string[]> {
    return new LrsClient(config, this.opts.fetch).check();
  }

  status(tenant: string): ForwarderStatus | undefined {
    return this.forwarders.get(tenant)?.status();
  }

  async flush(tenant: string): Promise<void> {
    await this.forwarders.get(tenant)?.flush();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify = () => this.listeners.forEach((l) => l());

  private open(tenant: string): void {
    const config = this.configs[tenant];
    if (!this.source || !config || this.forwarders.has(tenant)) return;
    const settings = this.opts.settings;
    const forwarder = new XapiForwarder({
      source: this.source,
      tenant,
      client: new LrsClient(config, this.opts.fetch),
      options: {
        homePage: config.homePage,
        ...(this.opts.language ? { language: this.opts.language() } : {}),
      },
      sent: {
        load: () => settings.get<string[]>(sentKey(tenant)) ?? [],
        save: (ids) => settings.set(sentKey(tenant), ids),
      },
      ...(this.opts.retryMs ? { retryMs: this.opts.retryMs } : {}),
      onChange: this.notify,
    });
    this.forwarders.set(tenant, forwarder);
    forwarder.start();
  }
}
