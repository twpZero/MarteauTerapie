import { evaluate, failingLeaves, leaves, type Expr } from '../expr';
import type { StateView, Subject } from '../projection/types';

/**
 * A requirement leaf: "has `kind` `ref` with at least `min`".
 * kind examples: completed, competency, badge, level, milestone, points.
 */
export interface Requirement {
  kind: string;
  ref: string;
  min?: number;
}

export type RequirementExpr = Expr<Requirement>;

export interface Lockable {
  /** Node id, e.g. "course.linux-101" */
  id: string;
  requires?: RequirementExpr;
}

/** Returns how far the learner is on a requirement (boolean or numeric level). */
export type ProgressResolver = (req: Requirement) => number | boolean;

export interface UnlockStatus {
  id: string;
  unlocked: boolean;
  missing: Requirement[];
}

export class UnlockGraph {
  private readonly nodes = new Map<string, Lockable>();

  constructor(nodes: Lockable[] = []) {
    nodes.forEach((n) => this.nodes.set(n.id, n));
  }

  upsert(node: Lockable): void {
    this.nodes.set(node.id, node);
  }

  remove(id: string): void {
    this.nodes.delete(id);
  }

  status(id: string, resolve: ProgressResolver): UnlockStatus {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Unknown lockable: ${id}`);
    if (!node.requires) return { id, unlocked: true, missing: [] };
    const leaf = (r: Requirement) => satisfied(r, resolve);
    return {
      id,
      unlocked: evaluate(node.requires, leaf),
      missing: failingLeaves(node.requires, leaf),
    };
  }

  /**
   * Validation run when content is saved.
   * `known(ref)` tells whether a referenced item exists anywhere in the platform.
   */
  validate(known: (req: Requirement) => boolean = () => true): string[] {
    const errors: string[] = [];
    for (const node of this.nodes.values()) {
      for (const req of node.requires ? leaves(node.requires) : []) {
        if (!this.nodes.has(req.ref) && !known(req)) {
          errors.push(`${node.id} requires unknown ${req.kind} "${req.ref}"`);
        }
      }
    }
    const cycle = this.findCycle();
    if (cycle) errors.push(`Prerequisite cycle: ${cycle.join(' -> ')}`);
    return errors;
  }

  /** Items that depend directly on `id` (what finishing it may unlock). */
  dependents(id: string): string[] {
    return [...this.nodes.values()]
      .filter((n) => n.requires && leaves(n.requires).some((r) => r.ref === id))
      .map((n) => n.id);
  }

  private findCycle(): string[] | undefined {
    const state = new Map<string, 'visiting' | 'done'>();
    const stack: string[] = [];
    const visit = (id: string): string[] | undefined => {
      if (state.get(id) === 'done') return undefined;
      if (state.get(id) === 'visiting') return [...stack.slice(stack.indexOf(id)), id];
      state.set(id, 'visiting');
      stack.push(id);
      const node = this.nodes.get(id);
      for (const r of node?.requires ? leaves(node.requires) : []) {
        if (!this.nodes.has(r.ref)) continue;
        const found = visit(r.ref);
        if (found) return found;
      }
      stack.pop();
      state.set(id, 'done');
      return undefined;
    };
    for (const id of this.nodes.keys()) {
      const found = visit(id);
      if (found) return found;
    }
    return undefined;
  }
}

function satisfied(req: Requirement, resolve: ProgressResolver): boolean {
  const progress = resolve(req);
  if (typeof progress === 'boolean') return progress;
  return progress >= (req.min ?? 1);
}

/** Check a requirement expression against registered progress kinds. */
export function meets(
  state: StateView,
  requires: RequirementExpr | undefined,
  subject: Subject,
): { ok: boolean; missing: Requirement[] } {
  if (!requires) return { ok: true, missing: [] };
  const leaf = (r: Requirement) => satisfied(r, (req) => state.progress(req, subject));
  return { ok: evaluate(requires, leaf), missing: failingLeaves(requires, leaf) };
}
