import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { RATINGS } from '../assessment';
import { can, memberOf } from '../tenancy';
import { TIMEKEEPING, timekeepingProjection } from './state';
import {
  ACTIVITIES,
  MAX_ACTIVE_SECONDS,
  MODALITIES,
  NATURES,
  type CertificatePayload,
  type ProviderSettings,
  type RequestPayload,
  type ProofPayload,
  type ReportPayload,
  type RevocationPayload,
  type TimePayload,
  type TrainingAnswers,
  OBJECTIVES,
  PARTNERS,
  RNCP_LEVELS,
  TRAINEE_STATUSES,
  TRAINER_KINDS,
  VALID_YEARS,
} from './types';
import { SPECIALITIES } from './specialities';

const isRef = (v: unknown) => typeof v === 'string' && /^[\w:.-]{1,200}$/.test(v);
const isText = (v: unknown, max: number) =>
  v === undefined || (typeof v === 'string' && v.length <= max);
const isInstant = (v: unknown) =>
  typeof v === 'string' && v.length <= 40 && /^\d{4}-\d\d-\d\dT/.test(v) && !isNaN(Date.parse(v));
const isDay = (v: unknown) =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v));

export function timeErrors(p: unknown): string[] {
  const t = (p ?? {}) as Partial<Record<keyof TimePayload, unknown>>;
  const errors: string[] = [];
  if (!ACTIVITIES.includes(t.activity as never)) errors.push('activity');
  if (!isRef(t.course)) errors.push('course');
  if (!isRef(t.lesson)) errors.push('lesson');
  if (t.exercise !== undefined && !isRef(t.exercise)) errors.push('exercise');
  if (t.activity === 'lab' && t.exercise === undefined) errors.push('a lab needs its exercise');
  if (!isInstant(t.start)) errors.push('start');
  if (!isInstant(t.end)) errors.push('end');
  const active = t.active;
  if (
    typeof active !== 'number' ||
    !Number.isInteger(active) ||
    active < 1 ||
    active > MAX_ACTIVE_SECONDS
  ) {
    errors.push('active');
  } else if (isInstant(t.start) && isInstant(t.end)) {
    const span = Date.parse(t.end as string) - Date.parse(t.start as string);
    // Active time fits between start and end (a second of rounding allowed).
    if (span < 0 || active * 1000 > span + 1000) errors.push('active is longer than the span');
    if (span > 2 * MAX_ACTIVE_SECONDS * 1000) errors.push('span');
  }
  return errors;
}

const PROVIDER_FIELDS: Record<keyof ProviderSettings, number> = {
  name: 200,
  declaration: 40,
  siret: 20,
  address: 300,
  city: 100,
  signatory: 120,
  signatoryRole: 120,
  accessibility: 200,
};

export function providerErrors(p: unknown): string[] {
  if (typeof p !== 'object' || p === null) return ['provider'];
  const errors = Object.keys(p)
    .filter((k) => !(k in PROVIDER_FIELDS))
    .map((k) => `unknown field ${k}`);
  for (const [field, max] of Object.entries(PROVIDER_FIELDS)) {
    if (!isText((p as Record<string, unknown>)[field], max)) errors.push(field);
  }
  return errors;
}

const isShare = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 1;
const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

export function resultsErrors(p: unknown): string[] {
  const { skills, checks } = (p ?? {}) as { skills?: unknown; checks?: unknown };
  const errors: string[] = [];
  const named = (v: { title?: unknown }) =>
    typeof v?.title === 'string' && !!v.title.trim() && v.title.length <= 500;
  if (
    !Array.isArray(skills) ||
    skills.length > 500 ||
    !skills.every(
      (s) =>
        named(s) &&
        isRef(s.id) &&
        (s.rating === undefined || RATINGS.includes(s.rating as never)) &&
        [s.self?.before, s.self?.after].every(
          (v) => v === undefined || RATINGS.includes(v as never),
        ),
    )
  )
    errors.push('skills');
  if (
    !Array.isArray(checks) ||
    checks.length > 500 ||
    !checks.every(
      (c) =>
        named(c) && (isShare(c.score) || (isCount(c.passed) && isCount(c.of) && c.passed <= c.of)),
    )
  )
    errors.push('checks');
  return errors;
}

