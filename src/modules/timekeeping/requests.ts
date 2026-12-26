import type { StateView } from '@/core';
import { certificateParts, trainingPeriod } from './trainings';
import { timekeepingOf } from './state';
import type { CertificateRequest } from './types';

/** Certificates signed for a request carry its id as their batch. */
export const signedFor = (state: StateView, tenant: string, request: string): Set<string> =>
  new Set(
    Object.values(timekeepingOf(state, tenant).certificates)
      .filter((c) => c.batch === request)
      .map((c) => c.learner),
  );

/**
 * The people of a request still to be signed for. Worked out from what is certified, so
 * signing that stopped half way leaves the rest, and nobody has to close a request.
 */
export function leftToSign(state: StateView, tenant: string, r: CertificateRequest): string[] {
  const signed = signedFor(state, tenant, r.id);
  const people = r.monthly ? r.people : r.people.filter((p) => !signed.has(p.learner));
  if (!people.length) return [];
  const content = {
    sessions: r.sessions,
    courses: r.courses,
    ...(r.open ? { open: true } : {}),
  };
  const period =
    r.from || r.to
      ? { ...(r.from ? { from: r.from } : {}), ...(r.to ? { to: r.to } : {}) }
      : trainingPeriod(state, tenant, content);
  return people
    .map((p) => p.learner)
    .filter((u) =>
      certificateParts(state, tenant, u, content, { period, monthly: !!r.monthly }).some(
        (part) => !part.signed && part.time.realised > 0,
      ),
    );
}

export interface OpenRequest {
  request: CertificateRequest;
  left: string[];
}

const open = (state: StateView, tenant: string, keep: (r: CertificateRequest) => boolean) =>
  Object.values(timekeepingOf(state, tenant).requests)
    .filter(keep)
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((request) => ({ request, left: leftToSign(state, tenant, request) }))
    .filter((x): x is OpenRequest => x.left.length > 0);

/** Requests waiting for a signature, the oldest first. */
export const requestsToSign = (state: StateView, tenant: string): OpenRequest[] =>
  open(state, tenant, (r) => !r.returned);

/** Someone's own requests: waiting, or sent back to them with a note. */
export const requestsBy = (state: StateView, tenant: string, user: string): OpenRequest[] =>
  open(state, tenant, (r) => r.by === user);
