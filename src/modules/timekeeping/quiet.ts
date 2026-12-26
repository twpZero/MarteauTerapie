import type { StateView } from '@/core';
import { catalogOf, progressOf } from '../catalog';
import { classroomOf, departureOf, trainingOf, type LiveSession } from '../classroom';
import { timeRecordsOf } from './queries';
import { trainingPeople } from './trainings';

/** Days without working on a course before its trainer hears of it. */
export const QUIET_DAYS = 14;
/** A training whose last session is older than this no longer asks for anything. */
const OVER_DAYS = 45;
const DAY = 86_400_000;

export interface QuietLearner {
  learner: string;
  course: string;
  /** The training's latest session held: the one-to-one follows it. */
  session: LiveSession;
  /** When they last worked on the course or came to a session */
  since: string;
}

/**
 * Learners who stopped working on a course of their training: nothing for 14 days, the
 * course not finished, and nothing planned with them. A one-to-one starts the count again.
 */
export function quietLearners(
  state: StateView,
  tenant: string,
  now: number,
  runs: (session: LiveSession) => boolean,
): QuietLearner[] {
  const { sessions, attendance } = classroomOf(state, tenant);
  const all = Object.values(sessions).filter((s) => !s.cancelled);
  const seen = new Set<string>();
  const found = new Map<string, QuietLearner>();
  for (const start of all) {
    if (seen.has(start.id) || !start.course) continue;
    const training = trainingOf(all, start);
    training.forEach((s) => seen.add(s.id));
    const held = training.filter((s) => Date.parse(s.end) <= now);
    const session = held.at(-1);
    if (!session || !training.some(runs)) continue;
    if (Date.parse(training.at(-1)!.end) < now - OVER_DAYS * DAY) continue;
    const courses = [...new Set(training.flatMap((s) => s.course ?? []))];
    const ids = training.map((s) => s.id);
    for (const learner of trainingPeople(state, tenant, { sessions: ids, courses })) {
      // Any session to come with them, a one-to-one or the next day, is a chance to talk
      const invited = (s: LiveSession) =>
        trainingPeople(state, tenant, { sessions: [s.id], courses: [] }).includes(learner);
      if (training.some((s) => Date.parse(s.end) > now && invited(s))) continue;
      if (departureOf(state, session, learner)) continue;
      const progress = progressOf(state, tenant, learner);
      const course = courses.find(
        (id) => catalogOf(state).courses[id]?.lessons.length && !progress.courses[id],
      );
      if (!course) continue;
      const lessons = catalogOf(state).courses[course]!.lessons;
      const there = held.filter((s) => {
        const status = attendance[s.id]?.[learner]?.status;
        return status === 'present' || status === 'late';
      });
      const since = [
        held[0]!.end,
        ...there.map((s) => s.end),
        ...lessons.flatMap((id) => progress.lessons[id] ?? []),
        ...timeRecordsOf(state, tenant, learner).flatMap((r) =>
          r.course === course ? [r.start] : [],
        ),
      ]
        .sort()
        .at(-1)!;
      if (now - Date.parse(since) < QUIET_DAYS * DAY) continue;
      const known = found.get(learner);
      if (!known || since < known.since) found.set(learner, { learner, course, session, since });
    }
  }
  return [...found.values()].sort((a, b) => a.since.localeCompare(b.since));
}
