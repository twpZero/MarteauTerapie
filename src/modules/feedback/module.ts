import { defineModule, Verbs, type DomainEvent, type Rule, type StateView } from '@/core';
import { courseOf, progressOf } from '../catalog';
import { tenantOf as competenciesOf } from '../competency';
import { groupsState } from '../groups';
import { can, memberOf } from '../tenancy';
import {
  averageRating,
  canReview,
  feedbackProjection,
  pointsDue,
  relationOf,
  requestOf,
  reviewCount,
  tenantFeedback,
} from './state';
import { FEEDBACK_KINDS, MAX_RATING, MIN_RATING, RELATIONS, type Relation } from './types';

// ---- validation ---------------------------------------------------------------------

type Errors = string[];
type Payload = Record<string, unknown>;

const text = (v: unknown, field: string, max: number, required = true): Errors => {
  if (v === undefined && !required) return [];
  if (typeof v !== 'string' || (required && !v.trim())) return [`${field} is required`];
  return v.length > max ? [`${field} must be at most ${max} characters`] : [];
};
const int = (v: unknown, field: string, min: number, max: number): Errors =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max
    ? []
    : [`${field} must be a whole number from ${min} to ${max}`];
const ids = (v: unknown, field: string, max: number): Errors =>
  v === undefined ||
  (Array.isArray(v) &&
    v.length <= max &&
    v.every((x) => typeof x === 'string' && x.length > 0 && x.length <= 200))
    ? []
    : [`${field} must be a list of at most ${max} ids`];
const rating = (v: unknown, field: string) => int(v, field, MIN_RATING, MAX_RATING);
const relationErrors = (v: unknown): Errors =>
  RELATIONS.includes(v as Relation) ? [] : ['relation must be peer, learner or teacher'];

const settingsErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const w = (v.weights ?? {}) as Payload;
  return [
    ...int(v.minReviews, 'minReviews', 1, 20),
    ...int(v.maxPoints, 'maxPoints', 0, 1000),
    ...RELATIONS.flatMap((r) => int(w[r], `weight of ${r}`, 0, 10)),
  ];
};

const requestErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const criteria = v.criteria;
  const link = v.link;
  return [
    ...(FEEDBACK_KINDS.includes(v.kind as never) ? [] : ['kind must be skill, teaching or work']),
    ...text(v.title, 'title', 120),
    ...text(v.message, 'message', 2000, false),
    ...(link === undefined ||
    (typeof link === 'string' && link.length <= 500 && /^https?:\/\/\S+$/i.test(link))
      ? []
      : ['link must be a web address (http or https)']),
    ...text(v.competency, 'competency', 200, false),
    ...(v.kind === 'skill' && !v.competency ? ['a skill request needs a competency'] : []),
    ...text(v.course, 'course', 200, false),
    ...ids(v.reviewers, 'reviewers', 50),
    ...ids(v.groups, 'groups', 20),
    ...(v.open === undefined || typeof v.open === 'boolean' ? [] : ['open must be true or false']),
    ...(Array.isArray(criteria) &&
    criteria.length >= 1 &&
    criteria.length <= 6 &&
    new Set(criteria.map((c) => String(c).trim().toLowerCase())).size === criteria.length
      ? criteria.flatMap((c, i) => text(c, `criterion ${i + 1}`, 80))
      : ['criteria must be 1 to 6 different names']),
  ];
};

const reviewErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const ratings = v.ratings;
  return [
    ...text(v.user, 'user', 200),
    ...relationErrors(v.relation),
    ...(Array.isArray(ratings) && ratings.length >= 1 && ratings.length <= 6
      ? ratings.flatMap((r, i) => rating(r, `rating ${i + 1}`))
      : ['ratings must be a list of 1 to 6 ratings']),
    ...text(v.comment, 'comment', 2000, false),
  ];
};

const courseRatingErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.user, 'user', 200),
    ...relationErrors(v.relation),
    ...rating(v.rating, 'rating'),
    ...text(v.comment, 'comment', 2000, false),
  ];
};

// ---- authorization ------------------------------------------------------------------

const tenantId = (e: DomainEvent) => e.context.tenant;
const manages = (e: DomainEvent, state: StateView) =>
  can(state, tenantId(e), e.actor, 'feedback.manage');

