import { defineProjection, type DomainEvent, type StateView } from '@/core';
import { classroomOf } from '../classroom';
import { tenancyOf } from '../tenancy';
import { localDay, mondayOf } from '../trainers';

/**
 * What a member did as a teacher: content written and kept up to date, reviews given,
 * sessions rated. Sessions taught come from the classroom when asked, as they depend on
 * the time.
 */
export interface TeachingRecord {
  /** Courses, paths and labs they created */
  courses: string[];
  paths: string[];
  labs: string[];
  /** Lessons and other exercises they created */
  lessons: number;
  exercises: number;
  /** Edits to courses, paths, lessons and exercises, theirs or others' */
  updates: number;
  /** Courses they published */
  published: string[];
  /** Feedback reviews they gave */
  reviews: number;
  /** Sessions whose learners they rated */
  rated: string[];
  /** Writing activity per month (YYYY-MM): created and updated content */
  months: Record<string, number>;
  last: string;
}

export interface TeachingState {
  /** `${tenant}|${user}` -> record */
  teachers: Record<string, TeachingRecord>;
}

export const TEACHING_STATS = 'stats.teaching';

const EMPTY: TeachingRecord = {
  courses: [],
  paths: [],
  labs: [],
  lessons: 0,
  exercises: 0,
  updates: 0,
  published: [],
  reviews: 0,
  rated: [],
  months: {},
  last: '',
};

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);
const WRITING = /^catalog\.(course|path|lesson|exercise)\.(created|updated)$/;

function record(r: TeachingRecord, e: DomainEvent): TeachingRecord | undefined {
  const id = e.object.id;
  switch (e.type) {
    case 'catalog.course.created':
      return { ...r, courses: add(r.courses, id) };
    case 'catalog.path.created':
      return { ...r, paths: add(r.paths, id) };
    case 'catalog.lesson.created':
      return { ...r, lessons: r.lessons + 1 };
    case 'catalog.exercise.created':
      return (e.payload as { kind?: unknown } | undefined)?.kind === 'lab'
        ? { ...r, labs: add(r.labs, id) }
        : { ...r, exercises: r.exercises + 1 };
    case 'catalog.course.updated':
    case 'catalog.path.updated':
    case 'catalog.lesson.updated':
    case 'catalog.exercise.updated':
      return { ...r, updates: r.updates + 1 };
    case 'catalog.course.published':
      return { ...r, published: add(r.published, id) };
    case 'feedback.review.submitted':
      return { ...r, reviews: r.reviews + 1 };
    case 'assessment.skills.rated':
      return { ...r, rated: add(r.rated, id) };
    default:
      return undefined;
  }
}

export const teachingProjection = defineProjection<TeachingState>({
  name: TEACHING_STATS,
  initial: () => ({ teachers: {} }),
  apply: (s, e) => {
    const key = `${e.context.tenant}|${e.actor}`;
    const before = s.teachers[key] ?? EMPTY;
    const after = record(before, e);
    if (!after) return s;
    const month = e.time.slice(0, 7);
    const months = WRITING.test(e.type)
      ? { ...after.months, [month]: (after.months[month] ?? 0) + 1 }
      : after.months;
    const last = e.time > after.last ? e.time : after.last;
    return { teachers: { ...s.teachers, [key]: { ...after, months, last } } };
  },
});

export interface TeachingStats extends TeachingRecord {
  /** Sessions they ran (author or teacher), over and not cancelled */
  sessions: number;
  /** Hours of those sessions, face to face or remote */
  hours: number;
  /** Sessions still to come */
  upcoming: number;
}

