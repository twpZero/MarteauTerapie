import type { StateView } from '@/core';
import { classroomOf, learnersOf, type LiveSession } from '../classroom';
import { memberOf } from '../tenancy';
import { dayIn } from './queries';
import { certificateTitle, inForce } from './registry';
import { timekeepingOf } from './state';
import type { Certificate, CertificatePayload } from './types';

/** People and trainers hear of a training to renew this long before. */
export const RENEW_DAYS = 60;
/** Reminders stop this long after it expired; the register still says so. */
const FORGET_DAYS = 90;
const DAY = 86_400_000;

/** Last day a certificate is valid, if its training has to be renewed. */
export function validUntil(c: Pick<CertificatePayload, 'to' | 'validYears'>): string | undefined {
  if (!c.validYears) return undefined;
  const [year, month, day] = c.to.split('-').map(Number) as [number, number, number];
  // The last day of the month when that day doesn't exist: 29 February
  const last = new Date(Date.UTC(year + c.validYears, month, 0)).getUTCDate();
  return new Date(Date.UTC(year + c.validYears, month - 1, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}

export type Standing = 'valid' | 'due' | 'expired' | 'never';

export function standingOf(until: string | undefined, today: string): Standing {
  if (!until || until >= addDays(today, RENEW_DAYS)) return 'valid';
  return until >= today ? 'due' : 'expired';
}

const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);

const fold = (title: string) => title.trim().toLocaleLowerCase();

/** A training held again and again: everyone's certificates for it. */
export interface RepeatedTraining {
  /** Its latest certificate, which names it in addresses */
  id: string;
  title: string;
  latest: Certificate;
  certificates: Certificate[];
}

/** Trainings certified so far, the same title or the same courses making it the same one. */
export function repeatedTrainings(state: StateView, tenant: string): RepeatedTraining[] {
  const all = Object.values(timekeepingOf(state, tenant).certificates)
    .filter(inForce)
    .sort((a, b) => b.to.localeCompare(a.to) || b.at.localeCompare(a.at));
  const keys = new Map<string, RepeatedTraining>();
  const found: RepeatedTraining[] = [];
  for (const c of all) {
    const title = certificateTitle(state, c);
    const courses = c.course ? [c.course] : (c.courses ?? []);
    const names = [`t:${fold(title)}`, ...(courses.length ? [`c:${[...courses].sort()}`] : [])];
    let training = names.map((n) => keys.get(n)).find(Boolean);
    if (!training) {
      training = { id: c.id, title, latest: c, certificates: [] };
      found.push(training);
    }
    training.certificates.push(c);
    for (const n of names) if (!keys.has(n)) keys.set(n, training);
  }
  return found;
}

export interface PersonStanding {
  learner: string;
  standing: Standing;
  /** Their latest certificate for it */
  certificate?: Certificate;
  until?: string;
  /** Already invited to do it again */
  planned?: LiveSession;
}

/** Where each person stands for a training: up to date, to renew, or never trained. */
export function standings(
  state: StateView,
  tenant: string,
  training: RepeatedTraining,
  people: string[],
  now: number,
): PersonStanding[] {
  const today = dayIn(state, tenant, new Date(now).toISOString());
  const courses = training.latest.courses ?? [];
  const next = Object.values(classroomOf(state, tenant).sessions)
    .filter(
      (s) =>
        !s.cancelled &&
        Date.parse(s.end) > now &&
        s.purpose !== 'catchUp' &&
        s.purpose !== 'oneToOne' &&
        (fold(s.title) === fold(training.title) || (!!s.course && courses.includes(s.course))),
    )
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((session) => ({ session, people: new Set(learnersOf(state, session)) }));
  return people.map((learner) => {
    // The latest first
    const certificate = training.certificates.find((c) => c.learner === learner);
    const until = certificate && validUntil(certificate);
    const planned = next.find((s) => s.people.has(learner))?.session;
    return {
      learner,
      standing: certificate ? standingOf(until, today) : 'never',
      ...(certificate ? { certificate } : {}),
      ...(until ? { until } : {}),
      ...(planned ? { planned } : {}),
    };
  });
}

export interface Renewal {
  training: RepeatedTraining;
  /** To renew or just expired, with nothing planned, the first to expire first */
  people: (PersonStanding & { certificate: Certificate; until: string })[];
}

/** Trainings to renew soon, for those whose certificates `sees` lets through. */
export function renewalsDue(
  state: StateView,
  tenant: string,
  now: number,
  sees: (c: Certificate) => boolean,
): Renewal[] {
  const today = dayIn(state, tenant, new Date(now).toISOString());
  return repeatedTrainings(state, tenant)
    .filter((t) => t.certificates.some((c) => c.validYears))
    .flatMap((training) => {
      const holders = [...new Set(training.certificates.map((c) => c.learner))].filter((u) =>
        memberOf(state, tenant, u),
      );
      const people = standings(state, tenant, training, holders, now)
        .flatMap((p) => {
          const { certificate, until, planned, standing } = p;
          return certificate && until && !planned && standing !== 'valid' && sees(certificate)
            ? [{ ...p, certificate, until }]
            : [];
        })
        .filter((p) => p.until >= addDays(today, -FORGET_DAYS))
        .sort((a, b) => a.until.localeCompare(b.until));
      return people.length ? [{ training, people }] : [];
    });
}
