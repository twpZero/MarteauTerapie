import { useState } from 'react';
import { isSealedPayload } from '@/core';
import { keyringOf } from '@/modules/keyring';
import { statsScope, type StatsScope } from '@/modules/stats';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** What the signed-in user may see statistics of. */
export function useStatsScope(): StatsScope {
  const { tenantId, userId } = useOrg();
  return useRuntimeState((r) => statsScope(r.state, tenantId, userId));
}

/** One clock per page, so every figure on it agrees. */
export function useNow(): Date {
  const [now] = useState(() => new Date());
  return now;
}

/**
 * Private records about these learners that this device cannot open yet: they are left
 * out of the figures until its keys arrive.
 */
export function useLockedRecords(learners: string[]): number {
  const { tenantId } = useOrg();
  return useRuntimeState((r) => {
    const keys = keyringOf(r.state, tenantId).keys;
    const wanted = new Set(learners);
    return r.log().filter((e) => {
      if (e.status !== 'sealed' || e.event.context.tenant !== tenantId) return false;
      const p = e.event.payload;
      const member = isSealedPayload(p) ? keys[p.sealed.keyId]?.member : undefined;
      return !!member && wanted.has(member);
    }).length;
  });
}
