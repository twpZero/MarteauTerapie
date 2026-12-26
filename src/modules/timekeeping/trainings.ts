import type { StateView } from '@/core';
import { catalogOf, pathDone, progressOf, stepsOf } from '../catalog';
import { classroomOf, learnersOf, type LiveSession } from '../classroom';
import { addDays } from '../gamification';
import { groupsState } from '../groups';
import { memberOf } from '../tenancy';
import {
  courseTime,
  dayIn,
  modalityFrom,
  sessionsAttended,
  timeRecordsOf,
  type Attended,
  type Period,
} from './queries';
import { inForce } from './registry';
import { timekeepingOf } from './state';
import type { Certificate, CertificatePayload, Modality } from './types';

/**
 * A training, whatever its format: any live sessions and any self-paced courses. A path,
 * a group or a single course only fills these two lists in.
 */
export interface TrainingContent {
  sessions: string[];
  courses: string[];
  /** Built around its courses: whoever worked on them followed it, whenever that was. */
  open?: boolean;
}

/** Sessions of the same people further apart than this belong to different trainings. */
export const TRAINING_GAP_DAYS = 30;
/** Finished trainings are offered for certification this long. */
export const TO_CERTIFY_DAYS = 60;
const DAY = 86_400_000;

/** What a learner followed of a training. */
export interface TrainingTime {
  /** Self-paced minutes per course: standard time of the lessons completed, else measured */
  courses: { course: string; title: string; minutes: number }[];
  /** Its live sessions with a register entry for the learner */
  sessions: Attended[];
  /** Minutes actually followed */
  realised: number;
  first?: string;
  last?: string;
  modality: Modality;
}

/**
 * The hours a learner followed. Live hours come from the training's own sessions, and
 * courses only add their self-paced work, so a session of a course never counts twice.
 * `selfPacedFrom` leaves out the work an earlier certificate already covered.
 */
export function trainingTime(
  state: StateView,
  tenant: string,
  learner: string,
  content: TrainingContent,
  period: Period = {},
  selfPacedFrom?: string,
): TrainingTime {
  const chosen = new Set(content.sessions);
  const sessions = sessionsAttended(state, tenant, learner, period).filter((a) =>
    chosen.has(a.session.id),
  );
  const alone: Period =
    selfPacedFrom && selfPacedFrom > (period.from ?? '')
      ? { ...period, from: selfPacedFrom }
      : period;
  const records = timeRecordsOf(state, tenant, learner, alone);
  const times = content.courses
    .filter((id) => catalogOf(state).courses[id]?.tenant === tenant)
    .map((id) => courseTime(state, tenant, learner, id, alone, records));
  const courses = times.map((c) => ({
    course: c.course,
    title: c.title,
    minutes: c.standard + c.measured,
  }));
  const selfPaced = courses.reduce((n, c) => n + c.minutes, 0);
  const days = [
    ...sessions.filter((a) => a.minutes > 0).map((a) => dayIn(state, tenant, a.session.start)),
    ...times.flatMap((c) =>
      c.lessons.flatMap((l) => (l.completed ? [dayIn(state, tenant, l.completed)] : [])),
    ),
    // Opening a course without finishing a lesson of it doesn't date the training
    ...records
      .filter((r) => courses.some((c) => c.course === r.course && c.minutes > 0))
      .map((r) => dayIn(state, tenant, r.start)),
  ].sort();
  return {
    courses,
    sessions,
    realised: selfPaced + sessions.reduce((n, a) => n + a.minutes, 0),
    ...(days.length ? { first: days[0]!, last: days.at(-1)! } : {}),
    modality: modalityFrom(sessions, selfPaced > 0),
  };
}

const sessionsIn = (state: StateView, tenant: string): LiveSession[] =>
  Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled)
    .sort((a, b) => a.start.localeCompare(b.start));

const has = (s: LiveSession) => s.course !== undefined;

/** Sessions with the courses they belong to. */
export function sessionsContent(
  state: StateView,
  tenant: string,
  ids: readonly string[],
): TrainingContent {
  const sessions = sessionsIn(state, tenant).filter((s) => ids.includes(s.id));
  return {
    sessions: sessions.map((s) => s.id),
    courses: [...new Set(sessions.filter(has).map((s) => s.course!))],
  };
}

/** Courses with their live sessions held so far. */
export function coursesContent(
  state: StateView,
  tenant: string,
  courses: readonly string[],
  now: number,
): TrainingContent {
  return {
    sessions: sessionsIn(state, tenant)
      .filter((s) => has(s) && courses.includes(s.course!) && Date.parse(s.end) <= now)
      .map((s) => s.id),
    courses: courses.filter((id) => catalogOf(state).courses[id]?.tenant === tenant),
    open: true,
  };
}

