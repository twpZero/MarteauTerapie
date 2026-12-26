import { defineProjection, type StateView } from '@/core';
import { focusOf } from '../assessment';
import { classroomOf, learnersOf, SIGN_MARGIN, type LiveSession } from '../classroom';
import {
  MIN_OPINIONS,
  type CheckinState,
  type CheckinTenant,
  type Moment,
  type Opinion,
  type OpinionItem,
  type OpinionPayload,
  type OpinionWhen,
  type PlacementPayload,
} from './types';

export const CHECKIN = 'checkin';
const EMPTY: CheckinTenant = { placements: {}, opinions: {} };
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Sessions of the same people this close make one training: questions are asked once. */
const TRAINING_DAYS = 30;
/** How long the questions of the end stay open. */
const END_DAYS = 14;
/** The second opinion: three months later, for three months. */
const LATER_DAYS = { from: 90, to: 180 };

export const checkinOf = (state: StateView, tenant: string): CheckinTenant =>
  state.get<CheckinState>(CHECKIN).tenants[tenant] ?? EMPTY;

export const checkinProjection = defineProjection<CheckinState>({
  name: CHECKIN,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const field =
      e.type === 'checkin.skills.placed'
        ? 'placements'
        : e.type === 'checkin.opinion.given'
          ? 'opinions'
          : undefined;
    if (!field) return s;
    const { tenant } = e.context;
    const t = s.tenants[tenant] ?? EMPTY;
    const session: Record<string, object> = t[field][e.object.id] ?? {};
    const p = e.payload as PlacementPayload | OpinionPayload;
    const key = 'moment' in p ? p.moment : p.when;
    return {
      tenants: {
        ...s.tenants,
        [tenant]: {
          ...t,
          [field]: {
            ...t[field],
            [e.object.id]: {
              ...session,
              [e.actor]: { ...session[e.actor], [key]: { ...p, at: e.time } },
            },
          },
        },
      },
    };
  },
});

/** Other sessions of the same training for a learner: a shared group, or invited by name. */
function sameTraining(state: StateView, session: LiveSession, learner: string): LiveSession[] {
  const start = Date.parse(session.start);
  const named = (s: LiveSession) => !!s.learners?.includes(learner);
  return Object.values(classroomOf(state, session.tenant).sessions).filter(
    (s) =>
      s.id !== session.id &&
      !s.cancelled &&
      Math.abs(Date.parse(s.start) - start) <= TRAINING_DAYS * DAY &&
      (s.groups.some((g) => session.groups.includes(g)) || (named(s) && named(session))) &&
      learnersOf(state, s).includes(learner),
  );
}

export interface Questions {
  /** Skills to place oneself on */
  place?: { moment: Moment; skills: string[] };
  opinion?: OpinionWhen;
}

/**
 * What to ask a learner about a session now. Someone in a three-day training places
 * themselves once at the start and once at the end, and gives one opinion.
 */
export function questionsFor(
  state: StateView,
  session: LiveSession,
  learner: string,
  now: number,
): Questions {
  if (session.cancelled || !learnersOf(state, session).includes(learner)) return {};
  const start = Date.parse(session.start);
  const end = Date.parse(session.end);
  if (now < start - SIGN_MARGIN || now > end + LATER_DAYS.to * DAY) return {};
  const { placements, opinions } = checkinOf(state, session.tenant);
  const others = sameTraining(state, session, learner);
  const later = others.filter((s) => s.start > session.start);
  const placed = (s: LiveSession, moment: Moment) =>
    Object.keys(placements[s.id]?.[learner]?.[moment]?.ratings ?? {});
  const said = opinions[session.id]?.[learner];
  const status = classroomOf(state, session.tenant).attendance[session.id]?.[learner]?.status;
  if (status === 'absent' || status === 'excused') return {};

  const focus = focusOf(state, session.tenant, session);
  const middle = (start + end) / 2;
  if (now < middle) {
    if (placements[session.id]?.[learner]?.before) return {};
    const known = new Set(others.flatMap((s) => placed(s, 'before')));
    const skills = focus.filter((id) => !known.has(id));
    return skills.length ? { place: { moment: 'before', skills } } : {};
  }
  if (now >= end + LATER_DAYS.from * DAY)
    return later.length || said?.later ? {} : { opinion: 'later' };
  if (now > end + END_DAYS * DAY || now < Math.max(middle, end - 30 * MINUTE)) return {};
  const next = new Set(later.flatMap((s) => focusOf(state, session.tenant, s)));
  const skills = placements[session.id]?.[learner]?.after
    ? []
    : focus.filter((id) => !next.has(id));
  return {
    ...(skills.length ? { place: { moment: 'after' as const, skills } } : {}),
    ...(later.length || said?.end ? {} : { opinion: 'end' as const }),
  };
}

export interface SelfView {
  before?: number;
  after?: number;
}

/** How a learner placed themselves over sessions: the first time before, the last time after. */
export function selfViews(
  state: StateView,
  tenant: string,
  learner: string,
  sessions: string[],
): Record<string, SelfView> {
  const { placements } = checkinOf(state, tenant);
  const said = sessions.flatMap((id) => Object.values(placements[id]?.[learner] ?? {}));
  const views: Record<string, SelfView> = {};
  for (const p of said.sort((a, b) => a.at.localeCompare(b.at)))
    for (const [id, rating] of Object.entries(p.ratings))
      if (p.moment === 'after' || views[id]?.before === undefined)
        views[id] = { ...views[id], [p.moment]: rating };
  return views;
}

export interface OpinionSummary {
  answers: (Opinion & { learner: string })[];
  /** Averages from 1 to 5, once enough people answered */
  averages?: Partial<Record<OpinionItem, number>>;
}

export function opinionsOf(
  state: StateView,
  tenant: string,
  sessions: string[],
  when: OpinionWhen,
): OpinionSummary {
  const { opinions } = checkinOf(state, tenant);
  const answers = sessions.flatMap((id) =>
    Object.entries(opinions[id] ?? {}).flatMap(([learner, o]) => {
      const said = o[when];
      return said ? [{ ...said, learner }] : [];
    }),
  );
  if (answers.length < MIN_OPINIONS) return { answers };
  const byItem: Partial<Record<OpinionItem, number[]>> = {};
  for (const a of answers)
    for (const [item, score] of Object.entries(a.scores) as [OpinionItem, number][])
      (byItem[item] ??= []).push(score);
  return {
    answers,
    averages: Object.fromEntries(
      Object.entries(byItem)
        .filter(([, all]) => all.length >= MIN_OPINIONS)
        .map(([item, all]) => [item, all.reduce((a, b) => a + b, 0) / all.length]),
    ),
  };
}
