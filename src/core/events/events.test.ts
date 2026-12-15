import {
  canonicalize,
  compareEvents,
  decodeHlc,
  encodeHlc,
  envelopeErrors,
  getPath,
  HybridClock,
} from '.';
import type { DomainEvent } from '.';

describe('HybridClock', () => {
  it('advances with wall time and resets the counter', () => {
    let t = 1000;
    const clock = new HybridClock('a', () => t);
    const first = clock.tick();
    t = 2000;
    const second = clock.tick();
    expect(decodeHlc(first)).toEqual({ millis: 1000, counter: 0, node: 'a' });
    expect(decodeHlc(second)).toEqual({ millis: 2000, counter: 0, node: 'a' });
  });

  it('stays monotonic when the wall clock goes backwards', () => {
    let t = 5000;
    const clock = new HybridClock('a', () => t);
    const a = clock.tick();
    t = 1000;
    const b = clock.tick();
    expect(b > a).toBe(true);
  });

  it('orders local events after a received remote timestamp', () => {
    const clock = new HybridClock('a', () => 1000);
    clock.receive(encodeHlc({ millis: 9000, counter: 3, node: 'b' }));
    expect(decodeHlc(clock.tick())).toMatchObject({ millis: 9000, counter: 5 });
  });

  it('merges counters when local and remote share the same millis', () => {
    const clock = new HybridClock('a', () => 1000);
    clock.tick(); // 1000/0
    clock.receive(encodeHlc({ millis: 1000, counter: 4, node: 'b' }));
    expect(decodeHlc(clock.tick()).counter).toBe(6);
  });

  it('increments local counter when remote is older', () => {
    let t = 1000;
    const clock = new HybridClock('a', () => t);
    clock.tick();
    t = 500;
    clock.receive(encodeHlc({ millis: 10, counter: 0, node: 'b' }));
    expect(decodeHlc(clock.tick())).toMatchObject({ millis: 1000, counter: 2 });
  });

  it('keeps node ids containing dashes', () => {
    expect(decodeHlc(encodeHlc({ millis: 1, counter: 2, node: 'dev-ice-1' })).node).toBe(
      'dev-ice-1',
    );
  });

  it('rejects malformed values', () => {
    expect(() => decodeHlc('nope')).toThrow('Invalid HLC');
  });
});

describe('compareEvents', () => {
  const ev = (id: string, hlc: string) => ({ id, hlc }) as DomainEvent;
  it('sorts by hlc then id', () => {
    const list = [ev('b', '2'), ev('a', '2'), ev('z', '1')].sort(compareEvents);
    expect(list.map((e) => e.id)).toEqual(['z', 'a', 'b']);
    expect(compareEvents(ev('a', '1'), ev('a', '1'))).toBe(0);
  });
});

describe('canonicalize', () => {
  it('is independent of key order and drops undefined', () => {
    expect(canonicalize({ b: 1, a: { d: [1, 'x'], c: undefined } })).toBe(
      canonicalize({ a: { d: [1, 'x'] }, b: 1 }),
    );
    expect(canonicalize({ b: 1, a: null })).toBe('{"a":null,"b":1}');
  });

  it('refuses non-finite numbers', () => {
    expect(() => canonicalize({ x: Number.NaN })).toThrow();
  });
});

describe('getPath', () => {
  it('reads nested values and tolerates missing branches', () => {
    expect(getPath({ a: { b: { c: 3 } } }, 'a.b.c')).toBe(3);
    expect(getPath({ a: 1 }, 'a.b')).toBeUndefined();
    expect(getPath(null, 'a')).toBeUndefined();
  });
});

describe('envelopeErrors', () => {
  it('lists missing or invalid envelope fields', () => {
    expect(envelopeErrors(null)).toEqual(['not an object']);
    expect(envelopeErrors({ id: 'x' })).toEqual([
      'type',
      'actor',
      'hlc',
      'time',
      'object',
      'context',
    ]);
    expect(
      envelopeErrors({
        id: 'x',
        type: 't',
        actor: 'a',
        hlc: encodeHlc({ millis: 1, counter: 0, node: 'n' }),
        time: 't',
        object: { kind: 'k', id: 'i' },
        context: { tenant: 't', scope: { kind: 'tenant' } },
      }),
    ).toEqual([]);
  });

  it('ignores malformed remote clocks', () => {
    const clock = new HybridClock('a', () => 5);
    clock.receive('garbage');
    expect(decodeHlc(clock.tick()).millis).toBe(5);
  });
});