/** A path: its courses, and the sessions of its courses and session steps. */
export function pathTraining(
  state: StateView,
  tenant: string,
  pathId: string,
  now: number,
): TrainingContent {
  const path = catalogOf(state).paths[pathId];
  if (!path || path.tenant !== tenant) return { sessions: [], courses: [] };
  const live = stepsOf(path).flatMap((st) => (st.kind === 'session' ? [st.ref] : []));
  return {
    sessions: coursesContent(state, tenant, [...path.courses, ...live], now).sessions,
    courses: coursesContent(state, tenant, path.courses, now).courses,
    open: true,
  };
}

/**
 * What a signed certificate covered. Those signed before they listed their content are read
 * from the course, path or group they name, over their dates.
 */
export function certificateContent(
  state: StateView,
  tenant: string,
  c: Certificate,
): TrainingContent {
  if (c.courses) return { sessions: c.sessions ?? [], courses: c.courses };
  if (c.sessions) return sessionsContent(state, tenant, c.sessions);
  const courses = c.course ? [c.course] : (catalogOf(state).paths[c.path ?? '']?.courses ?? []);
  return {
    sessions: sessionsIn(state, tenant)
      .filter((s) => {
        const day = dayIn(state, tenant, s.start);
        const meant = c.group ? s.groups.includes(c.group) : has(s) && courses.includes(s.course!);
        return meant && day >= c.from && day <= c.to;
      })
      .map((s) => s.id),
    courses,
    open: true,
  };
}

/** A certificate to draw up for someone: its hours, or the one that already covers them. */
export interface CertificatePart {
  time: TrainingTime;
  signed?: Certificate;
}

/** The first and last days of each month a period touches. */
function monthsOf(from: string, to: string): Required<Period>[] {
  const months: Required<Period>[] = [];
  for (let start = from; start <= to;) {
    const next = `${addDays(`${start.slice(0, 7)}-28`, 4).slice(0, 7)}-01`;
    const end = addDays(next, -1);
    months.push({ from: start, to: end < to ? end : to });
    start = next;
  }
  return months;
}

/**
 * The certificates one person's training calls for: one, or one per month. Hours someone
 * already has a certificate for are never offered again: a session certified before marks
 * the whole part as signed, and lessons done up to an earlier certificate are left out.
 */
export function certificateParts(
  state: StateView,
  tenant: string,
  learner: string,
  content: TrainingContent,
  options: { period?: Period; monthly?: boolean; correcting?: string } = {},
): CertificatePart[] {
  const before = Object.values(timekeepingOf(state, tenant).certificates)
    .filter((c) => c.learner === learner && inForce(c) && c.id !== options.correcting)
    .map((certificate) => ({ certificate, covers: certificateContent(state, tenant, certificate) }))
    .sort((a, b) => b.certificate.at.localeCompare(a.certificate.at));
  const period = options.period ?? {};

  const part = (span: Period): CertificatePart => {
    const whole = trainingTime(state, tenant, learner, content, span);
    const held = whole.sessions.filter((a) => a.minutes > 0);
    const first = held[0] && dayIn(state, tenant, held[0].session.start);
    let selfPacedFrom: string | undefined;
    for (const { certificate, covers } of before) {
      if (held.some((a) => covers.sessions.includes(a.session.id)))
        return { time: whole, signed: certificate };
      const shared = whole.courses.some((c) => c.minutes > 0 && covers.courses.includes(c.course));
      if (!shared || certificate.from > (whole.last ?? '') || certificate.to < (whole.first ?? ''))
        continue;
      if (!first) return { time: whole, signed: certificate };
      const next = addDays(certificate.to, 1);
      if (!selfPacedFrom || next > selfPacedFrom) selfPacedFrom = next;
    }
    return {
      time: selfPacedFrom
        ? trainingTime(state, tenant, learner, content, span, selfPacedFrom)
        : whole,
    };
  };

  if (!options.monthly) return [part(period)];
  const { first, last } = trainingTime(state, tenant, learner, content, period);
  if (!first || !last) return [part(period)];
  return monthsOf(first, last)
    .map(part)
    .filter((p) => p.time.realised > 0);
}

/** The certificate to sign for a part of a training, or nothing without hours. */
export function certificateDraft(
  title: string,
  { time }: CertificatePart,
): CertificatePayload | undefined {
  if (time.realised === 0 || !time.first || !time.last) return undefined;
  return {
    title: title.trim(),
    sessions: time.sessions.filter((a) => a.minutes > 0).map((a) => a.session.id),
    courses: time.courses.filter((c) => c.minutes > 0).map((c) => c.course),
    from: time.first,
    to: time.last,
    minutes: time.realised,
    modality: time.modality,
  };
}

