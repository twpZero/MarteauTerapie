import { defineModule, Verbs, type DomainEvent, type Rule, type StateView } from '@/core';
import { canRunSession, learnersOf, sessionOf } from '../classroom';
import { tenantOf } from '../competency';
import { ASSESSMENT, assessmentProjection, pointsDue } from './state';
import { MAX_RATINGS, type RatingPayload } from './types';

const isId = (v: unknown) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);

export function ratingErrors(p: unknown): string[] {
  const v = (p ?? {}) as Partial<Record<keyof RatingPayload, unknown>>;
  const errors: string[] = [];
  if (!isId(v.learner)) errors.push('learner');
  const ratings = v.ratings;
  if (!ratings || typeof ratings !== 'object' || Array.isArray(ratings)) {
    return [...errors, 'ratings'];
  }
  const entries = Object.entries(ratings);
  if (entries.length === 0 || entries.length > MAX_RATINGS) {
    errors.push(`rate 1 to ${MAX_RATINGS} competencies`);
  }
  for (const [competency, rating] of entries) {
    if (competency.length > 200) errors.push('competency id');
    if (!Number.isInteger(rating) || (rating as number) < 0 || (rating as number) > 4) {
      errors.push(`${competency}: rating from 0 to 4`);
    }
  }
  return errors;
}

/**
 * The session's teachers rate learners expected in it, once it has started, on
 * competencies of the organisation's framework.
 */
function canRate(e: DomainEvent, state: StateView): boolean {
  const tenant = e.context.tenant;
  const p = e.payload as RatingPayload;
  const session = sessionOf(state, tenant, e.object.id);
  if (!session || session.cancelled || !canRunSession(state, tenant, e.actor, session)) {
    return false;
  }
  if (Date.parse(e.time) < Date.parse(session.start)) return false;
  if (p.learner === e.actor || !learnersOf(state, session).includes(p.learner)) return false;
  const { competencies } = tenantOf(state, tenant);
  return Object.keys(p.ratings).every((id) => competencies[id] && !competencies[id].archived);
}

const rules: Rule[] = [
  {
    id: 'assessment.points',
    description: 'Ratings given in a live session turn into aptitude points.',
    when: { type: 'assessment.skills.rated' },
    forEach: {
      query: 'assessment.pointsDue',
      args: {
        tenant: '{{event.context.tenant}}',
        session: '{{event.object.id}}',
        learner: '{{event.payload.learner}}',
        event: '{{event.id}}',
      },
    },
    then: [
      {
        type: 'competency.points.adjusted',
        object: { kind: 'competency', id: '{{item.competency}}' },
        payload: {
          user: '{{item.user}}',
          delta: '{{item.delta}}',
          session: '{{event.object.id}}',
          rating: '{{item.rating}}',
        },
      },
    ],
  },
];

export const assessmentModule = defineModule({
  id: ASSESSMENT,
  eventTypes: {
    'assessment.skills.rated': {
      verb: Verbs.reviewed,
      validate: ratingErrors,
      authorize: canRate,
    },
  },
  projections: [assessmentProjection],
  queries: {
    'assessment.pointsDue': (state, a) =>
      pointsDue(state, String(a.tenant), String(a.session), String(a.learner), String(a.event)),
  },
  rules,
});
