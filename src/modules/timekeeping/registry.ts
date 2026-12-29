import type { StateView } from '@/core';
import { catalogOf } from '../catalog';
import { timekeepingOf } from './state';
import type { Certificate } from './types';

/**
 * A short reference to read out or type in, taken from the certificate's id. Not a running
 * number: two devices signing offline would hand out the same one.
 */
export function certificateReference(id: string): string {
  const tail = id
    .replace(/[^a-z0-9]/gi, '')
    .slice(-8)
    .toUpperCase()
    .padStart(8, '0');
  return `MT-${tail.slice(0, 4)}-${tail.slice(4)}`;
}

/** Whether a certificate still stands: neither withdrawn nor corrected by another. */
export const inForce = (c: Certificate) => !c.revoked && !c.replacedBy;

/** The training as a certificate names it; older ones only point at a course or path. */
export function certificateTitle(state: StateView, c: Certificate): string {
  if (c.title) return c.title;
  const { courses, paths } = catalogOf(state);
  return (c.course ? courses[c.course]?.title : c.path ? paths[c.path]?.title : undefined) ?? '';
}

/** Certificates of one training signed together. */
export interface CertificateBatch {
  key: string;
  title: string;
  from: string;
  to: string;
  /** When the last one was signed */
  at: string;
  certificates: Certificate[];
}

/** Older certificates carry no batch: the same training signed on the same day is one. */
const batchKey = (c: Certificate) =>
  c.batch ?? [c.course ?? c.path ?? c.group ?? '', c.title ?? '', c.at.slice(0, 10)].join('|');

/**
 * Certificates grouped by training, the latest first. `learners` narrows them to the
 * people the viewer may see; without it every certificate counts, former members' too.
 */
export function certificateBatches(
  state: StateView,
  tenant: string,
  learners?: readonly string[],
): CertificateBatch[] {
  const seen = learners && new Set(learners);
  const batches = new Map<string, Certificate[]>();
  for (const c of Object.values(timekeepingOf(state, tenant).certificates)) {
    if (seen && !seen.has(c.learner)) continue;
    const key = batchKey(c);
    batches.set(key, [...(batches.get(key) ?? []), c]);
  }
  return [...batches]
    .map(([key, certificates]) => ({
      key,
      title: certificateTitle(state, certificates[0]!),
      from: certificates.map((c) => c.from).sort()[0]!,
      to: certificates
        .map((c) => c.to)
        .sort()
        .at(-1)!,
      at: certificates
        .map((c) => c.at)
        .sort()
        .at(-1)!,
      certificates,
    }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** The certificates signed together with this one, itself included. */
export function batchOf(state: StateView, tenant: string, id: string): Certificate[] {
  const c = timekeepingOf(state, tenant).certificates[id];
  if (!c) return [];
  const key = batchKey(c);
  return Object.values(timekeepingOf(state, tenant).certificates).filter(
    (x) => batchKey(x) === key,
  );
}

/** Certificates in force that nobody outside can check yet, the latest first. */
export const unproven = (state: StateView, tenant: string): Certificate[] =>
  Object.values(timekeepingOf(state, tenant).certificates)
    .filter((c) => inForce(c) && !c.proof)
    .sort((a, b) => b.at.localeCompare(a.at));

/** What was chosen the last time a training of that name was certified, to start from. */
export function lastChoices(
  state: StateView,
  tenant: string,
  title: string,
): Pick<Certificate, 'certification' | 'validYears'> {
  const named = title.trim().toLocaleLowerCase();
  const last = Object.values(timekeepingOf(state, tenant).certificates)
    .filter((c) => inForce(c) && certificateTitle(state, c).trim().toLocaleLowerCase() === named)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return {
    ...(last?.certification ? { certification: last.certification } : {}),
    ...(last?.validYears ? { validYears: last.validYears } : {}),
  };
}
