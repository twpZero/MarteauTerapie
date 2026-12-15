/** Number formats for statistics; a dash where there is nothing to show yet. */
export const NONE = '—';

export function pct(locale: string, x: number | undefined): string {
  return x === undefined
    ? NONE
    : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(x);
}

export function num(locale: string, x: number | undefined, digits = 1): string {
  return x === undefined
    ? NONE
    : new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(x);
}

export function shortDate(locale: string, iso: string | undefined): string {
  if (!iso) return NONE;
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso),
  );
}