export function certificateErrors(p: unknown): string[] {
  const c = (p ?? {}) as Partial<Record<keyof CertificatePayload, unknown>>;
  const errors: string[] = [];
  const scopes = (['course', 'path', 'group'] as const).filter((k) => c[k] !== undefined);
  const contents = (['sessions', 'courses'] as const).filter((k) => c[k] !== undefined);
  for (const k of contents) {
    const ids = c[k];
    if (!Array.isArray(ids) || ids.length > 500 || !ids.every(isRef)) errors.push(k);
  }
  // Sessions and courses say it all; older certificates name one course, path or group.
  const made = contents.some((k) => Array.isArray(c[k]) && (c[k] as unknown[]).length > 0);
  if (scopes.length > 1 || (scopes.length === 0 && !made)) errors.push('sessions or courses');
  for (const k of scopes) if (!isRef(c[k])) errors.push(k);
  // Only a course or a path has a title of its own: otherwise the certificate names it.
  const titled = typeof c.title === 'string' && !!c.title.trim();
  if (!isText(c.title, 200) || (c.course === undefined && c.path === undefined && !titled))
    errors.push('title');
  if (!isDay(c.from)) errors.push('from');
  if (!isDay(c.to)) errors.push('to');
  if (isDay(c.from) && isDay(c.to) && (c.from as string) > (c.to as string)) {
    errors.push('the period ends before it starts');
  }
  if (
    typeof c.minutes !== 'number' ||
    !Number.isInteger(c.minutes) ||
    c.minutes < 0 ||
    c.minutes > 100_000
  ) {
    errors.push('minutes');
  }
  if (!MODALITIES.includes(c.modality as never)) errors.push('modality');
  if (!isText(c.employer, 200)) errors.push('employer');
  if (!isText(c.learnerName, 120)) errors.push('learnerName');
  if (!isText(c.signatoryName, 120)) errors.push('signatoryName');
  if (c.nature !== undefined && !NATURES.includes(c.nature as never)) errors.push('nature');
  if (c.provider !== undefined && providerErrors(c.provider).length) errors.push('provider');
  if (c.batch !== undefined && !isRef(c.batch)) errors.push('batch');
  if (c.replaces !== undefined && !isRef(c.replaces)) errors.push('replaces');
  if (c.left !== undefined && !isDay(c.left)) errors.push('left');
  if (c.results !== undefined && resultsErrors(c.results).length) errors.push('results');
  if (c.certification !== undefined && !isCertification(c.certification))
    errors.push('certification');
  if (c.validYears !== undefined && !VALID_YEARS.includes(c.validYears as never))
    errors.push('validYears');
  return errors;
}

/** A code of the French registers, RNCP (qualifications) or RS (specific skills). */
export const isCertification = (v: unknown) =>
  typeof v === 'string' && /^(RNCP|RS)\d{1,6}$/.test(v);

const MAX_PROOF = 32_000;

export function proofErrors(p: unknown): string[] {
  const v = (p ?? {}) as Partial<Record<keyof ProofPayload, unknown>>;
  const errors: string[] = [];
  if (!isRef(v.certificate)) errors.push('certificate');
  if (typeof v.token !== 'string' || !/^[\w-]+\.[\w-]{43}\.[\w-]{86}$/.test(v.token))
    errors.push('token');
  if (!v.credential || typeof v.credential !== 'object' || Array.isArray(v.credential))
    errors.push('credential');
  if (JSON.stringify(v).length > MAX_PROOF) errors.push('too large');
  return errors;
}

export function revocationErrors(p: unknown): string[] {
  const r = (p ?? {}) as Partial<Record<keyof RevocationPayload, unknown>>;
  const errors: string[] = [];
  if (!isRef(r.certificate)) errors.push('certificate');
  if (typeof r.reason !== 'string' || !r.reason.trim() || r.reason.length > 500)
    errors.push('reason');
  return errors;
}

const isPerson = (v: unknown) => {
  const p = (v ?? {}) as { learner?: unknown; employer?: unknown };
  return isRef(p.learner) && isText(p.employer, 200);
};

export function requestErrors(p: unknown): string[] {
  const r = (p ?? {}) as Partial<Record<keyof RequestPayload, unknown>>;
  const errors: string[] = [];
  if (typeof r.title !== 'string' || !r.title.trim() || r.title.length > 200) errors.push('title');
  for (const k of ['sessions', 'courses'] as const) {
    const ids = r[k];
    if (!Array.isArray(ids) || ids.length > 500 || !ids.every(isRef)) errors.push(k);
  }
  for (const k of ['open', 'monthly'] as const)
    if (r[k] !== undefined && typeof r[k] !== 'boolean') errors.push(k);
  for (const k of ['from', 'to'] as const) if (r[k] !== undefined && !isDay(r[k])) errors.push(k);
  if (r.nature !== undefined && !NATURES.includes(r.nature as never)) errors.push('nature');
  if (r.certification !== undefined && !isCertification(r.certification))
    errors.push('certification');
  if (r.validYears !== undefined && !VALID_YEARS.includes(r.validYears as never))
    errors.push('validYears');
  if (!Array.isArray(r.people) || !r.people.length || r.people.length > 500) errors.push('people');
  else if (!r.people.every(isPerson)) errors.push('people');
  return errors;
}

