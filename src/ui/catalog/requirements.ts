import type { Requirement, RequirementExpr } from '@/core';

/**
 * Simple prerequisite editing: a flat list of requirements that must all be met.
 * Returns null when the expression is richer (any/not/atLeast) and must be kept as is.
 */
export function flatRequirements(requires: RequirementExpr | undefined): Requirement[] | null {
  if (!requires) return [];
  if ('kind' in requires) return [requires];
  if ('all' in requires && requires.all.every((r) => 'kind' in r)) {
    return requires.all as Requirement[];
  }
  return null;
}

export function allOf(leaves: Requirement[]): RequirementExpr | null {
  if (leaves.length === 0) return null;
  return leaves.length === 1 ? leaves[0]! : { all: leaves };
}

/** Refs of the `completed` requirements in a flat list. */
export function completedRefs(requires: RequirementExpr | undefined): string[] {
  return (flatRequirements(requires) ?? []).filter((r) => r.kind === 'completed').map((r) => r.ref);
}

export function requireCompleted(refs: string[]): RequirementExpr | null {
  return allOf(refs.map((ref) => ({ kind: 'completed', ref })));
}
