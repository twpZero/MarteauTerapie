import type { Competency } from '@/modules/competency';
import { foundationsOf } from '@/modules/competency';

/** A tile placed in a branch: its tier (how many foundations deep) and column. */
export interface Placed {
  id: string;
  tier: number;
  column: number;
  /** Foundations inside the branch, to draw the links */
  from: string[];
}

export interface BranchLayout {
  tiles: Placed[];
  tiers: number;
  /** Widest tier */
  columns: number;
}

/**
 * Lays a branch out in tiers: foundations first, each item one tier below its deepest
 * foundation in the branch. Within a tier, items sit near their foundations, so links stay
 * short, then by name.
 */
export function layoutBranch(items: Competency[], name: (c: Competency) => string): BranchLayout {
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
  const column = new Map<string, number>();
  const placed: Placed[] = [];
  tiers.forEach((row, t) => {
    const anchor = (c: Competency) => {
      const cols = from(c)
        .map((id) => column.get(id))
        .filter((x): x is number => x !== undefined);
      return cols.length ? cols.reduce((a, b) => a + b, 0) / cols.length : Infinity;
    };
    const sorted = [...row].sort((a, b) => anchor(a) - anchor(b) || name(a).localeCompare(name(b)));
    sorted.forEach((c, i) => {
      column.set(c.id, i);
      placed.push({ id: c.id, tier: t, column: i, from: from(c) });
    });
  });
  return {
    tiles: placed,
    tiers: tiers.length,
    columns: Math.max(0, ...tiers.map((r) => r.length)),
  };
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
