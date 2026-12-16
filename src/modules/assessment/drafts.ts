import type { EventDraft } from '@/core';
import type { RatingPayload } from './types';

export const assessmentDrafts = {
  rate: (actor: string, tenant: string, session: string, payload: RatingPayload): EventDraft => ({
    type: 'assessment.skills.rated',
    actor,
    object: { kind: 'session', id: session },
    context: { tenant, scope: { kind: 'tenant' } },
    payload,
  }),
};
