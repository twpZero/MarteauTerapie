import type { StateView } from '@/core';
import {
  classroomOf,
  evaluationsOf,
  learnersOf,
  type AttendanceRecord,
  type Evaluation,
  type LiveSession,
} from '../classroom';
import { groupsState, type Group } from '../groups';
import {
  courseStats,
  groupStats,
  learnerStats,
  pastSessionsOfGroup,
  summarize,
  type CourseStats,
  type LearnerStats,
  type Summary,
} from './kpis';
import {
  courseLearnersInScope,
  coursesInScope,
  learnersInScope,
  learnersOfCourse,
  type StatsScope,
} from './scope';

export interface Overview {
  learners: LearnerStats[];
  summary: Summary;
  groups: { group: Group; summary: Summary }[];
  courses: CourseStats[];
}

/** Past sessions the scope counts: all of them, or those of its groups. */
function sessionsInScope(
  state: StateView,
  tenant: string,
  scope: StatsScope,
  now: Date,
): LiveSession[] {
  if (scope.all) {
    const at = now.toISOString();
    return Object.values(classroomOf(state, tenant).sessions).filter(
      (s) => !s.cancelled && s.start <= at,
    );
  }
  const seen = new Map<string, LiveSession>();
  scope.groups.forEach((g) =>
    pastSessionsOfGroup(state, tenant, g, now).forEach((s) => seen.set(s.id, s)),
  );
  // One-to-ones and other sessions with people invited by name
  const at = now.toISOString();
  Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled && s.start <= at)
    .filter((s) => s.learners?.some((u) => scope.learners?.includes(u)))
    .forEach((s) => seen.set(s.id, s));
  return [...seen.values()];
}

/** Everything the statistics page shows for a scope. */
export function overview(state: StateView, tenant: string, scope: StatsScope, now: Date): Overview {
  const courses = coursesInScope(state, tenant, scope);
  const byCourse = new Map(
    courses.map((c) => [c, courseLearnersInScope(state, tenant, c, scope)] as const),
  );
  const sessions = scope.all
    ? undefined
    : sessionsInScope(state, tenant, scope, now).map((s) => s.id);
  const learners = learnersInScope(state, tenant, scope).map((u) =>
    learnerStats(state, tenant, u, now, {
      ...(sessions ? { sessions } : {}),
      courses: courses.filter((c) => byCourse.get(c)!.includes(u)),
    }),
  );
  const { groups } = groupsState(state);
  return {
    learners,
    summary: summarize(learners, now),
    groups: scope.groups
      .filter((id) => groups[id])
      .map((id) => ({ group: groups[id]!, summary: groupStats(state, tenant, id, now)!.summary }))
      .sort((a, b) => a.group.name.localeCompare(b.group.name)),
    courses: courses.map((c) => courseStats(state, tenant, c, byCourse.get(c)!)),
  };
}

export interface LearnerReport {
  stats: LearnerStats;
  attendance: { session: LiveSession; record?: AttendanceRecord }[];
  evaluations: Evaluation[];
}

/** One learner, as far as the scope reaches; undefined when it does not reach them. */
export function learnerReport(
  state: StateView,
  tenant: string,
  scope: StatsScope,
  learner: string,
  now: Date,
): LearnerReport | undefined {
  if (!learnersInScope(state, tenant, scope).includes(learner)) return undefined;
  const sessions = sessionsInScope(state, tenant, scope, now)
    .filter((s) => learnersOf(state, s).includes(learner))
    .sort((a, b) => b.start.localeCompare(a.start));
  const ids = sessions.map((s) => s.id);
  const courses = coursesInScope(state, tenant, scope).filter((c) =>
    learnersOfCourse(state, tenant, c).includes(learner),
  );
  const records = classroomOf(state, tenant).attendance;
  return {
    stats: learnerStats(state, tenant, learner, now, { sessions: ids, courses }),
    attendance: sessions.map((session) => {
      const record = records[session.id]?.[learner];
      return { session, ...(record ? { record } : {}) };
    }),
    evaluations: evaluationsOf(state, tenant, learner).filter(
      (e) => scope.all || !e.session || ids.includes(e.session),
    ),
  };
}
