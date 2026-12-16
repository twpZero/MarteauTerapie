import { defineProjection, type StateView } from '@/core';
import type { LiveSession } from '../classroom';
import { alignmentsFor, tenantOf } from '../competency';
import {
  RATING_POINTS,
  type AssessmentState,
  type AssessmentTenant,
  type PointsDue,
  type Rating,
  type RatingPayload,
} from './types';

export const ASSESSMENT = 'assessment';

const EMPTY: AssessmentTenant = { ratings: {} };

export const assessmentOf = (state: StateView, tenant: string): AssessmentTenant =>
  state.get<AssessmentState>(ASSESSMENT).tenants[tenant] ?? EMPTY;

export const assessmentProjection = defineProjection<AssessmentState>({
  name: ASSESSMENT,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    if (e.type !== 'assessment.skills.rated') return s;
    const tenant = e.context.tenant;
    const session = e.object.id;
    const p = e.payload as RatingPayload;
    const t = s.tenants[tenant] ?? EMPTY;
    const mine = { ...(t.ratings[session]?.[p.learner] ?? {}) };
    for (const [competency, rating] of Object.entries(p.ratings)) {
      const previous = mine[competency]?.rating ?? 0;
      if (rating === previous) continue;
      mine[competency] = { rating, previous, event: e.id, by: e.actor, at: e.time };
    }
    return {
      tenants: {
        ...s.tenants,
        [tenant]: {
          ratings: { ...t.ratings, [session]: { ...t.ratings[session], [p.learner]: mine } },
        },
      },
    };
  },
});

/** A learner's latest ratings in a session, by competency. */
export const ratingsIn = (
  state: StateView,
  tenant: string,
  session: string,
  learner: string,
): Record<string, Rating> => assessmentOf(state, tenant).ratings[session]?.[learner] ?? {};

/** Every rating a learner received, newest first, with its session. */
export function ratingsOf(
  state: StateView,
  tenant: string,
  learner: string,
): (Rating & { session: string; competency: string })[] {
  return Object.entries(assessmentOf(state, tenant).ratings)
    .flatMap(([session, byLearner]) =>
      Object.entries(byLearner[learner] ?? {}).map(([competency, r]) => ({
        ...r,
        session,
        competency,
      })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * What an assessment changed, in points: a better rating in the same session tops up the
 * points of the earlier one, a lower one or a withdrawal takes the difference back.
 */
export function pointsDue(
  state: StateView,
  tenant: string,
  session: string,
  learner: string,
  event: string,
): PointsDue[] {
  return Object.entries(ratingsIn(state, tenant, session, learner))
    .filter(([, r]) => r.event === event)
    .map(([competency, r]) => ({
      user: learner,
      competency,
      delta: (RATING_POINTS[r.rating] ?? 0) - (RATING_POINTS[r.previous] ?? 0),
      rating: r.rating,
    }))
    .filter((p) => p.delta !== 0);
}

/**
 * Competencies a session works on: those it names and those aligned with its course, if
 * still active in the organisation's framework.
 */
export function focusOf(state: StateView, tenant: string, session: LiveSession): string[] {
  const t = tenantOf(state, tenant);
  const aligned = session.course
    ? alignmentsFor(state, tenant, { kind: 'course', id: session.course }).map((a) => a.competency)
    : [];
  return [...new Set([...(session.focus ?? []), ...aligned])].filter(
    (id) => t.competencies[id] && !t.competencies[id].archived,
  );
}
