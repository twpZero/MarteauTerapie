import { generateSymmetricKey, seal, type SymmetricKey } from '../crypto/encryption';
import { encodeHlc } from '../events/hlc';
import type { DomainEvent } from '../events/types';
import { InMemoryEventStore } from '../store/memory';
import { MemoryNetwork, Replicator, type SyncScope } from '.';

let n = 0;
function event(tenant: string, actor: string, type = 'test.thing.done'): DomainEvent {
  n += 1;
  return {
    id: `e${String(n).padStart(4, '0')}`,
    type,
    verb: 'v',
    actor,
    object: { kind: 'thing', id: `t${n}` },
    context: { tenant, scope: { kind: 'tenant' }, source: 'user' },
    payload: {},
    time: new Date(Date.UTC(2026, 0, 1) + n * 1000).toISOString(),
    hlc: encodeHlc({ millis: Date.UTC(2026, 0, 1) + n * 1000, counter: 0, node: 'n' }),
  };
}

const scope = (tenant: string, local: string[] = []): SyncScope => ({
  tenant,
  isShared: (e) => e.context.tenant === 'global',
  localActors: () => local,
});

async function device(network: MemoryNetwork, key: SymmetricKey, s: SyncScope) {
  const store = new InMemoryEventStore();
  const room = network.room();
  const replicator = new Replicator({ store, room, key, scope: s });
  const ids = async () => (await store.all()).map((e) => e.id);
  return { store, room, replicator, ids };
}

/** Lets microtask "network" deliveries and replicator queues settle. */
async function settle(...ds: { replicator: Replicator }[]) {
  for (let i = 0; i < 5; i++) {
    await new Promise((r) => setTimeout(r, 0));
    await Promise.all(ds.map((d) => d.replicator.idle()));
  }
}

describe('replicator', () => {
  it('keeps devices in step, both ways, and only carries the room tenant', async () => {
    const net = new MemoryNetwork();
    const key = await generateSymmetricKey('acme-key');
    const a = await device(net, key, scope('acme', ['olga']));
    const b = await device(net, key, scope('acme'));
    const olga = event('global', 'olga', 'identity.user.registered');
    const created = event('acme', 'olga');
    const other = event('globex', 'olga');
    const stranger = event('global', 'zed', 'identity.user.registered');
    await a.store.append([olga, created, other, stranger]);
    await a.replicator.start();
    await b.replicator.start();
    await settle(a, b);
    // olga is a local profile and acts in acme; zed and globex stay home
    expect(await b.ids()).toEqual([olga.id, created.id]);

    const reply = event('acme', 'sam');
    await b.store.append([reply]);
    await settle(a, b);
    expect(await a.ids()).toContain(reply.id);
    expect(a.replicator.stats()).toEqual({ sent: 2, received: 1, unreadable: 0 });

    // Entries leave the device sealed
    const sealed = a.room.get(created.id)!;
    expect(sealed.keyId).toBe('acme-key');
    expect(JSON.stringify(sealed)).not.toContain('olga');
  });

  it('brings the public key of someone new along with their first event here', async () => {
    const net = new MemoryNetwork();
    const key = await generateSymmetricKey('k');
    const a = await device(net, key, scope('acme'));
    const b = await device(net, key, scope('acme'));
    await a.replicator.start();
    await b.replicator.start();
    const sam = event('global', 'sam', 'identity.user.registered');
    await a.store.append([sam]);
    await settle(a, b);
    expect(b.store.has(sam.id)).toBe(false);
    const joined = event('acme', 'sam');
    await a.store.append([joined]);
    await settle(a, b);
    expect(await b.ids()).toEqual([sam.id, joined.id]);
  });

  it('merges what was missed while offline', async () => {
    const net = new MemoryNetwork();
    const key = await generateSymmetricKey('k');
    const a = await device(net, key, scope('acme'));
    const b = await device(net, key, scope('acme'));
    await a.replicator.start();
    await b.replicator.start();
    b.room.setOnline(false);
    const fromA = event('acme', 'olga');
    const fromB = event('acme', 'sam');
    await a.store.append([fromA]);
    await b.store.append([fromB]);
    await settle(a, b);
    expect(a.store.has(fromB.id)).toBe(false);
    b.room.setOnline(true);
    await settle(a, b);
    expect(await a.ids()).toEqual(await b.ids());
    expect(await a.ids()).toHaveLength(2);
  });

  it('ignores entries it cannot read and oversized ones', async () => {
    const net = new MemoryNetwork();
    const key = await generateSymmetricKey('k');
    const a = await device(net, key, scope('acme'));
    await a.replicator.start();
    const intruder = net.room();
    const wrongKey = await generateSymmetricKey('k');
    const e1 = event('acme', 'mallory');
    const e2 = event('acme', 'mallory');
    const e3 = event('acme', 'mallory');
    intruder.put({
      [e1.id]: await seal(e1, wrongKey),
      [e2.id]: await seal({ ...e2, id: 'something-else' }, key),
      [e3.id]: await seal({ not: 'an event' }, key),
      big: { ...(await seal(e1, key)), data: 'x'.repeat(300 * 1024) },
    });
    await settle(a);
    expect(await a.ids()).toEqual([]);
    expect(a.replicator.stats().unreadable).toBe(4);
    a.replicator.stop();
  });
});
