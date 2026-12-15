import * as Y from 'yjs';
import {
  generateSigningIdentity,
  InMemoryEventStore,
  Runtime,
  signEvent,
  type DomainEvent,
  type SigningIdentity,
} from '@/core';
import { GLOBAL_TENANT, identityModule, registerUser } from '@/modules/identity';
import { memberOf, tenancyDrafts as d, tenancyModule, tenancyOf } from '@/modules/tenancy';
import {
  memoryConnections,
  SyncManager,
  YjsRoom,
  type Connection,
  type ConnectionFactory,
} from '.';

/** Like the IndexedDB settings: a value is readable once it has been written. */
function settings() {
  const map = new Map<string, unknown>();
  return {
    get: <T>(k: string) => map.get(k) as T | undefined,
    set: async (k: string, v: unknown) => {
      await new Promise((r) => setTimeout(r, 0));
      map.set(k, v);
    },
  };
}

/** A device: its own store, runtime, keys and sync manager. */
async function device(connect: ConnectionFactory, node: string) {
  const keys = new Map<string, SigningIdentity>();
  const store = new InMemoryEventStore();
  const runtime = new Runtime({
    store,
    node,
    signerFor: (a) => keys.get(a),
    requireSignatures: true,
  })
    .use(identityModule)
    .use(tenancyModule);
  await runtime.start();
  const sync = new SyncManager({
    store,
    connect,
    settings: settings(),
    isShared: (e) => e.context.tenant === GLOBAL_TENANT,
  });
  const user = async (id: string) => {
    const key = await generateSigningIdentity();
    keys.set(id, key);
    await runtime.dispatch(registerUser(id, id, key.publicKey));
    return key;
  };
  return { keys, store, runtime, sync, user };
}
type Device = Awaited<ReturnType<typeof device>>;

/** Wait until the devices stop exchanging. */
async function settle(...devices: Device[]) {
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 0));
    await Promise.all(devices.map((x) => x.sync.idle()));
  }
}

/** Yjs documents wired to each other directly, standing in for WebRTC. */
function yjsConnections(): ConnectionFactory {
  const docs = new Map<string, Y.Doc[]>();
  return (name) => {
    const doc = new Y.Doc();
    const peers = docs.get(name) ?? [];
    peers.forEach((p) => {
      Y.applyUpdate(doc, Y.encodeStateAsUpdate(p));
      Y.applyUpdate(p, Y.encodeStateAsUpdate(doc));
    });
    doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin === 'remote') return;
      docs
        .get(name)!
        .filter((p) => p !== doc)
        .forEach((p) => Y.applyUpdate(p, update, 'remote'));
    });
    docs.set(name, [...peers, doc]);
    const connection: Connection = {
      room: new YjsRoom(doc),
      setPresence: () => undefined,
      others: () => [],
      link: () => 'live',
      observe: () => () => undefined,
      destroy: () => doc.destroy(),
    };
    return connection;
  };
}

describe.each([
  ['memory', memoryConnections],
  ['yjs', yjsConnections],
])('sync between devices (%s)', (_name, factory) => {
  it('lets someone join an organisation from another device, live', async () => {
    const connect = factory();
    const a = await device(connect, 'a');
    const b = await device(connect, 'b');
    await a.user('olga');
    await a.runtime.dispatch(d.create('olga', 'acme', 'ACME'));
    await a.runtime.dispatch(
      d.invite('olga', 'acme', { code: 'code-1234', roles: ['student'], affiliation: 'internal' }),
    );
    const key = await a.sync.enable('acme');

    // Sam opens the invite link on his own device
    await b.user('sam');
    await b.sync.enable('acme', key);
    b.sync.introduce('acme', 'sam');
    await settle(a, b);
    expect(tenancyOf(b.runtime.state).tenants.acme?.name).toBe('ACME');
    await b.runtime.dispatch(d.join('sam', 'acme', 'code-1234'));
    await settle(a, b);
    expect(memberOf(a.runtime.state, 'acme', 'sam')?.roles).toEqual(['student']);

    // Both logs hold the same authored events
    const ids = async (x: Device) => (await x.store.all()).map((e) => e.id);
    expect(await ids(a)).toEqual(await ids(b));
    a.sync.stop();
    b.sync.stop();
  });

  it('cannot be used to forge history', async () => {
    const connect = factory();
    const a = await device(connect, 'a');
    const b = await device(connect, 'b');
    await a.user('olga');
    await a.runtime.dispatch(d.create('olga', 'acme', 'ACME'));
    const key = await a.sync.enable('acme');
    const sam = await b.user('sam');
    await b.sync.enable('acme', key);
    b.sync.introduce('acme', 'sam');
    await settle(a, b);

    // Sam writes an event as Olga, signed with his own key, straight into his store
    const forged: DomainEvent = await signEvent(
      {
        id: '01ZZZZZZZZZZZZZZZZZZZZZZZZ',
        type: 'tenancy.tenant.renamed',
        verb: 'x',
        actor: 'olga',
        object: { kind: 'tenant', id: 'acme' },
        context: { tenant: 'acme', scope: { kind: 'tenant' }, source: 'user' },
        payload: { name: 'Owned' },
        time: new Date().toISOString(),
        hlc: '999999999999999-000000-b',
      },
      sam,
    );
    await b.store.append([forged]);
    await settle(a, b);
    expect(a.store.has(forged.id)).toBe(true);
    expect(tenancyOf(a.runtime.state).tenants.acme?.name).toBe('ACME');
    const entry = a.runtime.log().find((x) => x.event.id === forged.id);
    expect(entry?.status).not.toBe('applied');
    a.sync.stop();
    b.sync.stop();
  });
});

describe('sync manager', () => {
  it('keeps one key per organisation and shows who is present', async () => {
    const connect = memoryConnections();
    const a = await device(connect, 'a');
    const b = await device(connect, 'b');
    expect(a.sync.status('acme')).toEqual({ link: 'off', others: [] });
    const key = await a.sync.enable('acme');
    expect(await a.sync.enable('acme')).toBe(key);
    expect(a.sync.keyFor('acme')).toBe(key);
    expect(a.sync.status('acme').link).toBe('waiting');

    let changes = 0;
    a.sync.subscribe(() => changes++);
    a.sync.setPresence({ user: 'olga' });
    await b.sync.enable('acme', key);
    b.sync.setPresence({ user: 'sam', pairing: { user: 'sam', nonce: 'n', publicKey: 'p' } });
    await settle(a, b);
    const status = a.sync.status('acme');
    expect(status.link).toBe('live');
    expect(status.others).toEqual([
      { device: b.sync.device, user: 'sam', pairing: { user: 'sam', nonce: 'n', publicKey: 'p' } },
    ]);
    // Snapshots are stable while nothing changes
    expect(a.sync.status('acme')).toBe(status);
    expect(changes).toBeGreaterThan(0);

    // A device that reconnects later picks its rooms up again
    b.sync.stop();
    expect(a.sync.status('acme').others).toEqual([]);
    await b.sync.start();
    expect(b.sync.status('acme').link).toBe('live');
    a.sync.stop();
    b.sync.stop();
  });

  it('keeps every key when organisations are enabled together', async () => {
    const a = await device(memoryConnections(), 'a');
    const keys = await Promise.all([a.sync.enable('acme'), a.sync.enable('globex')]);
    expect([a.sync.keyFor('acme'), a.sync.keyFor('globex')]).toEqual(keys);
    a.sync.stop();
  });
});
