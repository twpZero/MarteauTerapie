import type { DomainEvent, StateView } from '@/core';
import { courseOf, exerciseOf, lessonOf, pathOf } from '../catalog';
import { uuidFrom } from '../credentials';
import { feedbackOf } from '../feedback';
import { identityOf } from '../identity';
import { tenantRecognition } from '../recognition';
import { tenancyOf } from '../tenancy';

/** xAPI 1.0.3 / 2.0 statement, the parts we send. */
export interface Statement {
  id: string;
  actor: Agent;
  verb: { id: string; display: Record<string, string> };
  object: Activity;
  result?: {
    score?: { scaled?: number; raw?: number; min?: number; max?: number };
    success?: boolean;
    completion?: boolean;
  };
  context: {
    platform: string;
    language?: string;
    instructor?: Agent;
    contextActivities: { grouping: Activity[]; parent?: Activity[] };
    extensions: Record<string, unknown>;
  };
  timestamp: string;
}

export interface Agent {
  objectType: 'Agent';
  name?: string;
  account: { homePage: string; name: string };
}

export interface Activity {
  objectType: 'Activity';
  id: string;
  definition: { type: string; name: Record<string, string> };
}

export interface XapiOptions {
  /** Base IRI for activities and accounts, such as the app's address. */
  homePage: string;
  language?: string;
}

const ADL = 'http://adlnet.gov/expapi/activities/';
const TYPES: Record<string, string> = {
  course: `${ADL}course`,
  lesson: `${ADL}lesson`,
  path: `${ADL}module`,
  exercise: `${ADL}assessment`,
  lab: `${ADL}simulation`,
  objective: `${ADL}objective`,
  badge: 'https://w3id.org/xapi/tla/activity-types/badge',
  track: 'https://w3id.org/xapi/tla/activity-types/competency',
  request: 'https://w3id.org/xapi/acrossx/activities/review',
  organisation: 'http://activitystrea.ms/schema/1.0/organization',
};

const VERBS: Record<string, string> = {
  completed: 'http://adlnet.gov/expapi/verbs/completed',
  passed: 'http://adlnet.gov/expapi/verbs/passed',
  attempted: 'http://adlnet.gov/expapi/verbs/attempted',
  answered: 'http://adlnet.gov/expapi/verbs/answered',
  launched: 'http://adlnet.gov/expapi/verbs/launched',
  terminated: 'http://adlnet.gov/expapi/verbs/terminated',
  asked: 'http://adlnet.gov/expapi/verbs/asked',
  earned: 'https://w3id.org/xapi/dod-isd/verbs/earned',
  evaluated: 'https://w3id.org/xapi/acrossx/verbs/evaluated',
  rated: 'http://id.tincanapi.com/verb/rated',
};

type Payload = Record<string, unknown>;

interface Mapping {
  verb: keyof typeof VERBS;
  /** Who the statement is about, when it is not the event's author. */
  learner?: (e: DomainEvent) => string;
  object: (e: DomainEvent, s: StateView) => { kind: string; id: string; name: string } | undefined;
  result?: (e: DomainEvent) => Statement['result'];
}

const tenant = (e: DomainEvent) => e.context.tenant;
const p = (e: DomainEvent) => (e.payload ?? {}) as Payload;
const named = (kind: string, id: string, name: string | undefined) => ({
  kind,
  id,
  name: name ?? id,
});
const forUser = (e: DomainEvent) => String(p(e).user ?? e.actor);

function score(e: DomainEvent): Statement['result'] {
  const r = e.result;
  if (!r) return undefined;
  const s = typeof r.score === 'number' && Number.isFinite(r.score) ? r.score : undefined;
  return {
    ...(s === undefined ? {} : { score: s >= 0 && s <= 1 ? { scaled: s } : { raw: s } }),
    ...(r.success === undefined ? {} : { success: r.success }),
    ...(r.completion === undefined ? {} : { completion: r.completion }),
  };
}

/**
 * Learning activity only: completions, attempts and passes, labs, badges and levels,
 * feedback. Answers and flags are never sent, nor page views or administration.
 */
