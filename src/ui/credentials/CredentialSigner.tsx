import { useEffect, useRef } from 'react';
import {
  buildCredential,
  credentialDrafts,
  issuerOf,
  learnerKey,
  pendingRequests,
} from '@/modules/credentials';
import { awardOf, tenantRecognition } from '@/modules/recognition';
import { can, tenancyOf } from '@/modules/tenancy';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { issuerKeyName, signCredential } from './proofs';

/**
 * Runs on the device that holds the organisation's issuer key: signs credential requests
 * as they arrive, while an owner or admin is signed in.
 */
export function CredentialSigner({ tenantId, userId }: { tenantId: string; userId: string }) {
  const runtime = useRuntime();
  const { device } = useSession();
  const inFlight = useRef(new Set<string>());
  const work = useRuntimeState((r) => {
    const issuer = issuerOf(r.state, tenantId);
    if (!issuer || !can(r.state, tenantId, userId, 'credentials.issue')) return [];
    return pendingRequests(r.state, tenantId).map((q) => q.id);
  });
  const key = device.keys.get(issuerKeyName(tenantId));

  useEffect(() => {
    if (!key) return;
    for (const id of work) {
      if (inFlight.current.has(id)) continue;
      inFlight.current.add(id);
      void (async () => {
        const state = runtime.state;
        const issuer = issuerOf(state, tenantId);
        const request = pendingRequests(state, tenantId).find((q) => q.id === id);
        if (!issuer || !request || issuer.publicKey !== key.publicKey) return;
        const badge = tenantRecognition(state, tenantId).badges[request.badge];
        const learner = learnerKey(state, request.user);
        const award = awardOf(state, tenantId, request.user, request.badge);
        if (!badge || !learner || !award || award.revoked) return;
        const credential = await signCredential(
          buildCredential({
            tenant: tenantId,
            organisation: tenancyOf(state).tenants[tenantId]?.name ?? tenantId,
            issuerKey: issuer.publicKey,
            badge,
            learnerKey: learner,
            request: id,
            awardedAt: award.at,
          }),
          key,
        );
        await runtime.dispatch(credentialDrafts.issue(userId, tenantId, id, credential));
      })()
        .catch((e: unknown) => console.warn('Could not sign a credential', e))
        .finally(() => inFlight.current.delete(id));
    }
  }, [work, key, runtime, tenantId, userId]);

  return null;
}
