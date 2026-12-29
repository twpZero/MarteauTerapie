import type { StateView } from '@/core';
import { catalogOf } from '../catalog';
import { checkinOf, opinionQuestionsOpen } from '../checkin';
import {
  classroomOf,
  departureOf,
  expectedAt,
  missedBy,
  signInSheet,
  type LiveSession,
} from '../classroom';
import { sessionsAttended } from './queries';
import { isAssessed, trainingResults } from './results';
import { timekeepingOf } from './state';
import { certificateParts, trainingPeople, trainingTime, type TrainingContent } from './trainings';

/** What a training leaves behind, in the order it happens. */
export const PIECES = {
  before: ['aims', 'programme', 'joining', 'placement'],
  during: ['register', 'sheets', 'online', 'followUp'],
  after: ['results', 'opinions', 'laterOpinions', 'certificates'],
} as const;
export type FilePhase = keyof typeof PIECES;
export type PieceId = (typeof PIECES)[FilePhase][number];

export interface Piece {
  id: PieceId;
  phase: FilePhase;
  /** How much of it exists, out of what this training calls for: nothing when `of` is 0. */
  done: number;
  of: number;
  /** Who or which sessions are missing */
  people: string[];
  sessions: string[];
}

export interface TrainingFile {
  sessions: LiveSession[];
  people: string[];
  pieces: Piece[];
}

/** The evidence a training holds so far, and what is missing from it. */
export function trainingFile(
  state: StateView,
  tenant: string,
  content: TrainingContent,
  now: number,
): TrainingFile {
  const room = classroomOf(state, tenant);
  const sessions = content.sessions
    .flatMap((id) => room.sessions[id] ?? [])
    .filter((s) => !s.cancelled)
    .sort((a, b) => a.start.localeCompare(b.start));
  const held = sessions.filter((s) => Date.parse(s.end) <= now);
  const people = trainingPeople(state, tenant, content);
  const stayed = people.filter((u) => !sessions.some((s) => departureOf(state, s, u)));
  // Someone who came to nothing has nothing to say or show
  const came = people.filter(
    (u) =>
      sessions.length === 0 ||
      sessionsAttended(state, tenant, u).some(
        (a) => a.minutes > 0 && content.sessions.includes(a.session.id),
      ),
  );
  const { placements, opinions } = checkinOf(state, tenant);
  const catalog = catalogOf(state);
  const results = new Map(
    came.map((u) => [u, trainingResults(state, tenant, u, content, (id) => id)]),
  );
  const aims = trainingResults(state, tenant, '', content, (id) => id).skills.length > 0;

  const phaseOf = Object.fromEntries(
    Object.entries(PIECES).flatMap(([phase, ids]) => ids.map((id) => [id, phase])),
  ) as Record<PieceId, FilePhase>;
  const pieces: Piece[] = [];
  const add = (id: PieceId, done: number, of: number, missing: Partial<Piece> = {}) =>
    pieces.push({ id, phase: phaseOf[id], done, of, people: [], sessions: [], ...missing });
  const perPerson = (id: PieceId, who: string[], has: (u: string) => boolean) => {
    const missing = who.filter((u) => !has(u));
    add(id, who.length - missing.length, who.length, { people: missing });
  };
  const perSession = (id: PieceId, all: LiveSession[], has: (s: LiveSession) => boolean) => {
    const missing = all.filter((s) => !has(s));
    add(id, all.length - missing.length, all.length, { sessions: missing.map((s) => s.id) });
  };

  add('aims', aims ? 1 : 0, 1, aims ? {} : { sessions: sessions.slice(0, 1).map((s) => s.id) });
  const described = (s: LiveSession) =>
    !!s.description || !!s.focus?.length || !!(s.course && catalog.courses[s.course]);
  if (sessions.length) perSession('programme', sessions, described);
  else add('programme', content.courses.length, content.courses.length);
  // Where to go, and whom to ask for an adapted training: the app doesn't send it
  const { accessibility } = timekeepingOf(state, tenant).provider;
  perSession(
    'joining',
    sessions.filter((s) => s.purpose !== 'reflection'),
    (s) => !!accessibility && (!!s.location || s.meeting.kind !== 'none'),
  );
  const placed = (u: string) => sessions.some((s) => !!placements[s.id]?.[u]?.before);
  perPerson('placement', sessions.length && aims ? came : [], placed);

  perSession('register', held, (s) =>
    expectedAt(state, s).every((u) => !!room.attendance[s.id]?.[u]),
  );
  perSession('sheets', held, (s) => {
    const sheet = signInSheet(state, s, now);
    return (
      sheet.used &&
      !sheet.rows.some((r) => r.problem) &&
      Object.keys(sheet.trainers).some((u) => sheet.trainers[u])
    );
  });
  perPerson('online', content.courses.length ? stayed : [], (u) =>
    trainingTime(state, tenant, u, { ...content, sessions: [] }).courses.some((c) => c.minutes > 0),
  );
  const missed = held.flatMap((s) => missedBy(state, s).map((m) => ({ ...m, session: s.id })));
  const alone = missed.filter((m) => !m.catchUp);
  add('followUp', missed.length - alone.length, missed.length, {
    people: [...new Set(alone.map((m) => m.learner))],
    sessions: [...new Set(alone.map((m) => m.session))],
  });

  perPerson('results', held.length || !sessions.length ? came : [], (u) => {
    const r = results.get(u)!;
    return isAssessed({
      ...r,
      checks: r.checks.filter((c) => 'score' in c || c.passed > 0),
    });
  });
  const said = (when: 'end' | 'later') => (u: string) =>
    sessions.some((s) => !!opinions[s.id]?.[u]?.[when]);
  const last = held.length === sessions.length ? held.at(-1) : undefined;
  const asked = stayed.filter((u) => came.includes(u));
  perPerson('opinions', last ? asked : [], said('end'));
  perPerson(
    'laterOpinions',
    last && opinionQuestionsOpen(last, now).later ? asked : [],
    said('later'),
  );
  const parts = people.map((u) => ({
    learner: u,
    part: certificateParts(state, tenant, u, content)[0]!,
  }));
  const due = parts.filter(({ part }) => part.signed || part.time.realised > 0);
  perPerson(
    'certificates',
    last || !sessions.length ? due.map((p) => p.learner) : [],
    (u) => !!due.find((p) => p.learner === u)?.part.signed,
  );
  return { sessions, people, pieces };
}
