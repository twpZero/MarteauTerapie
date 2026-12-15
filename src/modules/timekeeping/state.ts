import { defineProjection, type StateView } from '@/core';
import {
  CLOCK_SKEW_MS,
  type Certificate,
  type CertificatePayload,
  type ProviderSettings,
  type TimekeepingState,
  type TimekeepingTenant,
  type TimePayload,
} from './types';

export const TIMEKEEPING = 'timekeeping';

const EMPTY: TimekeepingTenant = { provider: {}, time: {}, certificates: {} };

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
        return update(s, tenant, (t) => ({
          ...t,
          certificates: { ...t.certificates, [e.id]: certificate },
        }));
      }
      default:
        return s;
    }
  },
});
