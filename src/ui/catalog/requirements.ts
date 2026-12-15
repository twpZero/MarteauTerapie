import type { RequirementExpr } from '@/core';

/** Simple prerequisite editing: a list of items to complete (AND). */
export function completedRefs(requires: RequirementExpr | undefined): string[] {
  if (!requires) return [];
  if ('kind' in requires && requires.kind === 'completed') return [requires.ref];
  if ('all' in requires) {
    return requires.all.flatMap((r) => ('kind' in r && r.kind === 'completed' ? [r.ref] : []));
  }
  return [];
}

export function requireCompleted(refs: string[]): RequirementExpr | null {
  if (refs.length === 0) return null;
  const leaves = refs.map((ref) => ({ kind: 'completed', ref }));
  return leaves.length === 1 ? leaves[0]! : { all: leaves };
}
