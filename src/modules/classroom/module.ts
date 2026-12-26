import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { groupsState } from '../groups';
import { can, memberOf } from '../tenancy';
import {
  canRunSession,
  CLASSROOM,
  classroomOf,
  classroomProjection,
  learnersOf,
  sessionOf,
} from './state';
import {
  ATTENDANCE,
  DEPARTURES,
  MAX_FOCUS,
  MAX_INVITED,
  PURPOSES,
  type AttendancePayload,
  type ConfirmationPayload,
  type DeparturePayload,
  type EvaluationPayload,
  type HandSignaturePayload,
  type Meeting,
  type PresencePayload,
  type RubricInput,
  type SessionInput,
} from './types';

const isText = (v: unknown, max: number, required = false) =>
  v === undefined
    ? !required
    : typeof v === 'string' && v.length <= max && (!required || !!v.trim());
const isId = (v: unknown) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
const isHttps = (v: unknown) => {
  if (typeof v !== 'string' || v.length > 500) return false;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
};
const isTime = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

function isZone(v: unknown): boolean {
  if (typeof v !== 'string') return false;
  try {
    return !!new Intl.DateTimeFormat('en', { timeZone: v });
  } catch {
    return false;
  }
}
const isHalf = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\d-(am|pm)$/.test(v);

function meetingErrors(m: unknown): string[] {
  const meeting = m as Partial<Meeting> | undefined;
  switch (meeting?.kind) {
    case 'none':
      return [];
    case 'room':
    case 'jitsi':
      return isId((meeting as { room?: unknown }).room) ? [] : ['meeting room id'];
    case 'link':
      return isHttps((meeting as { url?: unknown }).url) ? [] : ['meeting link must be https'];
    default:
      return ['meeting'];
  }
}

function sessionErrors(p: unknown): string[] {
  const s = (p ?? {}) as Partial<Record<keyof SessionInput, unknown>>;
  const errors: string[] = [];
  if (!isText(s.title, 120, true)) errors.push('title is required (at most 120 characters)');
  if (!isText(s.description, 2000)) errors.push('description is at most 2000 characters');
  if (!isText(s.location, 200)) errors.push('location is at most 200 characters');
  if (s.course !== undefined && !isId(s.course)) errors.push('course');
  if (s.rubric !== undefined && !isId(s.rubric)) errors.push('rubric');
  if (
    s.focus !== undefined &&
    (!Array.isArray(s.focus) ||
      s.focus.length > MAX_FOCUS ||
      new Set(s.focus).size !== s.focus.length ||
      !s.focus.every((c) => typeof c === 'string' && c.length > 0 && c.length <= 200))
  ) {
    errors.push(`focus is at most ${MAX_FOCUS} distinct competencies`);
  }
  if (!Array.isArray(s.groups) || !s.groups.every(isId)) errors.push('groups');
  if (
    s.learners !== undefined &&
    (!Array.isArray(s.learners) || s.learners.length > MAX_INVITED || !s.learners.every(isId))
  ) {
    errors.push('learners');
  }
  if (s.teachers !== undefined && (!Array.isArray(s.teachers) || !s.teachers.every(isId))) {
    errors.push('teachers');
  }
  if (s.zone !== undefined && !isZone(s.zone)) errors.push('time zone');
  if (s.purpose !== undefined && !PURPOSES.includes(s.purpose as never)) errors.push('purpose');
  if (s.follows !== undefined && !isId(s.follows)) errors.push('session it follows');
  if (!isTime(s.start) || !isTime(s.end)) errors.push('start and end times');
  else if (Date.parse(s.end as string) <= Date.parse(s.start as string)) {
    errors.push('a session ends after it starts');
  }
  return [...errors, ...meetingErrors(s.meeting)];
}

function attendanceErrors(p: unknown): string[] {
  const a = (p ?? {}) as Partial<Record<keyof AttendancePayload, unknown>>;
  const errors: string[] = [];
  if (!isId(a.learner)) errors.push('learner');
  if (!ATTENDANCE.includes(a.status as never)) errors.push('status');
  for (const field of ['minutesLate', 'minutesLeftEarly'] as const) {
    const v = a[field];
    if (v !== undefined && (typeof v !== 'number' || !Number.isInteger(v) || v < 0)) {
      errors.push(field);
    }
  }
  if (!isText(a.note, 500)) errors.push('note is at most 500 characters');
  return errors;
}

export function presenceErrors(p: unknown): string[] {
  const { half, code } = (p ?? {}) as Partial<Record<keyof PresencePayload, unknown>>;
  return [
    ...(isHalf(half) ? [] : ['half-day']),
    ...(typeof code === 'string' && /^\d{6}$/.test(code) ? [] : ['code']),
  ];
}

