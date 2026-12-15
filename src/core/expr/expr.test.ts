import { compare, evaluate, failingLeaves, leaves, type Expr } from '.';

type L = { has: string };
const owned = new Set(['a', 'b']);
const leaf = (l: L) => owned.has(l.has);

describe('expression evaluation', () => {
  const expr: Expr<L> = {
    all: [{ has: 'a' }, { any: [{ has: 'x' }, { has: 'b' }] }, { not: { has: 'z' } }],
  };

  it('evaluates all / any / not', () => {
    expect(evaluate(expr, leaf)).toBe(true);
    expect(evaluate({ all: [{ has: 'a' }, { has: 'c' }] }, leaf)).toBe(false);
  });

  it('evaluates atLeast', () => {
    const of = [{ has: 'a' }, { has: 'b' }, { has: 'c' }];
    expect(evaluate({ atLeast: 2, of }, leaf)).toBe(true);
    expect(evaluate({ atLeast: 3, of }, leaf)).toBe(false);
  });

  it('lists failing leaves for explanations', () => {
    expect(failingLeaves(expr, leaf)).toEqual([]);
    expect(
      failingLeaves({ all: [{ has: 'a' }, { has: 'c' }, { not: { has: 'a' } }] }, leaf),
    ).toEqual([{ has: 'c' }]);
    expect(failingLeaves({ atLeast: 2, of: [{ has: 'c' }, { has: 'd' }] }, leaf)).toHaveLength(2);
    expect(failingLeaves({ has: 'q' }, leaf)).toEqual([{ has: 'q' }]);
  });

  it('lists every leaf', () => {
    expect(leaves(expr)).toHaveLength(4);
    expect(leaves({ atLeast: 1, of: [{ has: 'q' }] })).toEqual([{ has: 'q' }]);
  });
});

describe('compare', () => {
  it.each([
    [5, { gte: 5 }, true],
    [4, { gte: 5 }, false],
    [6, { gt: 5, lt: 7 }, true],
    [7, { lte: 6 }, false],
    ['x', { gte: 1 }, false],
    ['a', { in: ['a', 'b'] }, true],
    ['c', { in: ['a', 'b'] }, false],
    [1, { eq: 1 }, true],
    [1, { ne: 1 }, false],
    [undefined, { exists: false }, true],
    [0, { exists: true }, true],
  ])('compare(%s, %j) = %s', (value, c, expected) => {
    expect(compare(value, c)).toBe(expected);
  });
});
