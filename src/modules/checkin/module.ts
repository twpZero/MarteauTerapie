import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { learnersOf, sessionOf } from '../classroom';
import { CHECKIN, checkinProjection } from './state';
import { OPINIONS, type OpinionPayload, type OpinionWhen, type PlacementPayload } from './types';

const between = (v: unknown, min: number, max: number) =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

export function placementErrors(p: unknown): string[] {
  const { moment, ratings } = (p ?? {}) as Partial<Record<keyof PlacementPayload, unknown>>;
  const errors: string[] = [];
  if (moment !== 'before' && moment !== 'after') errors.push('moment');
  const entries = ratings && typeof ratings === 'object' ? Object.entries(ratings) : [];
  if (
    entries.length === 0 ||
    entries.length > 100 ||
    !entries.every(([id, v]) => id.length <= 200 && between(v, 1, 4))
  )
    errors.push('ratings');
  return errors;
}

export function opinionErrors(p: unknown): string[] {
  const { when, scores, comment } = (p ?? {}) as Partial<Record<keyof OpinionPayload, unknown>>;
  const items: readonly string[] | undefined = Object.hasOwn(OPINIONS, String(when))
    ? OPINIONS[when as OpinionWhen]
    : undefined;
  if (!items) return ['when'];
  const errors: string[] = [];
  const entries = scores && typeof scores === 'object' ? Object.entries(scores) : [];
  if (!entries.length || !entries.every(([id, v]) => items.includes(id) && between(v, 1, 5)))
    errors.push('scores');
  if (comment !== undefined && (typeof comment !== 'string' || comment.length > 2000))
    errors.push('comment is at most 2000 characters');
  return errors;
}

/** Learners speak for themselves, about sessions they are expected at. */
const asLearner = (e: DomainEvent, state: StateView) => {
  const session = sessionOf(state, e.context.tenant, e.object.id);
  return !!session && !session.cancelled && learnersOf(state, session).includes(e.actor);
};
const forSelf = (_p: unknown, e: DomainEvent) => `member:${e.actor}`;

export const checkinModule = defineModule({
  id: CHECKIN,
  eventTypes: {
    'checkin.skills.placed': {
      verb: Verbs.reviewed,
      validate: placementErrors,
      authorize: asLearner,
      sealWith: forSelf,
    },
    'checkin.opinion.given': {
      verb: Verbs.reviewed,
      validate: opinionErrors,
      authorize: asLearner,
      sealWith: forSelf,
    },
  },
  projections: [checkinProjection],
});
