import { useEffect, useRef } from 'react';
import {
  classroomDrafts as c,
  classroomOf,
  codeMatches,
  type SignedPresence,
} from '@/modules/classroom';
import { useRuntime, useRuntimeState } from '../../runtime/RuntimeProvider';

/**
 * Runs on the devices of a session's trainers: confirms the learners who signed with the
 * code, as their signatures arrive. Those with a wrong or old code wait on the sign-in page.
 */
export function PresenceConfirmer({ tenantId, userId }: { tenantId: string; userId: string }) {
  const runtime = useRuntime();
  const seen = useRef(new Set<string>());
  const work = useRuntimeState((r) => {
    const room = classroomOf(r.state, tenantId);
    return Object.entries(room.waiting).flatMap(([id, waiting]) => {
      const session = room.sessions[id];
      const secrets = room.signIn[id];
      return session && !session.cancelled && secrets && session.teachers.includes(userId)
        ? waiting.map((signed) => ({ session, secrets, signed }))
        : [];
    });
  });

  useEffect(() => {
    for (const { session, secrets, signed } of work) {
      // Another secret may arrive later, from a co-trainer's device
      const key = `${signed.id}:${secrets.length}`;
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      void confirm(signed).catch((e: unknown) => {
        seen.current.delete(key);
        console.warn('Could not confirm a signature', e);
      });
      async function confirm({ id, learner }: SignedPresence) {
        if (!(await codeMatches(secrets, session, signed))) return;
        await runtime.dispatch(c.confirm(userId, tenantId, session.id, { learner, signature: id }));
      }
    }
  }, [work, runtime, tenantId, userId]);

  return null;
}
