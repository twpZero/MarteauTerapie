import { defineProjection, type StateView } from '@/core';
import { groupsState } from '../groups';
import { can, memberOf } from '../tenancy';
import type {
  AttendancePayload,
  AttendanceRecord,
  AttendanceStatus,
  ClassroomState,
  ClassroomTenant,
  DeparturePayload,
  ConfirmationPayload,
  Evaluation,
  EvaluationPayload,
  HandSignaturePayload,
  LiveSession,
  PresencePayload,
  PresenceSignature,
  Rubric,
  RubricInput,
  SessionInput,
} from './types';

export const CLASSROOM = 'classroom';

const EMPTY: ClassroomTenant = {
  sessions: {},
  attendance: {},
  rubrics: {},
  evaluations: {},
  settings: {},
  signIn: {},
  signatures: {},
  waiting: {},
  sheets: {},
  left: {},
};

export const classroomOf = (state: StateView, tenant: string): ClassroomTenant =>
  state.get<ClassroomState>(CLASSROOM).tenants[tenant] ?? EMPTY;

export const sessionOf = (state: StateView, tenant: string, id: string) =>
  classroomOf(state, tenant).sessions[id];

/** Its teachers, and the organisation's managers, run a session. */
export function canRunSession(
  state: StateView,
  tenant: string,
  userId: string,
  session: LiveSession | undefined,
): boolean {
  if (!session) return false;
  return session.teachers.includes(userId) || can(state, tenant, userId, 'tenant.manage');
}

/** Learners expected in a session: its groups' members and people invited by name. */
export function learnersOf(state: StateView, session: LiveSession): string[] {
  const { groups } = groupsState(state);
  const learners = new Set(
    session.learners?.filter((u) => memberOf(state, session.tenant, u)) ?? [],
  );
  for (const id of session.groups) {
    const g = groups[id];
    if (!g || g.archived || g.tenant !== session.tenant) continue;
    Object.entries(g.members)
      .filter(([, role]) => role === 'member')
      .forEach(([u]) => learners.add(u));
  }
  session.teachers.forEach((t) => learners.delete(t));
  return [...learners].sort();
}

/** Sessions a user teaches or is expected at, soonest first. */
export function sessionsFor(state: StateView, tenant: string, userId: string): LiveSession[] {
  return Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => s.teachers.includes(userId) || learnersOf(state, s).includes(userId))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Rubric score from 0 to 1: each criterion's level over its best level, weighted. */
export function rubricScore(rubric: RubricInput, scores: Record<string, string>): number {
  let total = 0;
  let weights = 0;
  for (const c of rubric.criteria) {
    const best = Math.max(0, ...c.levels.map((l) => l.points));
    const level = c.levels.find((l) => l.id === scores[c.id]);
    weights += c.weight;
    if (level && best > 0) total += (c.weight * level.points) / best;
  }
  return weights > 0 ? total / weights : 0;
}

export interface AttendanceSummary {
  counts: Record<AttendanceStatus, number>;
  /** Sessions with a record, cancelled ones aside. */
  recorded: number;
  /** Present or late, over sessions with a record. */
  rate: number;
}

/** Attendance of a learner, over the sessions this device can read. */
export function attendanceSummary(
  state: StateView,
  tenant: string,
  learner: string,
  sessions?: string[],
): AttendanceSummary {
  const c = classroomOf(state, tenant);
  const counts: Record<AttendanceStatus, number> = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const [id, records] of Object.entries(c.attendance)) {
    if (sessions && !sessions.includes(id)) continue;
    if (c.sessions[id]?.cancelled) continue;
    const r = records[learner];
    if (r) counts[r.status] += 1;
  }
  const recorded = counts.present + counts.late + counts.absent + counts.excused;
  return { counts, recorded, rate: recorded ? (counts.present + counts.late) / recorded : 0 };
}

export function evaluationsOf(state: StateView, tenant: string, learner: string): Evaluation[] {
  return Object.values(classroomOf(state, tenant).evaluations)
    .filter((e) => e.learner === learner)
    .sort((a, b) => b.at.localeCompare(a.at));
}

