import { useEffect, useSyncExternalStore } from 'react';
import type { LogEntry, StateView } from '@/core';
import { useRuntime } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';

export interface LrsConfig {
  endpoint: string;
  username: string;
  password: string;
  version: '1.0.3' | '2.0.0';
  homePage: string;
}

/** Problem codes the LRS adapter reports, e.g. "refused (401)". */
export function lrsProblem(error: unknown): {
  problem: 'unreachable' | 'refused' | 'failed';
  status?: string;
} {
  const text = error instanceof Error ? error.message : String(error);
  const match = /^(unreachable|refused|failed)(?: \((\d+)\))?$/.exec(text);
  if (!match) return { problem: 'failed' };
  return {
    problem: match[1] as 'unreachable' | 'refused' | 'failed',
    ...(match[2] ? { status: match[2] } : {}),
  };
}

export interface ForwardingStatus {
  sent: number;
  pending: number;
  lastSentAt?: string;
  error?: string;
}

/** Sending learning statements to an LRS from this device (the app wires the real one). */
export interface XapiService {
  start(source: {
    readonly state: StateView;
    log(): readonly LogEntry[];
    subscribe(listener: (entries: LogEntry[]) => void): () => void;
  }): void;
  stop(): void;
  config(tenant: string): LrsConfig | undefined;
  configure(tenant: string, config: LrsConfig | undefined): Promise<void>;
  check(config: LrsConfig): Promise<string[]>;
  status(tenant: string): ForwardingStatus | undefined;
  flush(tenant: string): Promise<void>;
  subscribe(listener: () => void): () => void;
}

/** Keeps forwarding running while the app is open, whatever page is shown. */
export function XapiForwarding() {
  const runtime = useRuntime();
  const { device } = useSession();
  useEffect(() => {
    device.xapi.start(runtime);
    return () => device.xapi.stop();
  }, [device, runtime]);
  return null;
}

export function useForwarding(tenant: string) {
  const { device } = useSession();
  const status = useSyncExternalStore(
    (l) => device.xapi.subscribe(l),
    () => device.xapi.status(tenant),
  );
  const config = useSyncExternalStore(
    (l) => device.xapi.subscribe(l),
    () => device.xapi.config(tenant),
  );
  return { service: device.xapi, status, config };
}
