import type { EventStore } from '@/core';
import { browserTranslator, IndexedDbEventStore, KeyVault, Settings } from '@/adapters/browser';
import { HttpRangeConnector, MockRangeConnector } from '@/adapters/range';
import { SyncManager, webrtcConnections } from '@/adapters/sync';
import { Keyring } from '@/adapters/keyring';
import { meshVideo } from '@/adapters/video';
import { XapiHub } from '@/adapters/xapi';
import { ROOM_LIMIT } from '@/modules/classroom';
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

const iceServers = (): RTCIceServer[] => {
  const stun = list(import.meta.env.VITE_STUN as string | undefined);
  return stun ? stun.map((urls) => ({ urls })) : DEFAULT_ICE;
};

function syncServices(store: EventStore, settings: DeviceServices['settings']) {
  return new SyncManager({
    store,
    settings,
    connect: webrtcConnections({
      signaling: signalingServers(settings),
      iceServers: iceServers(),
    }),
    // Profiles and device keys live outside organisations and travel with their owner.
    isShared: (e) => e.context.tenant === GLOBAL_TENANT,
  });
}

/** Some browsers never answer when storage is blocked: start in memory instead of waiting. */
const STORAGE_TIMEOUT = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Storage did not open in ${ms} ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/** Opens the device's storage (falls back to memory when IndexedDB is unavailable). */
export async function bootstrap() {
  let store: EventStore | undefined;
  let device: DeviceServices;
  let sync: SyncManager | undefined;
  try {
    const [events, keys, settings] = await withTimeout(
      Promise.all([IndexedDbEventStore.open(), KeyVault.open(), Settings.open()]),
      STORAGE_TIMEOUT,
    );
    store = events;
    sync = syncServices(events, settings);
    device = {
      keys,
      settings,
      ranges: rangeServices(),
      sync,
      xapi: new XapiHub({ settings }),
      keyring: new Keyring(settings),
      video: meshVideo({
        signaling: signalingServers(settings),
        iceServers: iceServers(),
        limit: ROOM_LIMIT,
      }),
      translator: browserTranslator,
    };
  } catch (error) {
    console.warn('IndexedDB unavailable, data will not persist', error);
    device = { ...memoryDevice(), ranges: rangeServices(), translator: browserTranslator };
  }
  const runtime = createRuntime({
    ...(store ? { store } : {}),
    signerFor: (id) => device.keys.get(id),
  });
  // Private records open on this device as soon as the log is loaded.
  device.keyring.attach(runtime);
  await runtime.start();
  // Sync after the log is loaded: what arrives is checked like any other event.
  void sync?.start();
  return { runtime, device };
}
