import type { Locale, StateView } from '@/core';
import { translationsToFinish } from '@/modules/catalog';
import { assessmentOf, focusOf } from '@/modules/assessment';
import { questionsFor, type OpinionWhen } from '@/modules/checkin';
import { canRunSession, classroomOf, expectedAt, type LiveSession } from '@/modules/classroom';
import { pendingRequests } from '@/modules/credentials';
import { requestsToAnswer, type FeedbackRequest } from '@/modules/feedback';
import { currentMemberKey, keepsRecords, keyringOf } from '@/modules/keyring';
import { can, tenancyOf } from '@/modules/tenancy';
import { taughtBetween } from '@/modules/stats';
import {
  quietLearners,
  renewalsDue,
  requestsBy,
  requestsToSign,
  type Certificate,
  type CertificateRequest,
  type QuietLearner,
  type Renewal,
} from '@/modules/timekeeping';
import {
  activeTrainer,
  activeTrainers,
  coachesOf,
  coachingDue,
  currentGrade,
  eligibleGrade,
  levelsOf,
  mayValidate,
  starProfile,
  trainersOf,
  localDay,
  mondayOf,
  weekSpan,
  weekToLog,
} from '@/modules/trainers';

/** Sessions this far back still ask for their register and ratings. */
export const LOOKBACK_DAYS = 14;
const DAY = 86_400_000;

/** Something that waits for this person, with what is needed to act on it. */
export type InboxItem =
  | { kind: 'register'; session: LiveSession; marked: number; expected: number }
  | { kind: 'ratings'; session: LiveSession; focus: number }
  | { kind: 'startsToday'; session: LiveSession }
  | { kind: 'feedback'; request: FeedbackRequest }
  | { kind: 'translation'; to: string; title: string; locale: Locale; left: number }
  | { kind: 'certificates'; request: CertificateRequest; count: number }
  | { kind: 'returned'; request: CertificateRequest }
  | { kind: 'opinion'; session: LiveSession; when: OpinionWhen }
  | ({ kind: 'quiet' } & QuietLearner)
  | ({ kind: 'renewals' } & Renewal)
  | { kind: 'renewMine'; certificate: Certificate; title: string; until: string }
  | { kind: 'credentials'; count: number }
  | { kind: 'badges'; trainer: string; badges: string[] }
  | { kind: 'grade'; trainer: string; grade: number }
  | { kind: 'keys'; learners: string[] }
  | { kind: 'logbook'; week: string; sessions: number; hours: number }
  | { kind: 'quietLog'; trainer: string; lastWeek?: string }
  | { kind: 'uncoached'; trainers: string[] }
  | { kind: 'observe'; trainer: string; last?: string; session?: LiveSession };

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

function sessionItems(state: StateView, tenant: string, user: string, now: number): InboxItem[] {
  const items: InboxItem[] = [];
  const ratings = assessmentOf(state, tenant).ratings;
  const sessions = Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled && canRunSession(state, tenant, user, s))
    .sort((a, b) => a.start.localeCompare(b.start));
  for (const s of sessions) {
    const start = Date.parse(s.start);
    if (start > now) {
      if (sameDay(new Date(start), new Date(now))) items.push({ kind: 'startsToday', session: s });
      continue;
    }
    if (start < now - LOOKBACK_DAYS * DAY) continue;
    const learners = expectedAt(state, s);
    if (learners.length === 0) continue;
    const attendance = classroomOf(state, tenant).attendance[s.id] ?? {};
    const marked = learners.filter((u) => attendance[u]).length;
    if (marked < learners.length) {
      items.push({ kind: 'register', session: s, marked, expected: learners.length });
    }
    const focus = focusOf(state, tenant, s);
    const rated = Object.values(ratings[s.id] ?? {}).some((byItem) =>
      Object.values(byItem).some((r) => r.rating > 0),
    );
    if (Date.parse(s.end) <= now && focus.length > 0 && !rated) {
      items.push({ kind: 'ratings', session: s, focus: focus.length });
    }
  }
  return items;
}

/** What a learner is asked once a session is over: where they stand and what they thought. */
function opinionItems(state: StateView, tenant: string, user: string, now: number): InboxItem[] {
  return Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => Date.parse(s.end) <= now)
    .sort((a, b) => a.end.localeCompare(b.end))
    .flatMap((session) => {
      const { opinion } = questionsFor(state, session, user, now);
      return opinion ? [{ kind: 'opinion' as const, session, when: opinion }] : [];
    });
}

/** Trainings to do again: one's own, and those of the people one trains. */
function renewalItems(state: StateView, tenant: string, user: string, now: number): InboxItem[] {
  const { sessions } = classroomOf(state, tenant);
  const plans = can(state, tenant, user, 'sessions.manage');
  const all = can(state, tenant, user, 'time.certify');
  const ran = (c: Certificate) =>
    plans &&
    c.learner !== user &&
    (all ||
      !!c.sessions?.some((id) => sessions[id] && canRunSession(state, tenant, user, sessions[id])));
  return [
    ...renewalsDue(state, tenant, now, (c) => c.learner === user).map(({ training, people }) => ({
      kind: 'renewMine' as const,
      title: training.title,
      certificate: people[0]!.certificate,
      until: people[0]!.until,
    })),
    ...renewalsDue(state, tenant, now, ran).map((r) => ({ kind: 'renewals' as const, ...r })),
  ];
}

