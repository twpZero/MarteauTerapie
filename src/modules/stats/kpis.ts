import type { StateView } from '@/core';
import { catalogOf, courseOf, progressOf } from '../catalog';
import {
  attendanceSummary,
  classroomOf,
  evaluationsOf,
  type AttendanceStatus,
  type AttendanceSummary,
  type LiveSession,
} from '../classroom';
import { groupsState, learnersOfGroup } from '../groups';
import { memberOf } from '../tenancy';
import { activityOf } from './activity';
import { coursesOfGroup, lessonOfSubject } from './scope';

const DAY = 24 * 60 * 60 * 1000;

/** When a learner needs attention. Data, so an organisation may tune it later. */
export const RISK = {
  /** Attendance below this rate, once enough sessions are recorded. */
  attendance: 0.75,
  minRecorded: 3,
  /** This many absences without an excuse. */
  absences: 3,
  /** No learning activity for this many days (after their first two weeks). */
  inactiveDays: 14,
  /** Average best score below this, over at least two exercises. */
  score: 0.5,
  /** Average rubric score below this. */
  evaluation: 0.5,
} as const;

export type RiskKind = 'attendance' | 'absences' | 'inactive' | 'scores' | 'evaluations';

export const mean = (xs: number[]): number | undefined =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined;

export function median(xs: number[]): number | undefined {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1]! + s[mid]!) / 2;
}

const ratio = (part: number, whole: number) => (whole > 0 ? part / whole : undefined);

// ---- one learner in one course ------------------------------------------------------

export type CourseStatus = 'notStarted' | 'inProgress' | 'completed';

export interface LearnerCourse {
  course: string;
  status: CourseStatus;
  /** Lessons completed, out of `total`. */
  done: number;
  total: number;
  startedAt?: string;
  completedAt?: string;
  /** Average best score over the course's exercises they tried, from 0 to 1. */
  score?: number;
}

/** A course's exercises, lesson by lesson. */
export function courseExercises(state: StateView, tenant: string, course: string): string[] {
  const { lessons } = catalogOf(state);
  return (courseOf(state, tenant, course)?.lessons ?? []).flatMap(
    (l) => lessons[l]?.exercises ?? [],
  );
}

export function learnerCourse(
  state: StateView,
  tenant: string,
  learner: string,
  course: string,
): LearnerCourse {
  const c = courseOf(state, tenant, course);
  const p = progressOf(state, tenant, learner);
  const lessons = new Set(c?.lessons ?? []);
  const touched = activityOf(state, tenant, learner).touched;
  const starts = Object.entries(touched)
    .filter(([id]) => lessons.has(lessonOfSubject(state, id)))
    .map(([, at]) => at)
    .sort();
  const tried = courseExercises(state, tenant, course)
    .map((x) => p.exercises[x])
    .filter((x) => !!x && (x.attempts > 0 || x.passed));
  const done = c ? c.lessons.filter((l) => p.lessons[l]).length : 0;
  const completedAt = p.courses[course];
  const startedAt = starts[0] ?? completedAt;
  const score = mean(tried.map((x) => x!.best));
  return {
    course,
    status: completedAt ? 'completed' : startedAt || done > 0 ? 'inProgress' : 'notStarted',
    done,
    total: c?.lessons.length ?? 0,
    ...(startedAt ? { startedAt } : {}),
    ...(completedAt ? { completedAt } : {}),
    ...(score !== undefined ? { score } : {}),
  };
}

// ---- one course, over a set of learners ---------------------------------------------

export interface LessonFunnel {
  lesson: string;
  title: string;
  /** Learners who opened an exercise of the lesson or completed it. */
  reached: number;
  completed: number;
}

export interface ExerciseStats {
  exercise: string;
  title: string;
  lesson: string;
  attempted: number;
  passed: number;
  passRate?: number;
  averageAttempts?: number;
  averageBest?: number;
}

export interface CourseStats {
  course: string;
  learners: number;
  started: number;
  completed: number;
  completionRate?: number;
  /** Median days from first activity to completion. */
  medianDays?: number;
  averageScore?: number;
  medianScore?: number;
  lessons: LessonFunnel[];
  exercises: ExerciseStats[];
  rows: (LearnerCourse & { learner: string })[];
}

