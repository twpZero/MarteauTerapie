import type { EventDraft } from '@/core';
import type {
  CertificatePayload,
  ProviderSettings,
  ProofPayload,
  ReportPayload,
  RequestPayload,
  RevocationPayload,
  TimePayload,
} from './types';

const context = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });
const learner = (id: string) => ({ kind: 'learner', id });
const request = (id: string) => ({ kind: 'certificate-request', id });

export const timekeepingDrafts = {
  /** Time measured on the learner's own device. */
  record: (actor: string, tenant: string, time: TimePayload): EventDraft => ({
    type: 'timekeeping.time.recorded',
    actor,
    object: learner(actor),
    context: context(tenant),
    payload: time,
  }),
  provider: (actor: string, tenant: string, provider: ProviderSettings): EventDraft => ({
    type: 'timekeeping.provider.updated',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: context(tenant),
    payload: provider,
  }),
  certify: (
    actor: string,
    tenant: string,
    learnerId: string,
    certificate: CertificatePayload,
  ): EventDraft => ({
    type: 'timekeeping.certificate.issued',
    actor,
    object: learner(learnerId),
    context: context(tenant),
    payload: certificate,
  }),
  revoke: (
    actor: string,
    tenant: string,
    learnerId: string,
    revocation: RevocationPayload,
  ): EventDraft => ({
    type: 'timekeeping.certificate.revoked',
    actor,
    object: learner(learnerId),
    context: context(tenant),
    payload: revocation,
  }),
  /** Adds what anyone needs to check a certificate, signed with the organisation's key. */
  prove: (actor: string, tenant: string, learnerId: string, proof: ProofPayload): EventDraft => ({
    type: 'timekeeping.certificate.proved',
    actor,
    object: learner(learnerId),
    context: context(tenant),
    payload: proof,
  }),
  /** What the report of the accounting year ending in `year` needs, all or part of it. */
  report: (actor: string, tenant: string, year: number, answers: ReportPayload): EventDraft => ({
    type: 'timekeeping.report.answered',
    actor,
    object: { kind: 'report', id: String(year) },
    context: context(tenant),
    payload: answers,
  }),
  /** Certificates checked by a trainer, for an owner or admin to sign. */
  request: (actor: string, tenant: string, id: string, payload: RequestPayload): EventDraft => ({
    type: 'timekeeping.request.sent',
    actor,
    object: request(id),
    context: context(tenant),
    payload,
  }),
  sendBack: (actor: string, tenant: string, id: string, note: string): EventDraft => ({
    type: 'timekeeping.request.returned',
    actor,
    object: request(id),
    context: context(tenant),
    payload: { note },
  }),
  withdraw: (actor: string, tenant: string, id: string): EventDraft => ({
    type: 'timekeeping.request.withdrawn',
    actor,
    object: request(id),
    context: context(tenant),
  }),
};
