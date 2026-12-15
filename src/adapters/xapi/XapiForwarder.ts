import type { LogEntry, StateView } from '@/core';
import { isLearning, statementFor, type Statement, type XapiOptions } from '@/modules/xapi';
import type { LrsClient } from './LrsClient';

/** What the forwarder reads: the runtime's log (stored and derived events) and state. */
export interface LogSource {
  readonly state: StateView;
  log(): readonly LogEntry[];
  subscribe(listener: (entries: LogEntry[]) => void): () => void;
}

export interface SentStore {
  load(): string[];
  save(ids: string[]): Promise<void>;
}

export interface ForwarderStatus {
  sent: number;
  pending: number;
  lastSentAt?: string;
  error?: string;
}

export interface ForwarderOptions {
  source: LogSource;
  tenant: string;
  client: Pick<LrsClient, 'send'>;
  options: XapiOptions;
  sent: SentStore;
  batch?: number;
  retryMs?: number;
  onChange?: () => void;
}

/**
 * Sends an organisation's learning statements to an LRS from this device. Remembers what
 * was sent by event id, so late events (from devices that were offline) still go out.
 */
export class XapiForwarder {
  private readonly sent: Set<string>;
  private running = false;
  private again = false;
  private stopped = true;
  private unsubscribe: (() => void) | undefined;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private current: Promise<void> = Promise.resolve();
  private state: ForwarderStatus;

  constructor(private readonly o: ForwarderOptions) {
    this.sent = new Set(o.sent.load());
    this.state = { sent: this.sent.size, pending: 0 };
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.unsubscribe = this.o.source.subscribe(() => this.kick());
    this.kick();
  }

  stop(): void {
    this.stopped = true;
    this.unsubscribe?.();
    clearTimeout(this.retry);
  }

  status(): ForwarderStatus {
    return this.state;
  }

  /** Resolves when the current pass is done (tests, and the "send now" button). */
  async flush(): Promise<void> {
    this.kick();
    await this.current;
  }

  private kick(): void {
    if (this.stopped) return;
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    this.current = this.pass().finally(() => {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.kick();
      }
    });
  }

  private due(): Statement[] {
    const { source, tenant, options } = this.o;
    return source
      .log()
      .filter(
        (e) =>
          e.status === 'applied' &&
          e.event.context.tenant === tenant &&
          isLearning(e.event.type) &&
          !this.sent.has(e.event.id),
      )
      .flatMap((e) => {
        try {
          const s = statementFor(e.event, source.state, options);
          return s ? [{ ...s, _event: e.event.id }] : [];
        } catch (error) {
          // One odd event must not hold back everything after it.
          console.warn('No xAPI statement for', e.event.id, error);
          return [];
        }
      }) as (Statement & { _event: string })[];
  }

  private set(next: Partial<ForwarderStatus>) {
    const { error: _old, ...rest } = this.state;
    this.state = { ...rest, ...next };
    this.o.onChange?.();
  }

  private async pass(): Promise<void> {
    const due = this.due() as (Statement & { _event: string })[];
    this.set({ pending: due.length, ...(this.state.error ? { error: this.state.error } : {}) });
    const size = this.o.batch ?? 50;
    for (let i = 0; i < due.length && !this.stopped; i += size) {
      const chunk = due.slice(i, i + size);
      try {
        await this.o.client.send(chunk.map(({ _event: _e, ...s }) => s));
      } catch (e) {
        this.set({ pending: due.length - i, error: e instanceof Error ? e.message : 'failed' });
        clearTimeout(this.retry);
        this.retry = setTimeout(() => this.kick(), this.o.retryMs ?? 60_000);
        return;
      }
      chunk.forEach((s) => this.sent.add(s._event));
      await this.o.sent.save([...this.sent]);
      this.set({
        sent: this.sent.size,
        pending: due.length - i - chunk.length,
        lastSentAt: new Date().toISOString(),
      });
    }
  }
}
