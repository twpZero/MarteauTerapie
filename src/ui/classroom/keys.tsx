import { useEffect } from 'react';
import type { EventDraft, PayloadVault, StateView } from '@/core';
import { useRuntime } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';

/** This device's keys for private records (the app wires the real keyring). */
export interface KeyringService {
  attach(host: {
    readonly state: StateView;
    dispatch(draft: EventDraft): Promise<unknown>;
    useVault(vault: PayloadVault): unknown;
    reopen(): Promise<void>;
  }): boolean;
  keep(tenant: string, userId: string): Promise<void>;
  canRead(
    tenant: string,
    keyRef: 'staff' | `member:${string}` | `coaching:${string}`,
  ): Promise<boolean>;
}

/** Problems the keyring reports, as message keys. */
export function keyProblem(
  error: string | null,
): 'keys.notStaff' | 'keys.notYet' | 'keys.notReader' | undefined {
  if (error === 'Only staff can open records') return 'keys.notStaff';
  if (error === 'Only the trainer, their coaches and managers can open these records') {
    return 'keys.notReader';
  }
  if (error === 'This device has not received the key yet') return 'keys.notYet';
  return undefined;
}

/**
 * Keeps this device's keys in order while the app is open: publishes the profile's box,
 * and on staff devices hands keys to devices that lack them.
 */
export function KeyKeeper() {
  const runtime = useRuntime();
  const { device, user, tenant } = useSession();
  const userId = user?.id;
  const tenantId = tenant?.id;

  useEffect(() => {
    if (device.keyring.attach(runtime)) void runtime.reopen();
  }, [device, runtime]);

  useEffect(() => {
    if (!userId || !tenantId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const keep = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!stopped) device.keyring.keep(tenantId, userId).catch(console.warn);
      }, 200);
    };
    keep();
    const unsubscribe = runtime.subscribe((entries) => {
      // Only membership and key changes call for work.
      if (entries.some((e) => /^(keyring|tenancy|groups|trainers\.trainer)\./.test(e.event.type))) {
        keep();
      }
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [device, runtime, userId, tenantId]);
  return null;
}