function canOpen(e: DomainEvent, state: StateView): boolean {
  const tenant = tenantId(e);
  const p = e.payload as Payload;
  if (!memberOf(state, tenant, e.actor) || requestOf(state, tenant, e.object.id)) return false;
  const reviewers = (p.reviewers as string[] | undefined) ?? [];
  const groups = (p.groups as string[] | undefined) ?? [];
  if (!p.open && reviewers.length === 0 && groups.length === 0) return false;
  if (reviewers.some((u) => u === e.actor || !memberOf(state, tenant, u))) return false;
  const all = groupsState(state).groups;
  if (groups.some((g) => all[g]?.tenant !== tenant || all[g]?.archived)) return false;
  if (p.competency) {
    const c = competenciesOf(state, tenant).competencies[String(p.competency)];
    if (!c || c.archived) return false;
  }
  return !p.course || !!courseOf(state, tenant, String(p.course));
}

function canClose(e: DomainEvent, state: StateView): boolean {
  const r = requestOf(state, tenantId(e), e.object.id);
  return !!r && r.status === 'open' && (r.requester === e.actor || manages(e, state));
}

function canSubmit(e: DomainEvent, state: StateView): boolean {
  const tenant = tenantId(e);
  const p = e.payload as Payload;
  const r = requestOf(state, tenant, e.object.id);
  return (
    !!r &&
    canReview(state, tenant, e.actor, r.id) &&
    p.user === r.requester &&
    p.relation === relationOf(state, tenant, e.actor, r.requester) &&
    (p.ratings as unknown[]).length === r.criteria.length
  );
}

function canRate(e: DomainEvent, state: StateView): boolean {
  const tenant = tenantId(e);
  const p = e.payload as Payload;
  const course = courseOf(state, tenant, e.object.id);
  return (
    !!course &&
    !!memberOf(state, tenant, e.actor) &&
    course.owner !== e.actor &&
    p.user === course.owner &&
    p.relation === relationOf(state, tenant, e.actor, course.owner) &&
    !!progressOf(state, tenant, e.actor).courses[course.id]
  );
}

// ---- rules ----------------------------------------------------------------------------

const rules: Rule[] = [
  {
    id: 'feedback.consolidate',
    description: 'A closed feedback request turns its reviews into aptitude points.',
    when: { type: 'feedback.request.closed' },
    forEach: {
      query: 'feedback.pointsDue',
      args: { tenant: '{{event.context.tenant}}', request: '{{event.object.id}}' },
    },
    onceKey: '{{event.context.tenant}}|{{event.object.id}}',
    then: [
      {
        type: 'competency.points.adjusted',
        actor: '{{item.user}}',
        object: { kind: 'competency', id: '{{item.competency}}' },
        payload: {
          user: '{{item.user}}',
          delta: '{{item.delta}}',
          reason: '{{item.reason}}',
          request: '{{event.object.id}}',
          score: '{{item.score}}',
          count: '{{item.count}}',
        },
      },
    ],
  },
];

export const feedbackModule = defineModule({
  id: 'feedback',
  eventTypes: {
    'feedback.settings.saved': {
      verb: Verbs.updated,
      validate: settingsErrors,
      authorize: manages,
    },
    'feedback.request.opened': {
      verb: Verbs.created,
      validate: requestErrors,
      authorize: canOpen,
    },
    'feedback.request.closed': { verb: Verbs.completed, authorize: canClose },
    'feedback.review.submitted': {
      verb: Verbs.reviewed,
      validate: reviewErrors,
      authorize: canSubmit,
    },
    'feedback.course.rated': {
      verb: Verbs.reviewed,
      validate: courseRatingErrors,
      authorize: canRate,
    },
  },
  projections: [feedbackProjection],
  queries: {
    'feedback.pointsDue': (state, a) => pointsDue(state, String(a.tenant), String(a.request)),
    'feedback.settings': (state, a) => tenantFeedback(state, String(a.tenant)).settings,
  },
  progress: {
    // Counters for badge criteria such as "3 reviews from peers and 10 from learners".
    reviewsFromPeers: (state, s) => reviewCount(state, s.tenant, s.user, 'peer'),
    reviewsFromLearners: (state, s) => reviewCount(state, s.tenant, s.user, 'learner'),
    reviewsFromTeachers: (state, s) => reviewCount(state, s.tenant, s.user, 'teacher'),
    rating: (state, s) => averageRating(state, s.tenant, s.user),
  },
  rules,
});
