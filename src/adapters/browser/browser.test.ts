import 'fake-indexeddb/auto';
import { generateSigningIdentity, signEvent, verifyEvent, type DomainEvent } from '@/core';
import { IndexedDbEventStore, KeyVault, Settings } from '.';

const ev = (id: string, hlc: string) =>
  ({ id, hlc, type: 't', actor: 'a', object: { kind: 'k', id: 'i' } }) as DomainEvent;
let n = 0;
const dbName = () => `test-db-${++n}`;

describe('IndexedDbEventStore', () => {
  it('persists, deduplicates and orders events across reopen', async () => {
    const name = dbName();
    const store = await IndexedDbEventStore.open(name, null);
    const seen: string[] = [];
    store.subscribe((added) => seen.push(...added.map((e) => e.id)));
    await store.append([ev('b', '2'), ev('a', '1')]);
    expect(await store.append([ev('a', '1')])).toEqual([]);
    expect(seen).toEqual(['b', 'a']);
    store.close();

    const reopened = await IndexedDbEventStore.open(name, null);
    expect((await reopened.all()).map((e) => e.id)).toEqual(['a', 'b']);
    expect(reopened.has('b')).toBe(true);
    reopened.close();
  });

  it('shares new events with other tabs in real time', async () => {
    const name = dbName();
    const tabA = await IndexedDbEventStore.open(name);
    const tabB = await IndexedDbEventStore.open(name);
    const received = new Promise<string[]>((resolve) => {
      const off = tabB.subscribe((added) => {
        off();
        resolve(added.map((e) => e.id));
      });
    });
    await tabA.append([ev('x', '1')]);
    expect(await received).toEqual(['x']);
    expect(tabB.has('x')).toBe(true);
    tabA.close();
    tabB.close();
  });
});

describe('KeyVault', () => {
  it('stores non-extractable keys that still sign after reopen', async () => {
    const name = dbName();
    const vault = await KeyVault.open(name);
    const identity = await generateSigningIdentity();
    expect(identity.privateKey.extractable).toBe(false);
    await vault.save('alice', identity);
    vault.close();

    const again = await KeyVault.open(name);
    expect(again.users()).toEqual(['alice']);
    const signed = await signEvent(ev('e', '1'), again.get('alice')!);
    expect(await verifyEvent(signed)).toBe(true);
    await again.remove('alice');
    expect(again.get('alice')).toBeUndefined();
    again.close();
  });
});

describe('Settings', () => {
  it('persists values and deletes undefined ones', async () => {
    const name = dbName();
    const settings = await Settings.open(name);
    await settings.set('activeUser', 'alice');
    await settings.set('locale', 'fr');
    await settings.set('locale', undefined);
    settings.close();
    const again = await Settings.open(name);
    expect(again.get('activeUser')).toBe('alice');
    expect(again.get('locale')).toBeUndefined();
    again.close();
  });
});