function confirmationErrors(p: unknown): string[] {
  const c = (p ?? {}) as Partial<Record<keyof ConfirmationPayload, unknown>>;
  return [
    ...(isId(c.learner) ? [] : ['learner']),
    ...(isId(c.signature) ? [] : ['signature']),
    ...(c.vouched === undefined || typeof c.vouched === 'boolean' ? [] : ['vouched']),
  ];
}

export function handSignatureErrors(p: unknown): string[] {
  const h = (p ?? {}) as Partial<Record<keyof HandSignaturePayload, unknown>>;
  const errors: string[] = [];
  if (!isId(h.learner)) errors.push('learner');
  if (!isHalf(h.half)) errors.push('half-day');
  const drawn =
    typeof h.drawn === 'string' &&
    h.drawn.length <= 12_000 &&
    /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})+)+$/.test(h.drawn);
  if (h.drawn !== undefined && !drawn) errors.push('drawing');
  if (!isText(h.typed, 120)) errors.push('typed name');
  if (!h.drawn && !(typeof h.typed === 'string' && h.typed.trim())) errors.push('signature');
  return errors;
}

export function departureErrors(p: unknown): string[] {
  const d = (p ?? {}) as Partial<Record<keyof DeparturePayload, unknown>>;
  return [
    ...(isId(d.learner) ? [] : ['learner']),
    ...(typeof d.on === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.on) && isTime(d.on) ? [] : ['date']),
    ...(DEPARTURES.includes(d.reason as never) ? [] : ['reason']),
    ...(isText(d.note, 500) ? [] : ['note is at most 500 characters']),
  ];
}

function rubricErrors(p: unknown): string[] {
  const r = (p ?? {}) as Partial<Record<keyof RubricInput, unknown>>;
  const errors: string[] = [];
  if (!isText(r.title, 120, true)) errors.push('title is required (at most 120 characters)');
  if (!isText(r.description, 2000)) errors.push('description is at most 2000 characters');
  if (r.course !== undefined && !isId(r.course)) errors.push('course');
  const criteria = r.criteria as RubricInput['criteria'] | undefined;
  if (!Array.isArray(criteria) || criteria.length === 0 || criteria.length > 30) {
    return [...errors, 'a rubric has 1 to 30 criteria'];
  }
  const ids = new Set<string>();
  criteria.forEach((c, i) => {
    const at = `criterion ${i + 1}`;
    if (!isId(c?.id) || ids.has(c.id)) errors.push(`${at}: id`);
    ids.add(c?.id);
    if (!isText(c?.title, 200, true)) errors.push(`${at}: title`);
    if (!isText(c?.description, 1000)) errors.push(`${at}: description`);
    if (typeof c?.weight !== 'number' || !(c.weight > 0) || c.weight > 100) {
      errors.push(`${at}: weight must be above 0, at most 100`);
    }
    if (!Array.isArray(c?.levels) || c.levels.length < 2 || c.levels.length > 10) {
      errors.push(`${at}: 2 to 10 levels`);
      return;
    }
    const levels = new Set<string>();
    c.levels.forEach((l, j) => {
      if (!isId(l?.id) || levels.has(l.id)) errors.push(`${at}, level ${j + 1}: id`);
      levels.add(l?.id);
      if (!isText(l?.label, 80, true)) errors.push(`${at}, level ${j + 1}: label`);
      if (typeof l?.points !== 'number' || !Number.isFinite(l.points) || l.points < 0) {
        errors.push(`${at}, level ${j + 1}: points`);
      }
      if (!isText(l?.description, 500)) errors.push(`${at}, level ${j + 1}: description`);
    });
  });
  return errors;
}

function evaluationErrors(p: unknown): string[] {
  const v = (p ?? {}) as Partial<Record<keyof EvaluationPayload, unknown>>;
  const errors: string[] = [];
  if (!isId(v.learner)) errors.push('learner');
  if (!isId(v.rubric)) errors.push('rubric');
  if (v.session !== undefined && !isId(v.session)) errors.push('session');
  if (v.course !== undefined && !isId(v.course)) errors.push('course');
  const scores = v.scores as Record<string, unknown> | undefined;
  if (!scores || typeof scores !== 'object' || !Object.values(scores).every(isId)) {
    errors.push('scores');
  }
  if (!isText(v.comment, 2000)) errors.push('comment is at most 2000 characters');
  return errors;
}

/** Groups, people and teachers of a session must belong to the organisation. */
function sessionFits(e: DomainEvent, state: StateView): boolean {
  const p = e.payload as SessionInput;
  const tenant = e.context.tenant;
  const { groups } = groupsState(state);
  return (
    p.groups.every((g) => groups[g]?.tenant === tenant && !groups[g]?.archived) &&
    (p.learners ?? []).every((u) => memberOf(state, tenant, u)) &&
    (p.teachers ?? []).every((t) => can(state, tenant, t, 'sessions.manage')) &&
    (!p.rubric || !!classroomOf(state, tenant).rubrics[p.rubric])
  );
}

