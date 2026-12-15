import type { EventStore } from '@/core';
import { IndexedDbEventStore, KeyVault, Settings } from '@/adapters/browser';
import { HttpRangeConnector, MockRangeConnector } from '@/adapters/range';
import { SyncManager, webrtcConnections } from '@/adapters/sync';
import { XapiHub } from '@/adapters/xapi';
import { GLOBAL_TENANT } from '@/modules/identity';
import type { DeviceServices } from '@/ui/session/SessionProvider';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

/** The practice range takes a moment to start, like a real one. */
const rangeServices = (): DeviceServices['ranges'] => ({
  builtin: [new MockRangeConnector({ delay: 800 })],
  connect: (config) => new HttpRangeConnector(config),
});

/** Public signaling server: it only introduces peers by an opaque room name. */
export const DEFAULT_SIGNALING = ['wss://y-webrtc-eu.fly.dev'];
/** Public STUN server, to find a route through home routers. No data goes through it. */
export const DEFAULT_ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

const list = (value: string | undefined) =>
  value
    ?.split(',')
    .map((v) => v.trim())
    .filter(Boolean);

/** Device setting first, then the build's setting, then the public defaults. */
export function signalingServers(settings: DeviceServices['settings']): string[] {
  const own = settings.get<string[]>('sync.signaling');
  if (own?.length) return own;
  return list(import.meta.env.VITE_SIGNALING as string | undefined) ?? DEFAULT_SIGNALING;
}

function syncServices(store: EventStore, settings: DeviceServices['settings']) {
  const stun = list(import.meta.env.VITE_STUN as string | undefined);
  return new SyncManager({
    store,
    settings,
    connect: webrtcConnections({
      signaling: signalingServers(settings),
      iceServers: stun ? stun.map((urls) => ({ urls })) : DEFAULT_ICE,
    }),
    // Profiles and device keys live outside organisations and travel with their owner.
    isShared: (e) => e.context.tenant === GLOBAL_TENANT,
  });
}

/** Opens the device's storage (falls back to memory when IndexedDB is unavailable). */
export async function bootstrap() {
  let store: EventStore | undefined;
  let device: DeviceServices;
  let sync: SyncManager | undefined;
  try {
    const [events, keys, settings] = await Promise.all([
      IndexedDbEventStore.open(),
      KeyVault.open(),
      Settings.open(),
    ]);
    store = events;
    sync = syncServices(events, settings);
    device = { keys, settings, ranges: rangeServices(), sync, xapi: new XapiHub({ settings }) };
  } catch (error) {
    console.warn('IndexedDB unavailable, data will not persist', error);
    device = { ...memoryDevice(), ranges: rangeServices() };
  }
  const runtime = createRuntime({
    ...(store ? { store } : {}),
    signerFor: (id) => device.keys.get(id),
  });
  await runtime.start();
  // Sync after the log is loaded: what arrives is checked like any other event.
  void sync?.start();
  return { runtime, device };
}