/** The same people: a group in common, or someone invited by name to both. */
const samePeople = (a: LiveSession, b: LiveSession) =>
  a.groups.length || b.groups.length
    ? a.groups.some((g) => b.groups.includes(g))
    : (a.learners ?? []).some((u) => b.learners?.includes(u));

const near = (a: LiveSession, b: LiveSession) =>
  Math.abs(Date.parse(a.start) - Date.parse(b.start)) <= TRAINING_GAP_DAYS * DAY;

/** Sessions someone's certificate already covers, or that wait for a signature. */
function certifiedSessions(state: StateView, tenant: string): Set<string> {
  return new Set([
    ...Object.values(timekeepingOf(state, tenant).requests).flatMap((r) => r.sessions),
    ...Object.values(timekeepingOf(state, tenant).certificates)
      .filter(inForce)
      .flatMap((c) => certificateContent(state, tenant, c).sessions),
  ]);
}

/**
 * The sessions that make one training with this one: held so far, for the same people,
 * not certified yet, and never more than 30 days from the previous one.
 */
export function sessionsAround(
  state: StateView,
  tenant: string,
  session: LiveSession,
  now: number,
): LiveSession[] {
  const certified = certifiedSessions(state, tenant);
  const others = sessionsIn(state, tenant).filter(
    (s) =>
      s.id !== session.id &&
      Date.parse(s.end) <= now &&
      !certified.has(s.id) &&
      samePeople(session, s),
  );
  const found = [session];
  for (let grown = true; grown;) {
    const next = others.find((s) => !found.includes(s) && found.some((f) => near(f, s)));
    if (next) found.push(next);
    grown = !!next;
  }
  return found.sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * Who followed a training: the people of its sessions. When it is open, whoever worked on
 * its courses too; otherwise a course everyone takes would bring them all in.
 */
export function trainingPeople(
  state: StateView,
  tenant: string,
  content: TrainingContent,
): string[] {
  const room = classroomOf(state, tenant);
  const people = new Set<string>();
  for (const id of content.sessions) {
    const s = room.sessions[id];
    if (!s) continue;
    learnersOf(state, s).forEach((u) => people.add(u));
    // Someone who left the group since was still there that day
    Object.keys(room.attendance[id] ?? {}).forEach((u) => people.add(u));
  }
  if (content.open || content.sessions.length === 0) {
    const lessons = new Set(
      content.courses.flatMap((id) => catalogOf(state).courses[id]?.lessons ?? []),
    );
    for (const [key, progress] of Object.entries(catalogOf(state).progress)) {
      const [of, user] = key.split('|');
      if (of === tenant && user && Object.keys(progress.lessons).some((l) => lessons.has(l)))
        people.add(user);
    }
  }
  return [...people].filter((u) => memberOf(state, tenant, u)).sort();
}

/**
 * The dates that hold a training made of sessions: 30 days around them, for the work done
 * before and after. An open training has no bounds.
 */
export function trainingPeriod(state: StateView, tenant: string, content: TrainingContent): Period {
  if (content.open) return {};
  const days = content.sessions
    .flatMap((id) => classroomOf(state, tenant).sessions[id]?.start ?? [])
    .map((start) => dayIn(state, tenant, start))
    .sort();
  return days.length
    ? {
        from: addDays(days[0]!, -TRAINING_GAP_DAYS),
        to: addDays(days.at(-1)!, TRAINING_GAP_DAYS),
      }
    : {};
}

/** A name for a training made of sessions: the session's own, or its group's. */
export function trainingName(state: StateView, tenant: string, sessions: LiveSession[]): string {
  if (sessions.length === 1) return sessions[0]!.title;
  const course = sessions[0]?.course;
  if (course && sessions.every((s) => s.course === course))
    return catalogOf(state).courses[course]?.title ?? sessions[0]!.title;
  const group = sessions[0]?.groups.find((g) => sessions.every((s) => s.groups.includes(g)));
  return (group && groupsState(state).groups[group]?.name) || (sessions[0]?.title ?? '');
}

export interface TrainingSuggestion {
  kind: 'sessions' | 'path' | 'course';
  /** The first session, the path or the course: what the certificate page opens on. */
  id: string;
  title: string;
  content: TrainingContent;
  /** With hours, and no certificate yet */
  learners: string[];
  first: string;
  last: string;
}

/**
 * Finished trainings nobody certified yet: sessions once no other is planned for the same
 * people within 30 days, then paths, then courses completed on their own.
 */
export function trainingsToCertify(
  state: StateView,
  tenant: string,
  now: number,
  viewer: { sees: (learner: string) => boolean; runs: (session: LiveSession) => boolean },
): TrainingSuggestion[] {
  const since = now - TO_CERTIFY_DAYS * DAY;
  const found: TrainingSuggestion[] = [];
  const requests = Object.values(timekeepingOf(state, tenant).requests);
  const taken = new Map<string, Set<string>>();
  const take = (learner: string, courses: string[]) => {
    const mine = taken.get(learner) ?? new Set<string>();
    courses.forEach((c) => mine.add(c));
    taken.set(learner, mine);
  };
  const suggest = (
    kind: TrainingSuggestion['kind'],
    id: string,
    title: string,
    content: TrainingContent,
    people: string[],
  ) => {
    const period = trainingPeriod(state, tenant, content);
    const asked = (u: string) =>
      !!content.open &&
      requests.some(
        (r) =>
          r.people.some((p) => p.learner === u) &&
          r.courses.some((id) => content.courses.includes(id)),
      );
    const rows = people.flatMap((learner) => {
      if (asked(learner)) return [];
      const [{ time, signed }] = certificateParts(state, tenant, learner, content, { period }) as [
        CertificatePart,
      ];
      if (signed || !time.first || !time.last || time.realised === 0) return [];
      return [{ learner, first: time.first, last: time.last }];
    });
    if (!rows.length) return;
    rows.forEach((r) => take(r.learner, content.courses));
    found.push({
      kind,
      id,
      title,
      content,
      learners: rows.map((r) => r.learner),
      first: rows.map((r) => r.first).sort()[0]!,
      last: rows
        .map((r) => r.last)
        .sort()
        .at(-1)!,
    });
  };

  const certified = certifiedSessions(state, tenant);
  const all = sessionsIn(state, tenant);
  const seen = new Set<string>();
  for (const session of all) {
    if (seen.has(session.id) || certified.has(session.id) || !viewer.runs(session)) continue;
    if (Date.parse(session.end) > now) continue;
    const sessions = sessionsAround(state, tenant, session, now).filter(viewer.runs);
    sessions.forEach((s) => seen.add(s.id));
    const last = sessions.at(-1)!;
    if (Date.parse(last.end) < since) continue;
    // Not over yet: another one is coming
    if (all.some((s) => Date.parse(s.end) > now && samePeople(last, s) && near(last, s))) continue;
    const content = sessionsContent(
      state,
      tenant,
      sessions.map((s) => s.id),
    );
    const title = trainingName(state, tenant, sessions);
    suggest('sessions', sessions[0]!.id, title, content, trainingPeople(state, tenant, content));
  }

  const catalog = catalogOf(state);
  const learners = Object.keys(catalog.progress)
    .filter((k) => k.startsWith(`${tenant}|`))
    .map((k) => k.slice(tenant.length + 1))
    .filter((u) => memberOf(state, tenant, u) && viewer.sees(u));
  const recent = (at: string | undefined) => !!at && Date.parse(at) >= since;
  const free = (u: string, courses: string[]) => !courses.some((c) => taken.get(u)?.has(c));
  for (const path of Object.values(catalog.paths)) {
    if (path.tenant !== tenant || path.archived) continue;
    const done = learners.filter((u) => {
      const p = progressOf(state, tenant, u);
      const at = path.courses
        .map((c) => p.courses[c] ?? '')
        .sort()
        .at(-1);
      return pathDone(path, p) && recent(at) && free(u, path.courses);
    });
    suggest('path', path.id, path.title, pathTraining(state, tenant, path.id, now), done);
  }
  for (const course of Object.values(catalog.courses)) {
    if (course.tenant !== tenant || course.archived) continue;
    const done = learners.filter(
      (u) => recent(progressOf(state, tenant, u).courses[course.id]) && free(u, [course.id]),
    );
    suggest(
      'course',
      course.id,
      course.title,
      coursesContent(state, tenant, [course.id], now),
      done,
    );
  }
  return found.sort((a, b) => b.last.localeCompare(a.last));
}

/** The employer named on someone's last certificate, to fill in the next one. */
export function lastEmployer(state: StateView, tenant: string, learner: string) {
  return Object.values(timekeepingOf(state, tenant).certificates)
    .filter((c) => c.learner === learner && c.employer && !c.revoked)
    .sort((a, b) => b.at.localeCompare(a.at))[0]?.employer;
}
