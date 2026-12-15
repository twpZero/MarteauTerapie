const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

const MAX_LEAVES = 200;
const MAX_DEPTH = 8;

/**
 * Structural check of a requirement expression from an untrusted payload.
 * `null` and `undefined` mean "no requirement" and are valid.
 */
export function requirementErrors(expr: unknown, field = 'requires'): string[] {
  if (expr === undefined || expr === null) return [];
  let leaves = 0;
  const visit = (e: unknown, depth: number): boolean => {
    if (!isObject(e) || depth > MAX_DEPTH) return false;
    const list = (v: unknown) => Array.isArray(v) && v.every((x) => visit(x, depth + 1));
    if ('all' in e) return list(e.all);
    if ('any' in e) return list(e.any);
    if ('not' in e) return visit(e.not, depth + 1);
    if ('atLeast' in e) {
      return Number.isInteger(e.atLeast) && (e.atLeast as number) >= 0 && list(e.of);
    }
    leaves += 1;
    return (
      typeof e.kind === 'string' &&
      e.kind.length > 0 &&
      typeof e.ref === 'string' &&
      e.ref.length <= 200 &&
      (e.min === undefined || (typeof e.min === 'number' && Number.isFinite(e.min)))
    );
  };
  if (!visit(expr, 0)) return [`${field} has invalid requirements`];
  return leaves > MAX_LEAVES ? [`${field} has more than ${MAX_LEAVES} requirements`] : [];
}
