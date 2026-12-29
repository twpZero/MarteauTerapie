import { defineProjection, type StateView } from '@/core';
import {
  CLOCK_SKEW_MS,
  type Certificate,
  type CertificatePayload,
  type ProviderSettings,
  type ProofPayload,
  type ReportPayload,
  type RequestPayload,
  type RevocationPayload,
  type TimekeepingState,
  type TimekeepingTenant,
  type TimePayload,
} from './types';

export const TIMEKEEPING = 'timekeeping';

const EMPTY: TimekeepingTenant = {
  provider: {},
  time: {},
  certificates: {},
  requests: {},
  report: { years: {} },
};

export const timekeepingOf = (state: StateView, tenant: string): TimekeepingTenant =>
  state.get<TimekeepingState>(TIMEKEEPING).tenants[tenant] ?? EMPTY;

const update = (
  s: TimekeepingState,
  tenant: string,
  f: (t: TimekeepingTenant) => TimekeepingTenant,
): TimekeepingState => ({ tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? EMPTY) } });

const trimmed = (p: ProviderSettings): ProviderSettings =>
  Object.fromEntries(
    Object.entries(p)
      .filter(([, v]) => typeof v === 'string' && v.trim())
      .map(([k, v]) => [k, (v as string).trim()]),
  );

export const timekeepingProjection = defineProjection<TimekeepingState>({
  name: TIMEKEEPING,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const tenant = e.context.tenant;
    switch (e.type) {
      case 'timekeeping.time.recorded': {
        const p = e.payload as TimePayload;
        // A record that ends after it was signed comes from a clock running ahead.
        if (Date.parse(p.end) > Date.parse(e.time) + CLOCK_SKEW_MS) return s;
        const learner = e.object.id;
        return update(s, tenant, (t) => ({
          ...t,
          time: { ...t.time, [learner]: [...(t.time[learner] ?? []), { ...p, id: e.id }] },
        }));
      }
      case 'timekeeping.provider.updated':
        return update(s, tenant, (t) => ({
          ...t,
          provider: trimmed(e.payload as ProviderSettings),
        }));
      case 'timekeeping.certificate.issued': {
        const certificate: Certificate = {
          ...(e.payload as CertificatePayload),
          id: e.id,
          learner: e.object.id,
          by: e.actor,
          at: e.time,
        };
        return update(s, tenant, (t) => {
          const old = certificate.replaces ? t.certificates[certificate.replaces] : undefined;
          return {
            ...t,
            certificates: {
              ...t.certificates,
              // Only the same person's certificate, and the first correction wins
              ...(old && old.learner === certificate.learner && !old.replacedBy
                ? { [old.id]: { ...old, replacedBy: e.id } }
                : {}),
              [e.id]: certificate,
            },
          };
        });
      }
      case 'timekeeping.certificate.revoked': {
        const p = e.payload as RevocationPayload;
        return update(s, tenant, (t) => {
          const c = t.certificates[p.certificate];
          if (!c || c.learner !== e.object.id || c.revoked) return t;
          const revoked = { by: e.actor, at: e.time, reason: p.reason.trim() };
          return { ...t, certificates: { ...t.certificates, [c.id]: { ...c, revoked } } };
        });
      }
      case 'timekeeping.certificate.proved': {
        const { certificate, token, credential } = e.payload as ProofPayload;
        return update(s, tenant, (t) => {
          const c = t.certificates[certificate];
          if (!c || c.learner !== e.object.id) return t;
          const proof = { token, credential };
          return { ...t, certificates: { ...t.certificates, [c.id]: { ...c, proof } } };
        });
      }
      case 'timekeeping.request.sent': {
        const id = e.object.id;
        return update(s, tenant, (t) => {
          // Sending it again replaces it, for whoever prepared it
          if (t.requests[id] && t.requests[id].by !== e.actor) return t;
          const p = e.payload as RequestPayload;
          const request = { ...p, title: p.title.trim(), id, by: e.actor, at: e.time };
          return { ...t, requests: { ...t.requests, [id]: request } };
        });
      }
      case 'timekeeping.request.returned': {
        const { note } = e.payload as { note: string };
        return update(s, tenant, (t) => {
          const r = t.requests[e.object.id];
          if (!r || r.returned) return t;
          const returned = { by: e.actor, at: e.time, note: note.trim() };
          return { ...t, requests: { ...t.requests, [r.id]: { ...r, returned } } };
        });
      }
      case 'timekeeping.report.answered': {
        const { startMonth, ...p } = e.payload as ReportPayload;
        const year = e.object.id;
        return update(s, tenant, (t) => {
          const old = t.report.years[year];
          const answers = {
            people: { ...old?.people, ...p.people },
            trainers: { ...old?.trainers, ...p.trainers },
            // One question at a time: two answers given in a row both stay
            trainings: Object.entries(p.trainings ?? {}).reduce(
              (all, [key, said]) => ({ ...all, [key]: { ...all[key], ...said } }),
              old?.trainings ?? {},
            ),
          };
          const report = {
            ...t.report,
            ...(startMonth ? { startMonth } : {}),
            years: { ...t.report.years, [year]: answers },
          };
          return { ...t, report };
        });
      }
      case 'timekeeping.request.withdrawn':
        return update(s, tenant, (t) => {
          const { [e.object.id]: r, ...requests } = t.requests;
          return r?.by === e.actor ? { ...t, requests } : t;
        });
      default:
        return s;
    }
  },
});