const entries = (v: unknown): [string, unknown][] | undefined =>
  v === undefined
    ? []
    : v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length <= 2000
      ? Object.entries(v)
      : undefined;

const isAnswers = (v: unknown): v is TrainingAnswers => {
  const a = (v ?? {}) as Partial<Record<keyof TrainingAnswers, unknown>>;
  const one = (x: unknown, of: readonly string[]) => x === undefined || of.includes(x as string);
  return (
    one(a.objective, OBJECTIVES) &&
    one(a.level, RNCP_LEVELS) &&
    one(a.partner, PARTNERS) &&
    (a.speciality === undefined || Object.hasOwn(SPECIALITIES, String(a.speciality)))
  );
};

export function reportErrors(p: unknown): string[] {
  const r = (p ?? {}) as Partial<Record<keyof ReportPayload, unknown>>;
  const errors: string[] = [];
  const all = (k: keyof ReportPayload, ok: (v: unknown) => boolean) => {
    if (!entries(r[k])?.every(([id, v]) => id.length <= 200 && ok(v))) errors.push(k);
  };
  all('people', (v) => TRAINEE_STATUSES.includes(v as never));
  all('trainers', (v) => TRAINER_KINDS.includes(v as never));
  all('trainings', isAnswers);
  const m = r.startMonth;
  if (m !== undefined && !(Number.isInteger(m) && (m as number) >= 1 && (m as number) <= 12))
    errors.push('startMonth');
  return errors;
}

const certifies = (e: DomainEvent, state: StateView) =>
  can(state, e.context.tenant, e.actor, 'time.certify');

const sealForLearner = (_: unknown, e: DomainEvent) => `member:${e.object.id}`;

export const timekeepingModule = defineModule({
  id: TIMEKEEPING,
  eventTypes: {
    // Sealed: only the envelope is checked. A learner records their own time only.
    'timekeeping.time.recorded': {
      verb: Verbs.attended,
      validate: timeErrors,
      authorize: (e, state) =>
        e.object.kind === 'learner' &&
        e.actor === e.object.id &&
        !!memberOf(state, e.context.tenant, e.actor),
      sealWith: sealForLearner,
    },
    'timekeeping.provider.updated': {
      verb: Verbs.updated,
      validate: providerErrors,
      authorize: certifies,
    },
    'timekeeping.certificate.issued': {
      verb: Verbs.completed,
      validate: certificateErrors,
      authorize: (e, state) =>
        e.object.kind === 'learner' &&
        certifies(e, state) &&
        !!memberOf(state, e.context.tenant, e.object.id),
      sealWith: sealForLearner,
    },
    // The learner may have left since: only the right to certify counts.
    'timekeeping.certificate.revoked': {
      verb: Verbs.updated,
      validate: revocationErrors,
      authorize: (e, state) => e.object.kind === 'learner' && certifies(e, state),
      sealWith: sealForLearner,
    },
    'timekeeping.certificate.proved': {
      verb: Verbs.updated,
      validate: proofErrors,
      authorize: (e, state) => e.object.kind === 'learner' && certifies(e, state),
      sealWith: sealForLearner,
    },
    // Statuses such as looking for a job are personal: sealed for the staff.
    'timekeeping.report.answered': {
      verb: Verbs.updated,
      validate: reportErrors,
      authorize: (e, state) =>
        e.object.kind === 'report' && /^20\d\d$/.test(e.object.id) && certifies(e, state),
      sealWith: () => 'staff',
    },
    // Requests hold names and employers: sealed for the staff, who prepare and sign.
    'timekeeping.request.sent': {
      verb: Verbs.created,
      validate: requestErrors,
      authorize: (e, state) =>
        e.object.kind === 'certificate-request' &&
        can(state, e.context.tenant, e.actor, 'sessions.manage'),
      sealWith: () => 'staff',
    },
    'timekeeping.request.returned': {
      verb: Verbs.updated,
      validate: (p) => {
        const note = (p as { note?: unknown } | undefined)?.note;
        return typeof note === 'string' && note.trim() && note.length <= 500 ? [] : ['note'];
      },
      authorize: certifies,
      sealWith: () => 'staff',
    },
    'timekeeping.request.withdrawn': {
      verb: Verbs.deleted,
      authorize: (e, state) => can(state, e.context.tenant, e.actor, 'sessions.manage'),
    },
  },
  projections: [timekeepingProjection],
});
