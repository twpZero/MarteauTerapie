/**
 * Boolean expression tree shared by rule conditions and unlock requirements.
 * Leaves are domain specific and evaluated by a callback.
 */
export type Expr<L> =
  | { all: Expr<L>[] }
  | { any: Expr<L>[] }
  | { not: Expr<L> }
  | { atLeast: number; of: Expr<L>[] }
  | L;

export type LeafEvaluator<L> = (leaf: L) => boolean;

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null;
}

export function isComposite<L>(e: Expr<L>): boolean {
  return isObject(e) && ('all' in e || 'any' in e || 'not' in e || 'atLeast' in e);
}

export function evaluate<L>(expr: Expr<L>, leaf: LeafEvaluator<L>): boolean {
  if (isObject(expr)) {
    if ('all' in expr) return (expr.all as Expr<L>[]).every((e) => evaluate(e, leaf));
    if ('any' in expr) return (expr.any as Expr<L>[]).some((e) => evaluate(e, leaf));
    if ('not' in expr) return !evaluate(expr.not as Expr<L>, leaf);
    if ('atLeast' in expr) {
      const of = expr.of as Expr<L>[];
      return of.filter((e) => evaluate(e, leaf)).length >= (expr.atLeast as number);
    }
  }
  return leaf(expr as L);
}

/** Leaves that evaluate to false, for "what is missing" explanations. */
export function failingLeaves<L>(expr: Expr<L>, leaf: LeafEvaluator<L>): L[] {
  if (evaluate(expr, leaf)) return [];
  if (isObject(expr)) {
    if ('all' in expr || 'any' in expr || 'atLeast' in expr) {
      const children = ((expr as { all?: Expr<L>[] }).all ??
        (expr as { any?: Expr<L>[] }).any ??
        (expr as { of: Expr<L>[] }).of) as Expr<L>[];
      return children.flatMap((c) => failingLeaves(c, leaf));
    }
    if ('not' in expr) return [];
  }
  return [expr as L];
}

/** All leaves, used for validation (unknown references, cycles). */
export function leaves<L>(expr: Expr<L>): L[] {
  if (isObject(expr)) {
    if ('all' in expr) return (expr.all as Expr<L>[]).flatMap(leaves);
    if ('any' in expr) return (expr.any as Expr<L>[]).flatMap(leaves);
    if ('not' in expr) return leaves(expr.not as Expr<L>);
    if ('atLeast' in expr) return (expr.of as Expr<L>[]).flatMap(leaves);
  }
  return [expr as L];
}