export function courseStats(
  state: StateView,
  tenant: string,
  course: string,
  learners: string[],
): CourseStats {
  const catalog = catalogOf(state);
  const c = courseOf(state, tenant, course);
  const rows = learners.map((learner) => ({
    learner,
    ...learnerCourse(state, tenant, learner, course),
  }));
  const progress = learners.map((u) => progressOf(state, tenant, u));
  const touched = learners.map((u) => activityOf(state, tenant, u).touched);
  const lessons: LessonFunnel[] = (c?.lessons ?? []).map((id) => {
    const exercises = new Set(catalog.lessons[id]?.exercises ?? []);
    let reached = 0;
    let completed = 0;
    learners.forEach((_, i) => {
      const done = !!progress[i]!.lessons[id];
      if (done) completed += 1;
      if (done || touched[i]![id] || Object.keys(touched[i]!).some((x) => exercises.has(x)))
        reached += 1;
    });
    return { lesson: id, title: catalog.lessons[id]?.title ?? id, reached, completed };
  });
  const exercises: ExerciseStats[] = courseExercises(state, tenant, course).map((id) => {
    const tries = progress.map((p) => p.exercises[id]).filter((x) => !!x);
    const passed = tries.filter((x) => x!.passed).length;
    const attempts = tries.filter((x) => x!.attempts > 0).map((x) => x!.attempts);
    const passRate = ratio(passed, tries.length);
    const averageAttempts = mean(attempts);
    const averageBest = mean(tries.map((x) => x!.best));
    return {
      exercise: id,
      title: catalog.exercises[id]?.title ?? id,
      lesson: catalog.exercises[id]?.lesson ?? '',
      attempted: tries.length,
      passed,
      ...(passRate !== undefined ? { passRate } : {}),
      ...(averageAttempts !== undefined ? { averageAttempts } : {}),
      ...(averageBest !== undefined ? { averageBest } : {}),
    };
  });
  const completed = rows.filter((r) => r.status === 'completed');
  const durations = completed
    .filter((r) => r.startedAt && r.completedAt)
    .map((r) => (Date.parse(r.completedAt!) - Date.parse(r.startedAt!)) / DAY);
  const scores = rows.filter((r) => r.score !== undefined).map((r) => r.score!);
  return {
    course,
    learners: learners.length,
    started: rows.filter((r) => r.status !== 'notStarted').length,
    completed: completed.length,
    ...optional('completionRate', ratio(completed.length, learners.length)),
    ...optional('medianDays', median(durations)),
    ...optional('averageScore', mean(scores)),
    ...optional('medianScore', median(scores)),
    lessons,
    exercises,
    rows,
  };
}

function optional<K extends string>(key: K, value: number | undefined) {
  return (value === undefined ? {} : { [key]: value }) as Partial<Record<K, number>>;
}

// ---- one learner ------------------------------------------------------------------

export interface LearnerStats {
  learner: string;
  attendance: AttendanceSummary;
  lastActive?: string;
  /** Days with learning activity in the last 30 days. */
  activeDays: number;
  courses: LearnerCourse[];
  /** Average best score over every exercise tried in these courses. */
  averageScore?: number;
  /** Average rubric score of their evaluations. */
  evaluation?: number;
  evaluations: number;
  risks: RiskKind[];
}

export interface LearnerOptions {
  /** Count attendance at these sessions only. */
  sessions?: string[];
  courses: string[];
}

export function learnerStats(
  state: StateView,
  tenant: string,
  learner: string,
  now: Date,
  { sessions, courses }: LearnerOptions,
): LearnerStats {
  const activity = activityOf(state, tenant, learner);
  const since = new Date(now.getTime() - 30 * DAY).toISOString().slice(0, 10);
  const p = progressOf(state, tenant, learner);
  const exercises = new Set(courses.flatMap((c) => courseExercises(state, tenant, c)));
  const bests = Object.entries(p.exercises)
    .filter(([id, x]) => exercises.has(id) && (x.attempts > 0 || x.passed))
    .map(([, x]) => x.best);
  const evaluations = evaluationsOf(state, tenant, learner).filter(
    (e) => !sessions || !e.session || sessions.includes(e.session),
  );
  const stats: LearnerStats = {
    learner,
    attendance: attendanceSummary(state, tenant, learner, sessions),
    ...(activity.last ? { lastActive: activity.last } : {}),
    activeDays: activity.days.filter((d) => d >= since).length,
    courses: courses.map((c) => learnerCourse(state, tenant, learner, c)),
    ...optional('averageScore', mean(bests)),
    ...optional('evaluation', mean(evaluations.map((e) => e.score))),
    evaluations: evaluations.length,
    risks: [],
  };
  stats.risks = risksOf(state, tenant, stats, now, bests.length);
  return stats;
}

function risksOf(
  state: StateView,
  tenant: string,
  s: LearnerStats,
  now: Date,
  tried: number,
): RiskKind[] {
  const risks: RiskKind[] = [];
  if (s.attendance.recorded >= RISK.minRecorded && s.attendance.rate < RISK.attendance)
    risks.push('attendance');
  if (s.attendance.counts.absent >= RISK.absences) risks.push('absences');
  const joined = memberOf(state, tenant, s.learner)?.joinedAt;
  const quietSince = s.lastActive ?? joined;
  const settled = joined && now.getTime() - Date.parse(joined) > RISK.inactiveDays * DAY;
  if (settled && quietSince && now.getTime() - Date.parse(quietSince) > RISK.inactiveDays * DAY)
    risks.push('inactive');
  if (tried >= 2 && (s.averageScore ?? 1) < RISK.score) risks.push('scores');
  if (s.evaluation !== undefined && s.evaluation < RISK.evaluation) risks.push('evaluations');
  return risks;
}

