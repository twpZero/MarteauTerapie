import { defineProjection, type DomainEvent, type StateView } from '@/core';
import { groupsOf } from '../groups';
import { memberOf, type Role } from '../tenancy';
import {
  DEFAULT_SETTINGS,
  type CourseRating,
  type FeedbackKind,
  type FeedbackRequest,
  type FeedbackSettings,
  type FeedbackState,
  type Received,
  type Relation,
  type Review,
  type TenantFeedback,
} from './types';

export const FEEDBACK = 'feedback';

const emptyTenant = (): TenantFeedback => ({
  settings: DEFAULT_SETTINGS,
  requests: {},
  reviews: {},
  courseRatings: {},
});
const EMPTY = emptyTenant();

export const feedbackOf = (state: StateView) => state.get<FeedbackState>(FEEDBACK);
export const tenantFeedback = (state: StateView, tenant: string): TenantFeedback =>
  feedbackOf(state).tenants[tenant] ?? EMPTY;

// ---- projection ---------------------------------------------------------------------

type Payload = Record<string, unknown>;

function inTenant(
  s: FeedbackState,
  tenant: string,
  f: (t: TenantFeedback) => TenantFeedback,
): FeedbackState {
  return { tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? emptyTenant()) } };
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const strings = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
const optional = <K extends string>(key: K, v: unknown) =>
  typeof v === 'string' && v.trim() ? ({ [key]: v.trim() } as Record<K, string>) : {};

function request(e: DomainEvent): FeedbackRequest {
  const p = e.payload as Payload;
  return {
    id: e.object.id,
    requester: e.actor,
    kind: p.kind as FeedbackKind,
    title: str(p.title),
    message: str(p.message),
    ...optional('link', p.link),
    ...optional('competency', p.competency),
    ...optional('course', p.course),
    reviewers: [...new Set(strings(p.reviewers))].sort(),
    groups: [...new Set(strings(p.groups))].sort(),
    open: p.open === true,
    criteria: strings(p.criteria).map((c) => c.trim()),
    status: 'open',
    openedAt: e.time,
  };
}

export const feedbackProjection = defineProjection<FeedbackState>({
  name: FEEDBACK,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const id = e.object.id;
    const p = e.payload as Payload;
    const tenant = e.context.tenant;
    switch (e.type) {
      case 'feedback.settings.saved':
        return inTenant(s, tenant, (t) => ({
          ...t,
          settings: {
            minReviews: Number(p.minReviews),
            maxPoints: Number(p.maxPoints),
            weights: { ...(p.weights as FeedbackSettings['weights']) },
          },
        }));
      case 'feedback.request.opened':
        return inTenant(s, tenant, (t) => ({
          ...t,
          requests: { ...t.requests, [id]: request(e) },
        }));
      case 'feedback.request.closed':
        return inTenant(s, tenant, (t) => {
          const r = t.requests[id];
          if (!r) return t;
          const closed: FeedbackRequest = {
            ...r,
            status: 'closed',
            closedAt: e.time,
            closedBy: e.actor,
            closedEvent: e.id,
          };
          return { ...t, requests: { ...t.requests, [id]: closed } };
        });
      case 'feedback.review.submitted':
        return inTenant(s, tenant, (t) => {
          const review: Review = {
            reviewer: e.actor,
            relation: p.relation as Relation,
            ratings: (p.ratings as number[]).slice(),
            comment: str(p.comment),
            at: e.time,
            event: e.id,
          };
          return {
            ...t,
            reviews: { ...t.reviews, [id]: { ...t.reviews[id], [e.actor]: review } },
          };
        });
      case 'feedback.course.rated':
        return inTenant(s, tenant, (t) => {
          const rating: CourseRating = {
            rater: e.actor,
            owner: String(p.user),
            relation: p.relation as Relation,
            rating: Number(p.rating),
            comment: str(p.comment),
            at: e.time,
            event: e.id,
          };
          return {
            ...t,
            courseRatings: {
              ...t.courseRatings,
              [id]: { ...t.courseRatings[id], [e.actor]: rating },
            },
          };
        });
      default:
        return s;
    }
  },
});

// ---- selectors ------------------------------------------------------------------------

const teaches = (roles: readonly Role[]) => roles.some((r) => r !== 'student');

/** How a reviewer stands to the person reviewed, from their roles in the organisation. */
export function relationOf(
  state: StateView,
  tenant: string,
  reviewer: string,
  subject: string,
): Relation {
  const a = teaches(memberOf(state, tenant, reviewer)?.roles ?? []);
  const b = teaches(memberOf(state, tenant, subject)?.roles ?? []);
  if (a === b) return 'peer';
  return a ? 'teacher' : 'learner';
}

export const requestOf = (state: StateView, tenant: string, id: string) =>
  tenantFeedback(state, tenant).requests[id];

export const reviewsOf = (state: StateView, tenant: string, id: string): Review[] =>
  Object.values(tenantFeedback(state, tenant).reviews[id] ?? {});

