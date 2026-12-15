import type { EventStore } from '@/core';
import { IndexedDbEventStore, KeyVault, Settings } from '@/adapters/browser';
import { HttpRangeConnector, MockRangeConnector } from '@/adapters/range';
import type { DeviceServices } from '@/ui/session/SessionProvider';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

/** The practice range takes a moment to start, like a real one. */
const rangeServices = (): DeviceServices['ranges'] => ({
  builtin: [new MockRangeConnector({ delay: 800 })],
  connect: (config) => new HttpRangeConnector(config),
});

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
    device = { keys, settings, ranges: rangeServices() };
  } catch (error) {
    console.warn('IndexedDB unavailable, data will not persist', error);
    device = { ...memoryDevice(), ranges: rangeServices() };
  }
  const runtime = createRuntime({
    ...(store ? { store } : {}),
    signerFor: (id) => device.keys.get(id),
  });
  await runtime.start();
  return { runtime, device };
}