// ---- projection ----------------------------------------------------------------

const updateTenant = (
  s: ClassroomState,
  tenant: string,
  f: (t: ClassroomTenant) => ClassroomTenant,
): ClassroomState => ({ tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? EMPTY) } });

const clean = (p: SessionInput) => ({
  title: p.title.trim(),
  ...(p.description?.trim() ? { description: p.description.trim() } : {}),
  ...(p.course ? { course: p.course } : {}),
  groups: [...new Set(p.groups)],
  ...(p.learners?.length ? { learners: [...new Set(p.learners)] } : {}),
  start: p.start,
  end: p.end,
  ...(p.location?.trim() ? { location: p.location.trim() } : {}),
  meeting: p.meeting,
  ...(p.rubric ? { rubric: p.rubric } : {}),
  ...(p.focus?.length ? { focus: p.focus } : {}),
  ...(p.zone ? { zone: p.zone } : {}),
  ...(p.purpose ? { purpose: p.purpose } : {}),
  ...(p.follows ? { follows: p.follows } : {}),
});

/**
 * Keeps a signature, the first one for each half-day. Someone who signs is there, unless
 * the register already says otherwise.
 */
function sign(
  t: ClassroomTenant,
  session: string,
  learner: string,
  half: string,
  signature: PresenceSignature,
): ClassroomTenant {
  const signed = t.signatures[session] ?? {};
  if (signed[learner]?.[half]) return t;
  const records = t.attendance[session] ?? {};
  return {
    ...t,
    signatures: {
      ...t.signatures,
      [session]: { ...signed, [learner]: { ...signed[learner], [half]: signature } },
    },
    attendance: {
      ...t.attendance,
      [session]: {
        [learner]: { status: 'present', by: signature.by, at: signature.at },
        ...records,
      },
    },
  };
}

