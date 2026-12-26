import type { EventDraft } from '@/core';
import type { OpinionPayload, PlacementPayload } from './types';

const draft =
  <P>(type: string) =>
  (actor: string, tenant: string, session: string, payload: P): EventDraft => ({
    type,
    actor,
    object: { kind: 'session', id: session },
    context: { tenant, scope: { kind: 'tenant' } },
    payload,
  });

export const checkinDrafts = {
  place: draft<PlacementPayload>('checkin.skills.placed'),
  opinion: draft<OpinionPayload>('checkin.opinion.given'),
};