/** Whether a member is invited to answer: listed, in a listed group, or the request is open. */
export function isInvited(
  state: StateView,
  tenant: string,
  user: string,
  r: FeedbackRequest,
): boolean {
  if (user === r.requester || !memberOf(state, tenant, user)) return false;
  if (r.open || r.reviewers.includes(user)) return true;
  return groupsOf(state, tenant, user).some((g) => r.groups.includes(g.id));
}

export function canReview(state: StateView, tenant: string, user: string, id: string): boolean {
  const r = requestOf(state, tenant, id);
  return !!r && r.status === 'open' && isInvited(state, tenant, user, r);
}

/** Open requests a member can answer, unanswered first, newest first. */
export function requestsToAnswer(state: StateView, tenant: string, user: string) {
  const t = tenantFeedback(state, tenant);
  return Object.values(t.requests)
    .filter((r) => r.status === 'open' && isInvited(state, tenant, user, r))
    .map((request) => ({ request, answered: !!t.reviews[request.id]?.[user] }))
    .sort(
      (a, b) =>
        Number(a.answered) - Number(b.answered) ||
        b.request.openedAt.localeCompare(a.request.openedAt),
    );
}

export const requestsBy = (state: StateView, tenant: string, user: string) =>
  Object.values(tenantFeedback(state, tenant).requests)
    .filter((r) => r.requester === user)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round2 = (x: number) => Math.round(x * 100) / 100;

/** Everything a member received: reviews on their requests and ratings of their courses. */
export function received(state: StateView, tenant: string, user: string): Received[] {
  const t = tenantFeedback(state, tenant);
  const fromRequests = Object.values(t.requests)
    .filter((r) => r.requester === user)
    .flatMap((r) =>
      Object.values(t.reviews[r.id] ?? {}).map((v): Received => ({
        from: v.reviewer,
        relation: v.relation,
        score: mean(v.ratings),
        at: v.at,
        source: { kind: 'request', id: r.id },
      })),
    );
  const fromCourses = Object.entries(t.courseRatings).flatMap(([course, byRater]) =>
    Object.values(byRater)
      .filter((c) => c.owner === user)
      .map((c): Received => ({
        from: c.rater,
        relation: c.relation,
        score: c.rating,
        at: c.at,
        source: { kind: 'course', id: course },
      })),
  );
  return [...fromRequests, ...fromCourses];
}

export const reviewCount = (state: StateView, tenant: string, user: string, relation?: Relation) =>
  received(state, tenant, user).filter((r) => !relation || r.relation === relation).length;

/** Average rating received, 0 when there is none. */
export const averageRating = (state: StateView, tenant: string, user: string) =>
  round2(mean(received(state, tenant, user).map((r) => r.score)));

export interface Consolidation {
  count: number;
  /** Enough reviews to show results and give points */
  enough: boolean;
  /** Weighted average, 1 to 5 (0 without reviews) */
  score: number;
  /** Aptitude points it is worth */
  points: number;
  /** Reviews left out as outliers */
  trimmed: number;
}

/**
 * Weighted average of the reviews. With five reviews or more, the highest and the lowest
 * are left out, so one friend or one grudge cannot swing the result.
 */
export function consolidate(reviews: Review[], settings: FeedbackSettings): Consolidation {
  const scored = reviews
    .map((r) => ({ r, s: mean(r.ratings) }))
    .sort((a, b) => a.s - b.s || a.r.reviewer.localeCompare(b.r.reviewer));
  const kept = scored.length >= 5 ? scored.slice(1, -1) : scored;
  const weight = (x: { r: Review }) => settings.weights[x.r.relation];
  const total = kept.reduce((a, x) => a + weight(x), 0);
  const score = round2(
    total > 0 ? kept.reduce((a, x) => a + weight(x) * x.s, 0) / total : mean(kept.map((x) => x.s)),
  );
  const enough = reviews.length >= settings.minReviews && reviews.length > 0;
  return {
    count: reviews.length,
    enough,
    score,
    points: enough ? Math.round((settings.maxPoints * (score - 1)) / 4) : 0,
    trimmed: scored.length - kept.length,
  };
}

/** Average per criterion of the rubric. */
export function criterionAverages(r: FeedbackRequest, reviews: Review[]): number[] {
  return r.criteria.map((_, i) =>
    round2(mean(reviews.map((v) => v.ratings[i]).filter((x): x is number => x !== undefined))),
  );
}

/** Points a closed request gives, for the consolidation rule. */
export function pointsDue(state: StateView, tenant: string, id: string) {
  const r = requestOf(state, tenant, id);
  if (!r || r.status !== 'closed' || !r.competency) return [];
  const c = consolidate(reviewsOf(state, tenant, id), tenantFeedback(state, tenant).settings);
  if (c.points <= 0) return [];
  return [
    {
      user: r.requester,
      competency: r.competency,
      delta: c.points,
      reason: r.title,
      score: c.score,
      count: c.count,
    },
  ];
}
