import type { Competency } from '@/modules/competency';
import { hash, layoutBranch, octagon, routeLink } from './layout';

const skill = (id: string, parent?: string, buildsOn?: string[]): Competency => ({
  id,
  name: id.toUpperCase(),
  description: '',
  tags: [],
  levels: 5,
  thresholds: [1, 2, 3, 4, 5],
  archived: false,
  ...(parent ? { parent } : {}),
  ...(buildsOn ? { buildsOn } : {}),
});

describe('forge layout', () => {
  it('puts each skill one tier below its deepest foundation in the branch', () => {
    const layout = layoutBranch(
      [
        skill('c', 'b', ['a']),
        skill('b', 'a'),
        skill('a'),
        skill('z'),
        // its parent is outside the branch: it starts the branch
        skill('d', 'elsewhere'),
      ],
      (c) => c.name,
    );
    const at = Object.fromEntries(layout.tiles.map((p) => [p.id, [p.tier, p.column]]));
    expect(at).toEqual({ a: [0, 0], d: [0, 1], z: [0, 2], b: [1, 0], c: [2, 0] });
    expect(layout.tiles.find((p) => p.id === 'c')?.from).toEqual(['b', 'a']);
    expect([layout.tiers, layout.columns]).toEqual([3, 3]);
  });

  it('keeps children near their foundations and survives a loop from a bad import', () => {
    const near = layoutBranch(
      [skill('a'), skill('b'), skill('bb', 'b'), skill('aa', 'a')],
      (c) => c.name,
    );
    expect(near.tiles.filter((p) => p.tier === 1).map((p) => p.id)).toEqual(['aa', 'bb']);
    const loop = layoutBranch([skill('x', 'y'), skill('y', 'x')], (c) => c.name);
    expect(loop.tiles).toHaveLength(2);
    expect(layoutBranch([], (c) => c.name)).toEqual({
      tiles: [],
      tiers: 0,
      rows: 0,
      columns: 0,
    });
  });

  it('wraps a wide tier over even rows, centring the short ones', () => {
    const wide = layoutBranch(
      [skill('a'), ...'bcdefgh'.split('').map((id) => skill(id, 'a'))],
      (c) => c.name,
      3,
    );
    // 7 items under a limit of 3: three rows of 3, 3 and 1
    expect([wide.tiers, wide.rows, wide.columns]).toEqual([2, 4, 3]);
    const at = (id: string) => wide.tiles.find((p) => p.id === id)!;
    expect([at('a').row, at('a').x]).toEqual([0, 1]);
    expect([at('b').row, at('b').column, at('b').x]).toEqual([1, 0, 0]);
    expect([at('e').row, at('e').column]).toEqual([2, 0]);
    expect([at('h').row, at('h').x]).toEqual([3, 1]);
    // 4 items under a limit of 3 make two rows of 2, not 3 and 1
    const even = layoutBranch(
      'abcd'.split('').map((id) => skill(id)),
      (c) => c.name,
      3,
    );
    expect([even.rows, even.columns]).toEqual([2, 2]);
    // A short row is centred on whole columns, so the gaps between columns stay free
    const odd = layoutBranch(
      [skill('a'), skill('b'), skill('c'), skill('d', 'a'), skill('e', 'b')],
      (c) => c.name,
      3,
    );
    expect(odd.tiles.filter((p) => p.tier === 1).map((p) => p.x)).toEqual([0, 1]);
  });

  it('routes a long link through the gaps, never behind a tile it does not join', () => {
    const spacing = { half: 40, radius: 30, bend: 14 };
    const next = routeLink({ x: 60, y: 40, row: 0 }, { x: 140, y: 128, row: 1 }, spacing);
    expect(next).toBe('M60 70 C60 84 140 84 140 98');
    // From column 0, row 0 down to column 2, row 4 on a board three columns wide
    const far = routeLink({ x: 60, y: 40, row: 0 }, { x: 220, y: 392, row: 4 }, spacing);
    const lanes = [...far.matchAll(/L(-?\d+) (-?\d+)/g)].map((m) => Number(m[1]));
    // It runs down the gap between columns 0 and 1, then along the gap above its skill
    expect(lanes).toEqual([86, 100, 206]);
    expect(far.startsWith('M60 70')).toBe(true);
    expect(far.endsWith('220 362')).toBe(true);
    // Straight down from column 1 it takes the gap on its left
    const down = routeLink({ x: 140, y: 40, row: 0 }, { x: 140, y: 304, row: 3 }, spacing);
    expect(down).toContain('L100 ');
    expect(down).not.toMatch(/L140 \d+ Q140/);
  });

  it('draws octagons and hashes ids the same way every time', () => {
    expect(octagon(0, 0, 10).split(' ')).toHaveLength(8);
    expect(hash('ecsf.k.cyber-threats')).toBe(hash('ecsf.k.cyber-threats'));
    expect(hash('a')).not.toBe(hash('b'));
  });
});
