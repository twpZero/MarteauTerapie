import type { Competency } from '@/modules/competency';
import { foundationsOf } from '@/modules/competency';

/** A tile placed in a branch: its tier (how many foundations deep), row and column. */
export interface Placed {
  id: string;
  tier: number;
  /** Row on the board: a wide tier wraps over several rows */
  row: number;
  /** Place in its row */
  column: number;
  /** Horizontal position in columns, with short rows centred */
  x: number;
  /** Foundations inside the branch, to draw the links */
  from: string[];
}

export interface BranchLayout {
  tiles: Placed[];
  tiers: number;
  rows: number;
  /** Widest row */
  columns: number;
}

/**
 * Lays a branch out in tiers: foundations first, each item one tier below its deepest
 * foundation in the branch. Within a tier, items sit near their foundations, so links stay
 * short, then by name. A tier wider than `maxColumns` wraps over rows of even length, so a
 * wide branch fits the screen instead of running off its side.
 */
export function layoutBranch(
  items: Competency[],
  name: (c: Competency) => string,
  maxColumns = Infinity,
): BranchLayout {
  const inBranch = new Map(items.map((c) => [c.id, c]));
  const from = (c: Competency) => foundationsOf(c).filter((id) => inBranch.has(id));
  const tierOf = new Map<string, number>();
  const tier = (c: Competency, seen: Set<string>): number => {
    const known = tierOf.get(c.id);
    if (known !== undefined) return known;
    // Loops are refused when saving; a bad import still must not hang the page.
    if (seen.has(c.id)) return 0;
    seen.add(c.id);
    const t = Math.max(-1, ...from(c).map((id) => tier(inBranch.get(id)!, seen))) + 1;
    tierOf.set(c.id, t);
    return t;
  };
  items.forEach((c) => tier(c, new Set()));

  const tiers: Competency[][] = [];
  for (const c of items) (tiers[tierOf.get(c.id)!] ??= []).push(c);
  const limit = Math.max(1, Math.min(Math.floor(maxColumns), items.length));
  /** Items per row in a tier: as few rows as the limit allows, evenly filled */
  const perRow = tiers.map((row) => Math.ceil(row.length / Math.ceil(row.length / limit)));
  const columns = Math.max(0, ...perRow);
  const xOf = new Map<string, number>();
  const placed: Placed[] = [];
  let rows = 0;
  tiers.forEach((tierItems, t) => {
    const anchor = (c: Competency) => {
      const xs = from(c)
        .map((id) => xOf.get(id))
        .filter((x): x is number => x !== undefined);
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Infinity;
    };
    const sorted = [...tierItems].sort(
      (a, b) => anchor(a) - anchor(b) || name(a).localeCompare(name(b)),
    );
    const size = perRow[t]!;
    sorted.forEach((c, i) => {
      const r = Math.floor(i / size);
      const column = i % size;
      const length = Math.min(size, sorted.length - r * size);
      const x = column + (columns - length) / 2;
      xOf.set(c.id, x);
      placed.push({ id: c.id, tier: t, row: rows + r, column, x, from: from(c) });
    });
    rows += Math.ceil(sorted.length / size);
  });
  return { tiles: placed, tiers: tiers.length, rows, columns };
}

/** Small stable hash, to pick a tile's glyph and its variations. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Points of a regular octagon with flat sides up, centred on (cx, cy). */
export function octagon(cx: number, cy: number, r: number): string {
  return Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 8) * (2 * i + 1);
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}
