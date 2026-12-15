import { createContext, useContext, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { DomainEvent, EventDraft } from '@/core';
import type { Tenant } from '@/modules/tenancy';
import { useRuntime } from '../runtime/RuntimeProvider';
import { useSession } from './SessionProvider';

interface Org {
  userId: string;
  tenantId: string;
  tenant: Tenant;
  dispatch: (draft: EventDraft) => Promise<DomainEvent>;
}

const Ctx = createContext<Org | null>(null);

/** Renders children only with an active profile and organisation. */
export function RequireOrg({ children }: { children: ReactNode }) {
  const runtime = useRuntime();
  const { user, tenant } = useSession();
  if (!user || !tenant) return <Navigate to="/" replace />;
  const org: Org = {
    userId: user.id,
    tenantId: tenant.id,
    tenant,
    dispatch: (draft) => runtime.dispatch(draft),
  };
  return <Ctx.Provider value={org}>{children}</Ctx.Provider>;
}

export function useOrg(): Org {
  const org = useContext(Ctx);
  if (!org) throw new Error('useOrg must be used inside RequireOrg');
  return org;
}
