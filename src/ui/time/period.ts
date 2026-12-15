import { useSearchParams } from 'react-router-dom';
import { addDays } from '@/modules/gamification';
import type { Period } from '@/modules/timekeeping';

export const isDay = (v: string | null): v is string => !!v && /^\d{4}-\d\d-\d\d$/.test(v);

/** Today as YYYY-MM-DD, on this device. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Common periods for HR reports: this month, last month, this year. */
export function presets(day: string): Record<'month' | 'lastMonth' | 'year', Required<Period>> {
  const month = `${day.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(month, -1);
  return {
    month: { from: month, to: day },
    lastMonth: { from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd },
    year: { from: `${day.slice(0, 4)}-01-01`, to: day },
  };
}

/** The period in the address (`?from=…&to=…`), this month by default. */
export function usePeriod(): [Required<Period>, (p: Period) => void] {
  const [params, setParams] = useSearchParams();
  const fallback = presets(today()).month;
  const from = params.get('from');
  const to = params.get('to');
  const period = { from: isDay(from) ? from : fallback.from, to: isDay(to) ? to : fallback.to };
  const set = (p: Period) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (p.from) next.set('from', p.from);
        if (p.to) next.set('to', p.to);
        return next;
      },
      { replace: true },
    );
  return [period, set];
}

/** "1 h 05", "45 min", "0 min". */
export function duration(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

/** Active time from seconds: "40 s" under a minute, then as `duration`. */
export function activeTime(seconds: number): string {
  return seconds > 0 && seconds < 60 ? `${Math.round(seconds)} s` : duration(seconds / 60);
}

/** Decimal hours, for spreadsheets and certificates. */
export const decimalHours = (minutes: number) => Math.round((minutes / 60) * 100) / 100;

/** "15 December 2026", for a calendar day or an instant. */
export function longDay(locale: string, day: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(day.length === 10 ? `${day}T12:00:00Z` : day),
  );
}