const runs = (e: DomainEvent, state: StateView) => {
  const session = sessionOf(state, e.context.tenant, e.object.id);
  return (
    !!session && !session.cancelled && canRunSession(state, e.context.tenant, e.actor, session)
  );
};

export const classroomModule = defineModule({
  id: CLASSROOM,
  eventTypes: {
    'classroom.session.scheduled': {
      verb: Verbs.scheduled,
      validate: sessionErrors,
      authorize: (e, state) =>
        can(state, e.context.tenant, e.actor, 'sessions.manage') &&
        !sessionOf(state, e.context.tenant, e.object.id) &&
        sessionFits(e, state),
    },
    'classroom.session.updated': {
      verb: Verbs.updated,
      validate: sessionErrors,
      authorize: (e, state) => runs(e, state) && sessionFits(e, state),
    },
    'classroom.session.cancelled': {
      verb: Verbs.cancelled,
      validate: (p) => (isText((p as { reason?: unknown }).reason, 500) ? [] : ['reason']),
      authorize: runs,
    },
    'classroom.attendance.marked': {
      verb: Verbs.attended,
      validate: attendanceErrors,
      // The payload is sealed: only the envelope is checked here.
      authorize: (e, state) => {
        const session = sessionOf(state, e.context.tenant, e.object.id);
        return !!session && canRunSession(state, e.context.tenant, e.actor, session);
      },
      sealWith: (p) => `member:${(p as AttendancePayload).learner}`,
    },
    // The secret is for staff: a learner who had it could sign from anywhere.
    'classroom.signin.opened': {
      verb: Verbs.created,
      validate: (p) => {
        const { secret } = (p ?? {}) as { secret?: unknown };
        return typeof secret === 'string' && /^[\w-]{43}$/.test(secret) ? [] : ['secret'];
      },
      authorize: runs,
      sealWith: () => 'staff',
    },
    // Sealed for the learner and staff: nobody else can copy the code while it is valid.
    'classroom.presence.signed': {
      verb: Verbs.attended,
      validate: presenceErrors,
      authorize: (e, state) => {
        const session = sessionOf(state, e.context.tenant, e.object.id);
        return !!session && !session.cancelled && learnersOf(state, session).includes(e.actor);
      },
      sealWith: (_p, e) => `member:${e.actor}`,
    },
    'classroom.presence.confirmed': {
      verb: Verbs.attended,
      validate: confirmationErrors,
      authorize: runs,
      sealWith: (p) => `member:${(p as ConfirmationPayload).learner}`,
    },
    'classroom.presence.signed-by-hand': {
      verb: Verbs.attended,
      validate: handSignatureErrors,
      authorize: runs,
      sealWith: (p) => `member:${(p as HandSignaturePayload).learner}`,
    },
    'classroom.learner.left': {
      verb: Verbs.updated,
      validate: departureErrors,
      authorize: runs,
      sealWith: (p) => `member:${(p as DeparturePayload).learner}`,
    },
    'classroom.learner.returned': {
      verb: Verbs.updated,
      validate: (p) => (isId((p as { learner?: unknown } | undefined)?.learner) ? [] : ['learner']),
      authorize: runs,
      sealWith: (p) => `member:${(p as { learner: string }).learner}`,
    },
    'classroom.sheet.signed': { verb: Verbs.completed, authorize: runs },
    'classroom.rubric.saved': {
      verb: Verbs.updated,
      validate: rubricErrors,
      authorize: (e, state) => {
        const tenant = e.context.tenant;
        const old = classroomOf(state, tenant).rubrics[e.object.id];
        if (!can(state, tenant, e.actor, 'sessions.manage')) return false;
        return !old || old.createdBy === e.actor || can(state, tenant, e.actor, 'tenant.manage');
      },
    },
    'classroom.rubric.archived': {
      verb: Verbs.deleted,
      authorize: (e, state) => {
        const tenant = e.context.tenant;
        const old = classroomOf(state, tenant).rubrics[e.object.id];
        return (
          !!old &&
          !old.archived &&
          (old.createdBy === e.actor || can(state, tenant, e.actor, 'tenant.manage'))
        );
      },
    },
    'classroom.evaluation.recorded': {
      verb: Verbs.reviewed,
      validate: evaluationErrors,
      authorize: (e, state) => can(state, e.context.tenant, e.actor, 'sessions.manage'),
      sealWith: (p) => `member:${(p as EvaluationPayload).learner}`,
    },
    'classroom.settings.updated': {
      verb: Verbs.updated,
      validate: (p) => {
        const server = (p as { jitsiServer?: unknown }).jitsiServer;
        return server === undefined || isHttps(server) ? [] : ['jitsiServer must be https'];
      },
      authorize: (e, state) =>
        can(state, e.context.tenant, e.actor, 'tenant.manage') &&
        !!memberOf(state, e.context.tenant, e.actor),
    },
  },
  projections: [classroomProjection],
});
