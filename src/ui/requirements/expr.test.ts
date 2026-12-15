import { fromFlat, satisfied, toFlat } from './expr';

const a = { kind: 'completed', ref: 'a' };
const b = { kind: 'competency', ref: 'b', min: 2 };

describe('requirement expressions in the builder', () => {
  it('reads flat expressions and refuses nested ones', () => {
    expect(toFlat(undefined)).toEqual({ mode: 'all', n: 1, leaves: [] });
    expect(toFlat(a)).toEqual({ mode: 'all', n: 1, leaves: [a] });
    expect(toFlat({ all: [a, b] })?.leaves).toEqual([a, b]);
    expect(toFlat({ any: [a, b] })?.mode).toBe('any');
    expect(toFlat({ atLeast: 1, of: [a, b] })).toEqual({ mode: 'atLeast', n: 1, leaves: [a, b] });
    expect(toFlat({ all: [{ any: [a] }] })).toBeNull();
    expect(toFlat({ not: a })).toBeNull();
  });

  it('writes the smallest equivalent expression', () => {
    expect(fromFlat({ mode: 'all', n: 1, leaves: [] })).toBeNull();
    expect(fromFlat({ mode: 'any', n: 1, leaves: [a] })).toEqual(a);
    expect(fromFlat({ mode: 'all', n: 1, leaves: [a, b] })).toEqual({ all: [a, b] });
    expect(fromFlat({ mode: 'any', n: 1, leaves: [a, b] })).toEqual({ any: [a, b] });
    expect(fromFlat({ mode: 'atLeast', n: 5, leaves: [a, b] })).toEqual({ atLeast: 2, of: [a, b] });
  });

  it('compares progress with the minimum', () => {
    expect(satisfied(true, a)).toBe(true);
    expect(satisfied(1, b)).toBe(false);
    expect(satisfied(2, b)).toBe(true);
    expect(satisfied(1, a)).toBe(true);
  });
});