function trainerItems(state: StateView, tenant: string, user: string): InboxItem[] {
  const { framework } = trainersOf(state, tenant);
  if (!framework) return [];
  const items: InboxItem[] = [];
  for (const trainer of activeTrainers(state, tenant)) {
    if (trainer.id === user) continue;
    const profile = starProfile(framework, trainer);
    const levels = levelsOf(profile);
    const ready = framework.badges
      .filter(
        (b) =>
          !trainer.badges[b.id] &&
          (levels[b.skill] ?? 0) >= b.target &&
          mayValidate(state, tenant, user, trainer.id, b.validation),
      )
      .map((b) => b.id);
    if (ready.length) items.push({ kind: 'badges', trainer: trainer.id, badges: ready });
    const eligible = eligibleGrade(framework, levels);
    if (eligible > currentGrade(trainer) && can(state, tenant, user, 'trainers.manage')) {
      items.push({ kind: 'grade', trainer: trainer.id, grade: eligible });
    }
  }
  return items;
}

/**
 * For coaches: trainers whose logbook went quiet, and observations due, with the next
 * session they teach. Managers get one line for all those nobody coaches. Skipped for a
 * trainer whose private records this device can't open yet: their logbook would look empty.
 */
function coachItems(
  state: StateView,
  tenant: string,
  user: string,
  now: number,
  locked: ReadonlySet<string>,
): InboxItem[] {
  if (!trainersOf(state, tenant).framework) return [];
  const manages = can(state, tenant, user, 'trainers.manage');
  const items: InboxItem[] = [];
  const uncoached: string[] = [];
  for (const trainer of activeTrainers(state, tenant)) {
    if (trainer.id === user || locked.has(trainer.id)) continue;
    const coaches = coachesOf(state, tenant, trainer.id);
    const due = coachingDue(trainer, now);
    if (coaches.length === 0 && manages && (due.quiet || due.observe)) uncoached.push(trainer.id);
    if (!coaches.includes(user)) continue;
    if (due.quiet) items.push({ kind: 'quietLog', trainer: trainer.id, ...due.quiet });
    if (due.observe) {
      const session = Object.values(classroomOf(state, tenant).sessions)
        .filter(
          (s) =>
            !s.cancelled &&
            (s.createdBy === trainer.id || s.teachers.includes(trainer.id)) &&
            Date.parse(s.start) > now &&
            Date.parse(s.start) < now + LOOKBACK_DAYS * DAY,
        )
        .sort((a, b) => a.start.localeCompare(b.start))[0];
      items.push({
        kind: 'observe',
        trainer: trainer.id,
        ...due.observe,
        ...(session ? { session } : {}),
      });
    }
  }
  if (uncoached.length) items.push({ kind: 'uncoached', trainers: uncoached });
  return items;
}

/** Last week's logbook entry, while it's missing, with the sessions taught that week. */
function logbookItem(state: StateView, tenant: string, user: string, now: number) {
  const me = activeTrainer(state, tenant, user);
  if (!me || !trainersOf(state, tenant).framework) return undefined;
  const week = weekToLog(me, now);
  if (week === mondayOf(localDay(now))) return undefined;
  const [from, to] = weekSpan(week);
  return { kind: 'logbook' as const, week, ...taughtBetween(state, tenant, user, from, to, now) };
}

/** Learners with a device whose current key hasn't reached any of their devices yet. */
function waitingForKeys(state: StateView, tenant: string): string[] {
  const ring = keyringOf(state, tenant);
  const members = Object.keys(tenancyOf(state).tenants[tenant]?.members ?? {});
  return members
    .filter((u) => !keepsRecords(state, tenant, u))
    .filter((u) => {
      const boxes = Object.entries(ring.boxes)
        .filter(([, owner]) => owner === u)
        .map(([box]) => box);
      if (boxes.length === 0) return false;
      const key = currentMemberKey(state, tenant, u);
      return !key || !boxes.some((b) => key.shares[b]);
    })
    .sort();
}

/**
 * Everything waiting for `user` in `tenant`, most urgent first. `locked` lists trainers
 * whose private records this device holds but can't open yet.
 */
export function inboxOf(
  state: StateView,
  tenant: string,
  user: string,
  now: number,
  locked: ReadonlySet<string> = new Set(),
): InboxItem[] {
  const items: InboxItem[] = [...sessionItems(state, tenant, user, now)];
  for (const quiet of quietLearners(state, tenant, now, (s) =>
    canRunSession(state, tenant, user, s),
  ))
    items.push({ kind: 'quiet', ...quiet });
  for (const { request, answered } of requestsToAnswer(state, tenant, user)) {
    if (!answered && request.requester !== user) items.push({ kind: 'feedback', request });
  }
  items.push(...opinionItems(state, tenant, user, now));
  items.push(...renewalItems(state, tenant, user, now));
  if (can(state, tenant, user, 'time.certify')) {
    for (const { request, left } of requestsToSign(state, tenant))
      items.push({ kind: 'certificates', request, count: left.length });
  }
  for (const { request } of requestsBy(state, tenant, user))
    if (request.returned) items.push({ kind: 'returned', request });
  items.push(...trainerItems(state, tenant, user));
  const logbook = logbookItem(state, tenant, user, now);
  if (logbook) items.push(logbook);
  items.push(...coachItems(state, tenant, user, now, locked));
  for (const { item, locale, left } of translationsToFinish(state, tenant, user)) {
    const base = 'sections' in item ? '/paths' : '/courses';
    items.push({
      kind: 'translation',
      to: `${base}/${item.id}/translate`,
      title: item.title,
      locale,
      left,
    });
  }
  if (can(state, tenant, user, 'credentials.issue')) {
    const count = pendingRequests(state, tenant).length;
    if (count > 0) items.push({ kind: 'credentials', count });
  }
  if (keepsRecords(state, tenant, user)) {
    const learners = waitingForKeys(state, tenant);
    if (learners.length > 0) items.push({ kind: 'keys', learners });
  }
  return items;
}
