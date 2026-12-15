import type { DomainEvent } from '../events';
import { InMemoryEventStore } from '.';

const ev = (id: string, hlc: string) => ({ id, hlc }) as DomainEvent;

describe('InMemoryEventStore', () => {
  it('deduplicates, orders and notifies only new events', async () => {
    const store = new InMemoryEventStore();
    const seen: string[][] = [];
    const off = store.subscribe((added) => seen.push(added.map((e) => e.id)));
    await store.append([ev('b', '2'), ev('a', '1')]);
    await store.append([ev('a', '1')]);
    off();
    await store.append([ev('c', '3')]);
    expect(seen).toEqual([['b', 'a']]);
    expect((await store.all()).map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(store.has('c')).toBe(true);
  });
});