// ---- sessions -----------------------------------------------------------------------

export interface SessionAttendance {
  session: LiveSession;
  counts: Record<AttendanceStatus, number>;
  recorded: number;
  expected: number;
  rate?: number;
}

/** Sessions of a group that have started, cancelled ones aside, latest first. */
export function pastSessionsOfGroup(
  state: StateView,
  tenant: string,
  group: string,
  now: Date,
): LiveSession[] {
  const at = now.toISOString();
  return Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled && s.groups.includes(group) && s.start <= at)
    .sort((a, b) => b.start.localeCompare(a.start));
}

export function sessionAttendance(
  state: StateView,
  tenant: string,
  session: LiveSession,
  learners: string[],
): SessionAttendance {
  const records = classroomOf(state, tenant).attendance[session.id] ?? {};
  const counts: Record<AttendanceStatus, number> = { present: 0, late: 0, absent: 0, excused: 0 };
  learners.forEach((u) => {
    const r = records[u];
    if (r) counts[r.status] += 1;
  });
  const recorded = counts.present + counts.late + counts.absent + counts.excused;
  return {
    session,
    counts,
    recorded,
    expected: learners.length,
    ...optional('rate', ratio(counts.present + counts.late, recorded)),
  };
}

// ---- groups of learners -------------------------------------------------------------

export interface Summary {
  learners: number;
  /** Learners with activity in the last 7 and 30 days. */
  active7: number;
  active30: number;
  attendanceRate?: number;
  absences: number;
  lates: number;
  /** Courses completed over learner-course pairs. */
  completionRate?: number;
  averageScore?: number;
  evaluation?: number;
  atRisk: number;
}

export function summarize(learners: LearnerStats[], now: Date): Summary {
  const within = (days: number) => {
    const since = new Date(now.getTime() - days * DAY).toISOString();
    return learners.filter((l) => l.lastActive && l.lastActive >= since).length;
  };
  const sum = (f: (l: LearnerStats) => number) => learners.reduce((a, l) => a + f(l), 0);
  const attended = sum((l) => l.attendance.counts.present + l.attendance.counts.late);
  const recorded = sum((l) => l.attendance.recorded);
  const pairs = sum((l) => l.courses.length);
  const completed = sum((l) => l.courses.filter((c) => c.status === 'completed').length);
  return {
    learners: learners.length,
    active7: within(7),
    active30: within(30),
    ...optional('attendanceRate', ratio(attended, recorded)),
    absences: sum((l) => l.attendance.counts.absent),
    lates: sum((l) => l.attendance.counts.late),
    ...optional('completionRate', ratio(completed, pairs)),
    ...optional(
      'averageScore',
      mean(learners.filter((l) => l.averageScore !== undefined).map((l) => l.averageScore!)),
    ),
    ...optional(
      'evaluation',
      mean(learners.filter((l) => l.evaluation !== undefined).map((l) => l.evaluation!)),
    ),
    atRisk: learners.filter((l) => l.risks.length > 0).length,
  };
}

export interface GroupStats {
  group: string;
  courses: string[];
  sessions: SessionAttendance[];
  learners: LearnerStats[];
  summary: Summary;
}

export function groupStats(
  state: StateView,
  tenant: string,
  group: string,
  now: Date,
): GroupStats | undefined {
  const g = groupsState(state).groups[group];
  if (!g || g.tenant !== tenant) return undefined;
  const learners = learnersOfGroup(g);
  const courses = coursesOfGroup(state, tenant, group);
  const past = pastSessionsOfGroup(state, tenant, group, now);
  const sessions = past.map((s) => s.id);
  const rows = learners.map((u) => learnerStats(state, tenant, u, now, { sessions, courses }));
  return {
    group,
    courses,
    sessions: past.map((s) => sessionAttendance(state, tenant, s, learners)),
    learners: rows,
    summary: summarize(rows, now),
  };
}

/** Learners active each day, for the last `days` days, oldest first. */
export function activityByDay(
  state: StateView,
  tenant: string,
  learners: string[],
  now: Date,
  days = 30,
): { day: string; active: number }[] {
  const out = Array.from({ length: days }, (_, i) => ({
    day: new Date(now.getTime() - (days - 1 - i) * DAY).toISOString().slice(0, 10),
    active: 0,
  }));
  const index = new Map(out.map((d, i) => [d.day, i]));
  for (const u of learners) {
    for (const d of activityOf(state, tenant, u).days) {
      const i = index.get(d);
      if (i !== undefined) out[i]!.active += 1;
    }
  }
  return out;
}
