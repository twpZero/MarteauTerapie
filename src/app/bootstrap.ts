import type { EventStore } from '@/core';
import { IndexedDbEventStore, KeyVault, Settings } from '@/adapters/browser';
import type { DeviceServices } from '@/ui/session/SessionProvider';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

/** Opens the device's storage (falls back to memory when IndexedDB is unavailable). */
export async function bootstrap() {
  let store: EventStore | undefined;
  let device: DeviceServices;
  try {
    const [events, keys, settings] = await Promise.all([
      IndexedDbEventStore.open(),
      KeyVault.open(),
      Settings.open(),
    ]);
    store = events;
    device = { keys, settings };
  } catch (error) {
    console.warn('IndexedDB unavailable, data will not persist', error);
    device = memoryDevice();
  }
  const runtime = createRuntime({
    ...(store ? { store } : {}),
    signerFor: (id) => device.keys.get(id),
  });
  await runtime.start();
  return { runtime, device };
}
