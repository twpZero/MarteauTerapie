import type { Requirement, RequirementExpr } from '@/core';

export type Mode = 'all' | 'any' | 'atLeast';

/** The shape the builder edits: one operator over a list of requirements. */
export interface FlatExpr {
  mode: Mode;
  /** For "at least N of" */
  n: number;
  leaves: Requirement[];
}

const isLeaf = (e: RequirementExpr): e is Requirement => 'kind' in e;
const allLeaves = (list: RequirementExpr[]) => list.every(isLeaf);

/** Null when the expression is nested deeper than the builder can show. */
export function toFlat(expr: RequirementExpr | null | undefined): FlatExpr | null {
  if (!expr) return { mode: 'all', n: 1, leaves: [] };
  if (isLeaf(expr)) return { mode: 'all', n: 1, leaves: [expr] };
  if ('all' in expr && allLeaves(expr.all)) {
    return { mode: 'all', n: 1, leaves: expr.all as Requirement[] };
  }
  if ('any' in expr && allLeaves(expr.any)) {
    return { mode: 'any', n: 1, leaves: expr.any as Requirement[] };
  }
  if ('atLeast' in expr && allLeaves(expr.of)) {
    return { mode: 'atLeast', n: expr.atLeast, leaves: expr.of as Requirement[] };
  }
  return null;
}

export function fromFlat({ mode, n, leaves }: FlatExpr): RequirementExpr | null {
  if (leaves.length === 0) return null;
  if (leaves.length === 1 && mode !== 'atLeast') return leaves[0]!;
  if (mode === 'any') return { any: leaves };
  if (mode === 'atLeast') return { atLeast: Math.max(1, Math.min(n, leaves.length)), of: leaves };
  return { all: leaves };
}

/** Is a requirement met, given what a progress resolver answers? */
export const satisfied = (progress: number | boolean, req: Requirement) =>
  typeof progress === 'boolean' ? progress : progress >= (req.min ?? 1);
