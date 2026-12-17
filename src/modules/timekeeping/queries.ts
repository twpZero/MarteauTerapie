import type { StateView } from '@/core';
import { catalogOf, progressOf } from '../catalog';
import { classroomOf, type AttendanceRecord, type LiveSession } from '../classroom';
import { dayOf, tenantGame } from '../gamification';
import { groupsState } from '../groups';
import { timekeepingOf } from './state';
import type { ActivityKind, Certificate, Modality, TimeRecord } from './types';

/** A period of calendar days (YYYY-MM-DD, inclusive). Open ends are unbounded. */
export interface Period {
  from?: string;
  to?: string;
}

const within = (day: string, p: Period) => (!p.from || day >= p.from) && (!p.to || day <= p.to);

/** The organisation's calendar day of an instant (its time zone, as for streaks). */
export function dayIn(state: StateView, tenant: string, iso: string): string {
  return dayOf(iso, tenantGame(state, tenant).settings.timezone);
}

/** A learner's time records over the period, oldest first. */
export function timeRecordsOf(
  state: StateView,
  tenant: string,
  learner: string,
  period: Period = {},
): TimeRecord[] {
  return (timekeepingOf(state, tenant).time[learner] ?? [])
    .filter((r) => within(dayIn(state, tenant, r.start), period))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * Minutes a learner attended a live session: its length, less the minutes they arrived late
 * or left early. Absent or excused learners attended none.
 */
export function attendedMinutes(session: LiveSession, record?: AttendanceRecord): number {
  if (!record || (record.status !== 'present' && record.status !== 'late')) return 0;
  const length = (Date.parse(session.end) - Date.parse(session.start)) / 60_000;
  const missed = (record.minutesLate ?? 0) + (record.minutesLeftEarly ?? 0);
  return Math.max(0, Math.round(length - missed));
}

export interface Attended {
  session: LiveSession;
  record?: AttendanceRecord;
  minutes: number;
}

/** Live sessions held over the period with a register entry for the learner. */
export function sessionsAttended(
  state: StateView,
  tenant: string,
  learner: string,
  period: Period = {},
  course?: string,
): Attended[] {
  const c = classroomOf(state, tenant);
  return Object.values(c.sessions)
    .filter(
      (s) =>
        !s.cancelled &&
        (course === undefined || s.course === course) &&
        within(dayIn(state, tenant, s.start), period) &&
        !!c.attendance[s.id]?.[learner],
    )
    .map((session) => {
      const record = c.attendance[session.id]![learner];
      return { session, record, minutes: attendedMinutes(session, record) };
    })
    .sort((a, b) => a.session.start.localeCompare(b.session.start));
}

export interface LessonTime {
  lesson: string;
  title: string;
  /** Standard duration, if the teacher set one. */
  standard?: number;
  /** Active seconds measured on the lesson over the period, labs included. */
  active: number;
  /** When it was completed, if it was within the period. */
  completed?: string;
  /** Minutes the lesson counts for: its standard duration, or else the time measured. */
  credited: number;
}

/** What a learner did in a course over a period, and the hours it is worth. */
export interface CourseTime {
  course: string;
  title: string;
  lessons: LessonTime[];
  /** Active seconds in the course's lessons and labs. */
  active: number;
  lab: number;
  /** Minutes: standard time of the lessons completed in the period. */
  standard: number;
  /** Minutes: measured time of completed lessons that have no standard duration. */
  measured: number;
  /** Minutes attended in the course's live sessions. */
  live: number;
  /** Hours actually followed, in minutes: standard + measured + live. */
  realised: number;
  /** Completed lessons without a standard duration. */
  untimed: number;
  sessions: Attended[];
  /** First and last day of activity in the period. */
  first?: string;
  last?: string;
}

const minutes = (seconds: number) => Math.round(seconds / 60);

function courseTime(
  state: StateView,
  tenant: string,
  learner: string,
  course: string,
  period: Period,
  records: TimeRecord[],
): CourseTime {
  const catalog = catalogOf(state);
  const progress = progressOf(state, tenant, learner);
  const mine = records.filter((r) => r.course === course);
  const lessonIds = catalog.courses[course]?.lessons ?? [];
  const lessons: LessonTime[] = lessonIds.map((id) => {
    const lesson = catalog.lessons[id];
    const done = progress.lessons[id];
    const completed = done && within(dayIn(state, tenant, done), period) ? done : undefined;
    const active = mine.filter((r) => r.lesson === id).reduce((n, r) => n + r.active, 0);
    const standard = lesson?.minutes;
    return {
      lesson: id,
      title: lesson?.title ?? id,
      ...(standard ? { standard } : {}),
      active,
      ...(completed ? { completed } : {}),
      credited: completed ? (standard ?? minutes(active)) : 0,
    };
  });
  const done = lessons.filter((l) => l.completed);
  const standard = done.reduce((n, l) => n + (l.standard ?? 0), 0);
  const measured = done.filter((l) => !l.standard).reduce((n, l) => n + l.credited, 0);
  const sessions = sessionsAttended(state, tenant, learner, period, course);
  const live = sessions.reduce((n, a) => n + a.minutes, 0);
  const days = [
    ...mine.map((r) => dayIn(state, tenant, r.start)),
    ...done.map((l) => dayIn(state, tenant, l.completed!)),
    ...sessions.filter((a) => a.minutes > 0).map((a) => dayIn(state, tenant, a.session.start)),
  ].sort();
  return {
    course,
    title: catalog.courses[course]?.title ?? course,
    lessons,
    active: mine.reduce((n, r) => n + r.active, 0),
    lab: mine.filter((r) => r.activity === 'lab').reduce((n, r) => n + r.active, 0),
    standard,
    measured,
    live,
    realised: standard + measured + live,
    untimed: done.filter((l) => !l.standard).length,
    sessions,
    ...(days.length ? { first: days[0], last: days.at(-1) } : {}),
  };
}

export interface LearnerTime {
  /** Active seconds by kind of activity. */
  active: Record<ActivityKind, number>;
  /** Minutes attended in live sessions, with or without a course. */
  live: number;
  /** Minutes followed: the courses' realised hours plus live sessions outside courses. */
  realised: number;
  /** Days with any recorded activity. */
  days: string[];
  courses: CourseTime[];
}

/** A learner's learning time over a period, course by course. */
export function learnerTime(
  state: StateView,
  tenant: string,
  learner: string,
  period: Period = {},
): LearnerTime {
  const records = timeRecordsOf(state, tenant, learner, period);
  const catalog = catalogOf(state);
  const progress = progressOf(state, tenant, learner);
  const sessions = sessionsAttended(state, tenant, learner, period);
  const ids = new Set<string>();
  records.forEach((r) => ids.add(r.course));
  sessions.forEach((a) => a.session.course && ids.add(a.session.course));
  for (const [lesson, at] of Object.entries(progress.lessons)) {
    const course = catalog.lessons[lesson]?.course;
    if (course && within(dayIn(state, tenant, at), period)) ids.add(course);
  }
  const courses = [...ids]
    .filter((id) => catalog.courses[id]?.tenant === tenant)
    .map((id) => courseTime(state, tenant, learner, id, period, records))
    .sort((a, b) => a.title.localeCompare(b.title));
  const outside = sessions
    .filter((a) => !a.session.course || !ids.has(a.session.course))
    .reduce((n, a) => n + a.minutes, 0);
  const active = { lesson: 0, lab: 0 };
  records.forEach((r) => (active[r.activity] += r.active));
  const days = new Set(records.map((r) => dayIn(state, tenant, r.start)));
  sessions
    .filter((a) => a.minutes > 0)
    .forEach((a) => days.add(dayIn(state, tenant, a.session.start)));
  courses.forEach((c) =>
    c.lessons.forEach((l) => l.completed && days.add(dayIn(state, tenant, l.completed))),
  );
  return {
    active,
    live: sessions.reduce((n, a) => n + a.minutes, 0),
    realised: courses.reduce((n, c) => n + c.realised, 0) + outside,
    days: [...days].sort(),
    courses,
  };
}

const modalityFrom = (attended: Attended[], selfPaced: boolean): Modality => {
  const present = attended.filter((a) => a.minutes > 0);
  const inPerson = present.some((a) => a.session.meeting.kind === 'none');
  const distance = selfPaced || present.some((a) => a.session.meeting.kind !== 'none');
  return inPerson && distance ? 'mixed' : inPerson ? 'inPerson' : 'distance';
};

/**
 * How the course was followed: at a distance (self-paced, or live online), in person
 * (sessions in a room), or both.
 */
export function modalityOf(time: CourseTime): Modality {
  return modalityFrom(time.sessions, time.active > 0 || time.standard + time.measured > 0);
}

/** What a training of several courses or sessions is worth, for one certificate. */
export interface TrainingTime {
  title: string;
  /** The courses it counts, with their time */
  courses: CourseTime[];
  /** Live sessions it counts */
  sessions: Attended[];
  /** Minutes actually followed */
  realised: number;
  first?: string;
  last?: string;
  modality: Modality;
}

const span = (days: (string | undefined)[]) => {
  const sorted = days.filter((d): d is string => !!d).sort();
  return sorted.length ? { first: sorted[0], last: sorted.at(-1) } : {};
};

/** A training path followed over a period: every course it points at. */
export function pathTime(
  state: StateView,
  tenant: string,
  learner: string,
  pathId: string,
  period: Period = {},
): TrainingTime | undefined {
  const catalog = catalogOf(state);
  const path = catalog.paths[pathId];
  if (!path || path.tenant !== tenant) return undefined;
  const records = timeRecordsOf(state, tenant, learner, period);
  const courses = path.courses
    .filter((id) => catalog.courses[id]?.tenant === tenant)
    .map((id) => courseTime(state, tenant, learner, id, period, records));
  return {
    title: path.title,
    courses,
    sessions: courses.flatMap((c) => c.sessions),
    realised: courses.reduce((n, c) => n + c.realised, 0),
    ...span(courses.flatMap((c) => [c.first, c.last])),
    modality: modalityFrom(
      courses.flatMap((c) => c.sessions),
      courses.some((c) => c.active > 0 || c.standard + c.measured > 0),
    ),
  };
}

/**
 * A group's training over a period, often a few days: the group's live sessions the
 * learner attended, and the self-paced work done meanwhile in the courses those sessions
 * belong to. Other groups' sessions of the same courses don't count.
 */
export function groupTrainingTime(
  state: StateView,
  tenant: string,
  learner: string,
  groupId: string,
  period: Period = {},
): TrainingTime | undefined {
  const group = groupsState(state).groups[groupId];
  if (!group || group.tenant !== tenant) return undefined;
  const sessions = sessionsAttended(state, tenant, learner, period).filter((a) =>
    a.session.groups.includes(groupId),
  );
  const records = timeRecordsOf(state, tenant, learner, period);
  const ids = [...new Set(sessions.flatMap((a) => a.session.course ?? []))];
  const courses = ids
    .filter((id) => catalogOf(state).courses[id]?.tenant === tenant)
    .map((id) => courseTime(state, tenant, learner, id, period, records));
  const selfPaced = courses.reduce((n, c) => n + c.standard + c.measured, 0);
  const attended = sessions.filter((a) => a.minutes > 0);
  return {
    title: group.name,
    courses,
    sessions,
    realised: selfPaced + sessions.reduce((n, a) => n + a.minutes, 0),
    ...span([
      ...attended.map((a) => dayIn(state, tenant, a.session.start)),
      ...courses.flatMap((c) =>
        c.lessons.flatMap((l) => (l.completed ? [dayIn(state, tenant, l.completed)] : [])),
      ),
    ]),
    modality: modalityFrom(sessions, selfPaced > 0),
  };
}

/** Certificates issued to a learner, newest first. */
export function certificatesOf(state: StateView, tenant: string, learner: string): Certificate[] {
  return Object.values(timekeepingOf(state, tenant).certificates)
    .filter((c) => c.learner === learner)
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** Whether the organisation filled in what a certificate needs. */
export function providerReady(state: StateView, tenant: string): boolean {
  const p = timekeepingOf(state, tenant).provider;
  return !!(p.name && p.signatory);
}
