import type { SigningIdentity } from '@/core';
import { HttpRangeConnector, MockRangeConnector } from '@/adapters/range';
import { Keyring } from '@/adapters/keyring';
import { XapiHub } from '@/adapters/xapi';
import { noTranslator } from '@/modules/catalog';
import { noVideo } from '@/ui/classroom/video';
import type { DeviceServices } from '@/ui/session/SessionProvider';
import { localOnlySync } from '@/ui/sync/SyncProvider';

/** Device services kept in memory (tests, private browsing fallback). */
export function memoryDevice(): DeviceServices {
  const keys = new Map<string, SigningIdentity>();
  const settings = new Map<string, unknown>();
  const deviceSettings: DeviceServices['settings'] = {
    get: <T>(k: string) => settings.get(k) as T | undefined,
    set: async (k, v) => void (v === undefined ? settings.delete(k) : settings.set(k, v)),
  };
  return {
    keys: {
      get: (id) => keys.get(id),
      users: () => [...keys.keys()],
      save: async (id, identity) => void keys.set(id, identity),
    },
    settings: deviceSettings,
    ranges: {
      builtin: [new MockRangeConnector({ delay: 0 })],
      connect: (config) => new HttpRangeConnector(config),
    },
    sync: localOnlySync(),
    xapi: new XapiHub({ settings: deviceSettings }),
    keyring: new Keyring(deviceSettings),
    video: noVideo,
    translator: noTranslator,
  };
}
