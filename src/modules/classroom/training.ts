import type { StateView } from '@/core';
import { classroomOf, learnersOf } from './state';
import type { Departure, LiveSession } from './types';

/** Two sessions of a training are never further apart than this. */
export const TRAINING_GAP_DAYS = 30;
const DAY = 86_400_000;

const linked = (a: LiveSession, b: LiveSession) =>
  a.follows === b.id || b.follows === a.id || (!!a.follows && a.follows === b.follows);

/** The same people: a group in common, or someone invited by name to both, or a follow-up. */
export const samePeople = (a: LiveSession, b: LiveSession): boolean =>
  linked(a, b) ||
  (a.groups.length || b.groups.length
    ? a.groups.some((g) => b.groups.includes(g))
    : (a.learners ?? []).some((u) => b.learners?.includes(u)));

export const near = (a: LiveSession, b: LiveSession): boolean =>
  Math.abs(Date.parse(a.start) - Date.parse(b.start)) <= TRAINING_GAP_DAYS * DAY;

/**
 * The sessions among `all` that make one training with this one: the same people, never more
 * than 30 days from the previous one, with its catch-ups and one-to-ones.
 */
export function trainingOf(all: readonly LiveSession[], session: LiveSession): LiveSession[] {
  // A catch-up only names who missed the day: the training is the one it completes
  let base = session;
  for (let up = 0; base.follows && up < 5; up++) {
    const before = all.find((s) => s.id === base.follows);
    if (!before) break;
    base = before;
  }
  const found = [session];
  let left = all.filter((s) => s.id !== session.id && !s.cancelled);
  for (let i = 0; i < found.length; i++) {
    const from = found[i]!;
    const next = left.filter((s) => near(from, s) && (samePeople(base, s) || linked(from, s)));
    found.push(...next);
    left = left.filter((s) => !next.includes(s));
  }
  return found.sort((a, b) => a.start.localeCompare(b.start));
}

/** The day a session starts, where it was planned. */
const dayOf = ({ start, zone }: LiveSession) =>
  // The Swedish format is YYYY-MM-DD
  new Intl.DateTimeFormat('sv-SE', { timeZone: zone ?? 'UTC' }).format(new Date(start));

/** When someone left the training a session belongs to, if they did. */
export function departureOf(
  state: StateView,
  session: LiveSession,
  learner: string,
): (Departure & { session: string }) | undefined {
  const { left, sessions } = classroomOf(state, session.tenant);
  const noted = Object.keys(left).filter((id) => left[id]?.[learner]);
  if (!noted.length) return undefined;
  return trainingOf(Object.values(sessions), session)
    .filter((s) => noted.includes(s.id))
    .map((s) => ({ ...left[s.id]![learner]!, session: s.id }))
    .sort((a, b) => a.on.localeCompare(b.on))[0];
}

/** Learners to expect at a session: those who left its training before aren't. */
export function expectedAt(state: StateView, session: LiveSession): string[] {
  const { attendance } = classroomOf(state, session.tenant);
  return learnersOf(state, session).filter((u) => {
    if (attendance[session.id]?.[u]) return true;
    const departure = departureOf(state, session, u);
    return !departure || departure.on > dayOf(session);
  });
}

/** Learners who missed a session, each with the catch-up planned for them, if any. */
export function missedBy(
  state: StateView,
  session: LiveSession,
): { learner: string; catchUp?: LiveSession }[] {
  const { attendance, sessions } = classroomOf(state, session.tenant);
  const records = attendance[session.id] ?? {};
  const catchUps = Object.values(sessions).filter(
    (s) => s.follows === session.id && s.purpose === 'catchUp' && !s.cancelled,
  );
  return learnersOf(state, session)
    .filter((u) => records[u]?.status === 'absent' || records[u]?.status === 'excused')
    .filter((u) => !departureOf(state, session, u))
    .map((learner) => {
      const catchUp = catchUps.find((s) => s.learners?.includes(learner));
      return { learner, ...(catchUp ? { catchUp } : {}) };
    });
}
