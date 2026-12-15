import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { can, memberOf } from '../tenancy';
import { TIMEKEEPING, timekeepingProjection } from './state';
import {
  ACTIVITIES,
  MAX_ACTIVE_SECONDS,
  MODALITIES,
  type CertificatePayload,
  type ProviderSettings,
  type TimePayload,
} from './types';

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
  for (const field of ['course', 'lesson', 'exercise'] as const) {
    if (t[field] !== undefined && !isRef(t[field])) errors.push(field);
  }
  if (t.activity !== 'range' && (t.course === undefined || t.lesson === undefined)) {
    errors.push('a lesson or lab needs its course and lesson');
  }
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

export function certificateErrors(p: unknown): string[] {
  const c = (p ?? {}) as Partial<Record<keyof CertificatePayload, unknown>>;
  const errors: string[] = [];
  if (!isRef(c.course)) errors.push('course');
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
  },
  projections: [timekeepingProjection],
});
