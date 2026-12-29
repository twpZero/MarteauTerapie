import { useEffect, useRef } from 'react';
import { buildTrainingCredential, issuerOf, learnerKey, signDocument } from '@/modules/credentials';
import { can, legalNameOf, tenancyOf } from '@/modules/tenancy';
import {
  certificateReference,
  certificateTitle,
  timekeepingDrafts,
  timekeepingOf,
  unproven,
  validUntil,
} from '@/modules/timekeeping';
import { useDisplayNames } from '../common/names';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { issuerKeyName, signCredential } from './proofs';

/**
 * Runs on the device that holds the organisation's key: makes every signed certificate
 * checkable by anyone, whoever signed it and on whichever device.
 */
export function DocumentSigner({ tenantId, userId }: { tenantId: string; userId: string }) {
  const runtime = useRuntime();
  const { device } = useSession();
  const display = useDisplayNames();
  const names = useRef(display);
  const inFlight = useRef(new Set<string>());
  const key = device.keys.get(issuerKeyName(tenantId));
  const work = useRuntimeState((r) => {
    const issuer = issuerOf(r.state, tenantId);
    if (!issuer || issuer.publicKey !== key?.publicKey) return [];
    if (!can(r.state, tenantId, userId, 'time.certify')) return [];
    return unproven(r.state, tenantId).map((c) => c.id);
  });
  useEffect(() => {
    names.current = display;
  });

  useEffect(() => {
    if (!key) return;
    const todo = work.filter((id) => !inFlight.current.has(id));
    for (const id of todo) inFlight.current.add(id);
    void (async () => {
      // One after the other: the first run may have years of certificates to go through
      for (const id of todo) {
        try {
          const c = timekeepingOf(runtime.state, tenantId).certificates[id];
          if (!c) continue;
          const until = validUntil(c);
          const claims = {
            reference: certificateReference(c.id),
            name:
              c.learnerName ??
              legalNameOf(runtime.state, tenantId, c.learner) ??
              names.current(c.learner),
            training: certificateTitle(runtime.state, c),
            from: c.from,
            to: c.to,
            minutes: c.minutes,
            provider:
              (c.provider ?? timekeepingOf(runtime.state, tenantId).provider).name ??
              tenancyOf(runtime.state).tenants[tenantId]?.name ??
              tenantId,
            signed: c.at.slice(0, 10),
            ...(c.certification ? { certification: c.certification } : {}),
            ...(until ? { until } : {}),
          };
          const learner = learnerKey(runtime.state, c.learner);
          const [token, credential] = await Promise.all([
            signDocument(claims, key),
            signCredential(
              buildTrainingCredential({
                tenant: tenantId,
                issuerKey: key.publicKey,
                certificate: c.id,
                training: c.batch ?? c.id,
                at: c.at,
                claims,
                ...(learner ? { learnerKey: learner } : {}),
              }),
              key,
            ),
          ]);
          await runtime.dispatch(
            timekeepingDrafts.prove(userId, tenantId, c.learner, {
              certificate: id,
              token,
              credential,
            }),
          );
        } catch (e) {
          console.warn('Could not make a certificate checkable', e);
        } finally {
          inFlight.current.delete(id);
        }
      }
    })();
  }, [work, key, runtime, tenantId, userId]);

  return null;
}