export const classroomProjection = defineProjection<ClassroomState>({
  name: CLASSROOM,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const tenant = e.context.tenant;
    const id = e.object.id;
    switch (e.type) {
      case 'classroom.session.scheduled': {
        const p = e.payload as SessionInput;
        const session: LiveSession = {
          id,
          tenant,
          ...clean(p),
          teachers: [...new Set([e.actor, ...(p.teachers ?? [])])],
          createdBy: e.actor,
          cancelled: false,
        };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          sessions: { ...t.sessions, [id]: session },
        }));
      }
      case 'classroom.session.updated': {
        const p = e.payload as SessionInput;
        return updateTenant(s, tenant, (t) => {
          const old = t.sessions[id];
          if (!old) return t;
          const teachers = [...new Set([old.createdBy, ...(p.teachers ?? [])])];
          return { ...t, sessions: { ...t.sessions, [id]: { ...old, ...clean(p), teachers } } };
        });
      }
      case 'classroom.session.cancelled': {
        const reason = (e.payload as { reason?: string }).reason?.trim();
        return updateTenant(s, tenant, (t) => {
          const old = t.sessions[id];
          if (!old) return t;
          const next = { ...old, cancelled: true, ...(reason ? { cancelReason: reason } : {}) };
          return { ...t, sessions: { ...t.sessions, [id]: next } };
        });
      }
      case 'classroom.attendance.marked': {
        const { learner, ...rest } = e.payload as AttendancePayload;
        const record: AttendanceRecord = { ...rest, by: e.actor, at: e.time };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          attendance: { ...t.attendance, [id]: { ...t.attendance[id], [learner]: record } },
        }));
      }
      case 'classroom.signin.opened': {
        const { secret } = e.payload as { secret: string };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          signIn: { ...t.signIn, [id]: [...(t.signIn[id] ?? []), secret] },
        }));
      }
      case 'classroom.presence.signed': {
        const { half, code } = e.payload as PresencePayload;
        const signed = { id: e.id, learner: e.actor, half, code, at: e.time };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          waiting: { ...t.waiting, [id]: [...(t.waiting[id] ?? []), signed] },
        }));
      }
      case 'classroom.presence.confirmed': {
        const { learner, signature, vouched } = e.payload as ConfirmationPayload;
        return updateTenant(s, tenant, (t) => {
          const signed = t.waiting[id]?.find((w) => w.id === signature && w.learner === learner);
          if (!signed) return t;
          const next = sign(t, id, learner, signed.half, {
            how: vouched ? 'vouched' : 'code',
            at: signed.at,
            by: e.actor,
          });
          // Earlier tries for the same half-day, a wrong code say, no longer matter
          const left = t.waiting[id]!.filter(
            (w) => w.learner !== learner || w.half !== signed.half,
          );
          return { ...next, waiting: { ...next.waiting, [id]: left } };
        });
      }
      case 'classroom.presence.signed-by-hand': {
        const { learner, half, drawn, typed } = e.payload as HandSignaturePayload;
        return updateTenant(s, tenant, (t) =>
          sign(t, id, learner, half, {
            how: 'hand',
            at: e.time,
            by: e.actor,
            ...(drawn ? { drawn } : {}),
            ...(typed ? { typed } : {}),
          }),
        );
      }
      case 'classroom.sheet.signed':
        return updateTenant(s, tenant, (t) => ({
          ...t,
          sheets: { ...t.sheets, [id]: { ...t.sheets[id], [e.actor]: e.time } },
        }));
      case 'classroom.learner.left': {
        const { learner, note, ...rest } = e.payload as DeparturePayload;
        const departure = {
          ...rest,
          ...(note?.trim() ? { note: note.trim() } : {}),
          by: e.actor,
          at: e.time,
        };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          left: { ...t.left, [id]: { ...t.left[id], [learner]: departure } },
        }));
      }
      case 'classroom.learner.returned': {
        const { learner } = e.payload as { learner: string };
        return updateTenant(s, tenant, (t) => {
          const { [learner]: _, ...others } = t.left[id] ?? {};
          return { ...t, left: { ...t.left, [id]: others } };
        });
      }
      case 'classroom.rubric.saved': {
        const p = e.payload as RubricInput;
        return updateTenant(s, tenant, (t) => {
          const old = t.rubrics[id];
          const rubric: Rubric = {
            id,
            title: p.title.trim(),
            ...(p.description?.trim() ? { description: p.description.trim() } : {}),
            ...(p.course ? { course: p.course } : {}),
            criteria: p.criteria,
            createdBy: old?.createdBy ?? e.actor,
            archived: false,
          };
          return { ...t, rubrics: { ...t.rubrics, [id]: rubric } };
        });
      }
      case 'classroom.rubric.archived':
        return updateTenant(s, tenant, (t) => {
          const old = t.rubrics[id];
          return old ? { ...t, rubrics: { ...t.rubrics, [id]: { ...old, archived: true } } } : t;
        });
      case 'classroom.evaluation.recorded': {
        const p = e.payload as EvaluationPayload;
        return updateTenant(s, tenant, (t) => {
          const rubric = t.rubrics[p.rubric];
          const evaluation: Evaluation = {
            ...p,
            id,
            by: e.actor,
            at: e.time,
            score: rubric ? rubricScore(rubric, p.scores) : 0,
          };
          return { ...t, evaluations: { ...t.evaluations, [id]: evaluation } };
        });
      }
      case 'classroom.settings.updated': {
        const { jitsiServer } = e.payload as { jitsiServer?: string };
        return updateTenant(s, tenant, (t) => ({
          ...t,
          settings: jitsiServer ? { jitsiServer } : {},
        }));
      }
      default:
        return s;
    }
  },
});

/** A learner's latest evaluation in a session. */
export const latestEvaluation = (
  all: Record<string, Evaluation>,
  session: string,
  learner: string,
): Evaluation | undefined =>
  Object.values(all)
    .filter((e) => e.session === session && e.learner === learner)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
