const pad = (n: number) => String(n).padStart(2, '0');

/** Local date ("2026-03-02") and time ("09:00") of an ISO instant, for form inputs. */
export function localParts(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

/** ISO instant from a local date and time typed in a form. */
export const fromLocal = (date: string, time: string) => new Date(`${date}T${time}`).toISOString();

/** "Mon 2 Mar 2026, 09:00 – 11:00" in the reader's language. */
export function formatSlot(start: string, end: string, locale: string): string {
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(start));
  const hour = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${hour.format(new Date(start))} – ${hour.format(new Date(end))}`;
}

export const formatDay = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(iso));
