/** Comparison operators usable in data-driven conditions. */
export interface Comparison {
  eq?: unknown;
  ne?: unknown;
  gt?: number;
  gte?: number;
  lt?: number;
  lte?: number;
  in?: unknown[];
  exists?: boolean;
}

export function compare(value: unknown, c: Comparison): boolean {
  if ('exists' in c && (value !== undefined) !== c.exists) return false;
  if ('eq' in c && value !== c.eq) return false;
  if ('ne' in c && value === c.ne) return false;
  if ('in' in c && !c.in!.includes(value)) return false;
  const num = typeof value === 'number' ? value : undefined;
  if (c.gt !== undefined && !(num !== undefined && num > c.gt)) return false;
  if (c.gte !== undefined && !(num !== undefined && num >= c.gte)) return false;
  if (c.lt !== undefined && !(num !== undefined && num < c.lt)) return false;
  if (c.lte !== undefined && !(num !== undefined && num <= c.lte)) return false;
  return true;
}
