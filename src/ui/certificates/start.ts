import type { StateView } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { canRunSession, classroomOf, type LiveSession } from '@/modules/classroom';
import type { StatsScope } from '@/modules/stats';
import {
  certificateContent,
  certificateTitle,
  coursesContent,
  dayIn,
  pathTraining,
  sessionsAround,
  sessionsContent,
  timekeepingOf,
  trainingName,
  type Certificate,
  type CertificateRequest,
  type Period,
  type TrainingContent,
} from '@/modules/timekeeping';
import { isDay } from '../time/period';

/** What the certificates to prepare start from. */
export interface Start {
  title: string;
  content: TrainingContent;
  /** Set when the address or the certificate to correct names dates */
  period: Period;
  /** Only this person */
  learner?: string;
  correcting?: Certificate;
  /** Already checked by a trainer: people, employers and settings come from them. */
  request?: CertificateRequest;
}

/** The sessions a viewer may certify: those they run, or every one with everyone's records. */
export const seesSession =
  (state: StateView, tenant: string, user: string, scope: StatsScope) => (s: LiveSession) =>
    scope.all || canRunSession(state, tenant, user, s);

/** Sessions held so far, the latest first. */
export const pastSessions = (state: StateView, tenant: string, now: number) =>
  Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled && Date.parse(s.end) <= now)
    .sort((a, b) => b.start.localeCompare(a.start));

/**
 * The training the address names: a session and those around it, a group's latest ones, a
 * path, a course, or the certificate to correct.
 */
export function startOf(
  state: StateView,
  tenant: string,
  params: URLSearchParams,
  now: number,
  sees: (s: LiveSession) => boolean,
): Start | undefined {
  const [from, to] = [params.get('from'), params.get('to')];
  const period: Period = { ...(isDay(from) ? { from } : {}), ...(isDay(to) ? { to } : {}) };
  const only = params.get('learner');
  const learner = only ? { learner: only } : {};
  const fromSessions = (sessions: LiveSession[]): Start | undefined =>
    sessions.length
      ? {
          title: params.get('title') ?? trainingName(state, tenant, sessions),
          content: sessionsContent(
            state,
            tenant,
            sessions.map((s) => s.id),
          ),
          period,
          ...learner,
        }
      : undefined;

  const old = timekeepingOf(state, tenant).certificates[params.get('replaces') ?? ''];
  if (old)
    return {
      title: certificateTitle(state, old),
      content: certificateContent(state, tenant, old),
      period: { from: old.from, to: old.to },
      learner: old.learner,
      correcting: old,
    };

  const request = timekeepingOf(state, tenant).requests[params.get('request') ?? ''];
  if (request)
    return {
      title: request.title,
      content: {
        sessions: request.sessions,
        courses: request.courses,
        ...(request.open ? { open: true } : {}),
      },
      period: {
        ...(request.from ? { from: request.from } : {}),
        ...(request.to ? { to: request.to } : {}),
      },
      request,
    };

  const session = classroomOf(state, tenant).sessions[params.get('session') ?? ''];
  if (session)
    return session.cancelled || !sees(session)
      ? undefined
      : fromSessions(sessionsAround(state, tenant, session, now).filter(sees));

  const group = params.get('group');
  if (group) {
    const held = pastSessions(state, tenant, now).filter(
      (s) => s.groups.includes(group) && sees(s),
    );
    if (period.from || period.to) {
      const within = held.filter((s) => {
        const day = dayIn(state, tenant, s.start);
        return (!period.from || day >= period.from) && (!period.to || day <= period.to);
      });
      return fromSessions(within.reverse());
    }
    return fromSessions(held[0] ? sessionsAround(state, tenant, held[0], now).filter(sees) : []);
  }

  const catalog = catalogOf(state);
  const path = catalog.paths[params.get('path') ?? ''];
  if (path?.tenant === tenant)
    return {
      title: path.title,
      content: pathTraining(state, tenant, path.id, now),
      period,
      ...learner,
    };
  const course = catalog.courses[params.get('course') ?? ''];
  if (course?.tenant === tenant)
    return {
      title: course.title,
      content: coursesContent(state, tenant, [course.id], now),
      period,
      ...learner,
    };
  return undefined;
}
