import type { Trainer } from './types';

const DAY = 86_400_000;

/** A day as YYYY-MM-DD in local time. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** Monday of the week of `day` (YYYY-MM-DD). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** `day` moved by `days`. */
export function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

/** Start and end of the logbook week starting `monday`, local midnight to local midnight. */
export function weekSpan(monday: string): [number, number] {
  const local = (day: string) => new Date(`${day}T00:00:00`).getTime();
  return [local(monday), local(shiftDay(monday, 7))];
}

/**
 * The week a trainer should log now: last week while it's missing (and they were already
 * in the programme), else this week.
 */
export function weekToLog(trainer: Trainer, now: number): string {
  const thisWeek = mondayOf(localDay(now));
  const lastWeek = shiftDay(thisWeek, -7);
  const joined = Date.parse(trainer.since);
  return !trainer.log[lastWeek] && weekSpan(lastWeek)[1] > joined ? lastWeek : thisWeek;
}

/** The latest week before `week` with an action point or a skill, to carry them over. */
export function carriedOver(
  trainer: Trainer,
  week: string,
): { week: string; actionPoint?: string; skill?: string } | undefined {
  const last = Object.values(trainer.log)
    .filter((e) => e.week < week && (e.actionPoint || e.skill))
    .sort((a, b) => b.week.localeCompare(a.week))[0];
  if (!last) return undefined;
  return {
    week: last.week,
    ...(last.actionPoint ? { actionPoint: last.actionPoint } : {}),
    ...(last.skill ? { skill: last.skill } : {}),
  };
}