export function teachingOf(
  state: StateView,
  tenant: string,
  user: string,
  now: string,
): TeachingStats {
  const r = state.get<TeachingState>(TEACHING_STATS).teachers[`${tenant}|${user}`] ?? EMPTY;
  let sessions = 0;
  let hours = 0;
  let upcoming = 0;
  let last = r.last;
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.cancelled || (s.createdBy !== user && !s.teachers.includes(user))) continue;
    if (s.start > now) {
      upcoming++;
    } else if (s.end <= now) {
      sessions++;
      hours += (Date.parse(s.end) - Date.parse(s.start)) / 3_600_000;
      if (s.end > last) last = s.end;
    }
  }
  return { ...r, sessions, hours, upcoming, last };
}

/** Sessions `user` taught that started in [`from`, `to`) and are over by `now`, with their hours. */
export function taughtBetween(
  state: StateView,
  tenant: string,
  user: string,
  from: number,
  to: number,
  now: number,
) {
  let sessions = 0;
  let hours = 0;
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.cancelled || (s.createdBy !== user && !s.teachers.includes(user))) continue;
    const start = Date.parse(s.start);
    const end = Date.parse(s.end);
    if (start < from || start >= to || end > now) continue;
    sessions++;
    hours += (end - start) / 3_600_000;
  }
  return { sessions, hours };
}

/**
 * Hours of the sessions `user` taught per week (its Monday, local time), for sessions that
 * started at `from` or later and are over by `now`: what a trainer's logbook counts on its
 * own.
 */
export function taughtByWeek(
  state: StateView,
  tenant: string,
  user: string,
  from: number,
  now: number,
): Record<string, { sessions: number; hours: number }> {
  const weeks: Record<string, { sessions: number; hours: number }> = {};
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.cancelled || (s.createdBy !== user && !s.teachers.includes(user))) continue;
    const start = Date.parse(s.start);
    const end = Date.parse(s.end);
    if (start < from || end > now) continue;
    const week = mondayOf(localDay(start));
    const w = (weeks[week] ??= { sessions: 0, hours: 0 });
    w.sessions++;
    w.hours += (end - start) / 3_600_000;
  }
  return weeks;
}

/** Hours alone, per week, as `hoursOf` takes them. */
export const hoursByWeek = (weeks: Record<string, { hours: number }>) =>
  Object.fromEntries(Object.entries(weeks).map(([week, w]) => [week, w.hours]));

/** Writing activity of the last `count` months, oldest first, for a chart. */
export function monthsUpTo(stats: TeachingRecord, now: string, count = 12) {
  const end = new Date(`${now.slice(0, 7)}-01T00:00:00.000Z`);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(end);
    d.setUTCMonth(end.getUTCMonth() - (count - 1 - i));
    const month = d.toISOString().slice(0, 7);
    return { month, count: stats.months[month] ?? 0 };
  });
}

const active = (s: TeachingStats) =>
  s.sessions +
    s.upcoming +
    s.courses.length +
    s.paths.length +
    s.labs.length +
    s.lessons +
    s.exercises +
    s.updates +
    s.reviews +
    s.rated.length >
  0;

/** Every member who taught or wrote something, most sessions first. */
export function teachersOf(state: StateView, tenant: string, now: string) {
  return Object.values(tenancyOf(state).tenants[tenant]?.members ?? {})
    .map((m) => ({ user: m.userId, ...teachingOf(state, tenant, m.userId, now) }))
    .filter(active)
    .sort((a, b) => b.hours - a.hours || b.updates - a.updates || a.user.localeCompare(b.user));
}

/** Rough orders of face-to-face teaching, for a brief that says "100+ hours". */
export const HOUR_TIERS = [20, 100, 1000, 10000] as const;

/** The highest tier reached, or 0 below the first one. */
export const hourTier = (hours: number): number =>
  HOUR_TIERS.filter((tier) => hours >= tier).at(-1) ?? 0;

/** The next tier and how far along the way to it, or undefined past the last one. */
export function nextTier(hours: number): { tier: number; share: number } | undefined {
  const tier = HOUR_TIERS.find((x) => hours < x);
  if (!tier) return undefined;
  const from = hourTier(hours);
  return { tier, share: (hours - from) / (tier - from) };
}
