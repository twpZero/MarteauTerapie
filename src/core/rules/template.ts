import { getPath } from '../events/path';

const FULL = /^\{\{\s*([\w.]+)\s*\}\}$/;
const PART = /\{\{\s*([\w.]+)\s*\}\}/g;

/**
 * Resolve {{path}} templates against a scope object.
 * A string that is exactly one template keeps the value's type (number, object...).
 */
export function resolveTemplates<T>(value: T, scope: Record<string, unknown>): T {
  if (typeof value === 'string') {
    const full = FULL.exec(value);
    if (full) return getPath(scope, full[1]!) as T;
    return value.replace(PART, (_, p: string) => String(getPath(scope, p) ?? '')) as T;
  }
  if (Array.isArray(value)) return value.map((v) => resolveTemplates(v, scope)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, resolveTemplates(v, scope)]),
    ) as T;
  }
  return value;
}