export const LEARNING: Record<string, Mapping> = {
  'catalog.lesson.completed': {
    verb: 'completed',
    object: (e, s) => named('lesson', e.object.id, lessonOf(s, tenant(e), e.object.id)?.title),
    result: () => ({ completion: true }),
  },
  'catalog.course.completed': {
    verb: 'completed',
    object: (e, s) => named('course', e.object.id, courseOf(s, tenant(e), e.object.id)?.title),
    result: () => ({ completion: true }),
  },
  'catalog.path.completed': {
    verb: 'completed',
    object: (e, s) => named('path', e.object.id, pathOf(s, tenant(e), e.object.id)?.title),
    result: () => ({ completion: true }),
  },
  'catalog.exercise.attempted': {
    verb: 'attempted',
    object: (e, s) => named('exercise', e.object.id, exerciseOf(s, tenant(e), e.object.id)?.title),
  },
  'catalog.exercise.passed': {
    verb: 'passed',
    object: (e, s) => named('exercise', e.object.id, exerciseOf(s, tenant(e), e.object.id)?.title),
    result: (e) => ({ success: true, ...score(e) }),
  },
  'range.lab.started': {
    verb: 'launched',
    object: (e, s) =>
      named('lab', e.object.id, exerciseOf(s, tenant(e), String(p(e).exercise))?.title),
  },
  'range.lab.stopped': {
    verb: 'terminated',
    object: (e) => named('lab', e.object.id, undefined),
  },
  'range.objective.submitted': {
    verb: 'answered',
    object: (e) => named('objective', e.object.id, String(p(e).objective)),
    // Only the range's verdict: flags and answers stay in the platform.
    result: (e) =>
      typeof p(e).verdict === 'boolean' ? { success: p(e).verdict as boolean } : undefined,
  },
  'range.objective.passed': {
    verb: 'passed',
    object: (e) => named('objective', e.object.id, String(p(e).objective ?? e.object.id)),
    result: () => ({ success: true }),
  },
  'recognition.badge.awarded': {
    verb: 'earned',
    learner: forUser,
    object: (e, s) =>
      named('badge', e.object.id, tenantRecognition(s, tenant(e)).badges[e.object.id]?.name),
  },
  'recognition.level.reached': {
    verb: 'earned',
    learner: forUser,
    object: (e, s) => {
      const track = tenantRecognition(s, tenant(e)).tracks[e.object.id];
      const step = p(e).name ?? p(e).step;
      return named(
        'track',
        `${e.object.id}/${String(p(e).step)}`,
        track && `${track.name}: ${String(step)}`,
      );
    },
  },
  'feedback.request.opened': {
    verb: 'asked',
    object: (e) => named('request', e.object.id, String(p(e).title ?? e.object.id)),
  },
  'feedback.review.submitted': {
    verb: 'evaluated',
    object: (e, s) =>
      named('request', e.object.id, feedbackOf(s).tenants[tenant(e)]?.requests[e.object.id]?.title),
  },
  'feedback.course.rated': {
    verb: 'rated',
    object: (e, s) => named('course', e.object.id, courseOf(s, tenant(e), e.object.id)?.title),
    result: (e) =>
      typeof p(e).rating === 'number'
        ? { score: { raw: p(e).rating as number, min: 1, max: 5 } }
        : undefined,
  },
};

export const isLearning = (type: string) => type in LEARNING;

const base = (homePage: string) => homePage.replace(/[#?].*$/, '').replace(/\/+$/, '');

export function activityId(options: XapiOptions, tenantId: string, kind: string, id: string) {
  return `${base(options.homePage)}/xapi/activities/${encodeURIComponent(tenantId)}/${kind}/${encodeURIComponent(id)}`;
}

/** Statement ids are derived from event ids, so sending twice is harmless. */
export const statementId = (event: DomainEvent) => uuidFrom(`statement:${event.id}`);

function agent(state: StateView, options: XapiOptions, user: string): Agent {
  const name = identityOf(state).users[user]?.displayName;
  return {
    objectType: 'Agent',
    ...(name ? { name } : {}),
    account: { homePage: base(options.homePage), name: user },
  };
}

/** The xAPI statement for an event, or undefined for events that are not learning. */
export function statementFor(
  event: DomainEvent,
  state: StateView,
  options: XapiOptions,
): Statement | undefined {
  const mapping = LEARNING[event.type];
  const target = mapping?.object(event, state);
  if (!mapping || !target) return undefined;
  const t = tenant(event);
  const lang = options.language ?? 'en';
  const learner = mapping.learner?.(event) ?? event.actor;
  const result = mapping.result?.(event);
  const org = tenancyOf(state).tenants[t];
  return {
    id: statementId(event),
    actor: agent(state, options, learner),
    verb: { id: VERBS[mapping.verb]!, display: { 'en-US': mapping.verb } },
    object: {
      objectType: 'Activity',
      id: activityId(options, t, target.kind, target.id),
      definition: { type: TYPES[target.kind]!, name: { [lang]: target.name } },
    },
    ...(result && Object.keys(result).length ? { result } : {}),
    context: {
      platform: 'MarteauTerapie',
      language: lang,
      ...(learner !== event.actor ? { instructor: agent(state, options, event.actor) } : {}),
      contextActivities: {
        grouping: [
          {
            objectType: 'Activity',
            id: activityId(options, t, 'organisation', t),
            definition: { type: TYPES.organisation!, name: { [lang]: org?.name ?? t } },
          },
        ],
      },
      extensions: {
        [`${base(options.homePage)}/xapi/extensions/event`]: { id: event.id, type: event.type },
      },
    },
    timestamp: event.time,
  };
}
