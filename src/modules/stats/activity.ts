import { defineProjection, type StateView } from '@/core';

/**
 * Learning activity per learner: the days they were active and when they first touched
 * each lesson or exercise. Only learners' own learning events count, not staff actions.
 */
export interface Activity {
  /** Days with activity (YYYY-MM-DD, UTC), oldest first. */
  days: string[];
  last: string;
  /** Lesson or exercise id -> first activity on it. */
  touched: Record<string, string>;
}

export interface ActivityState {
  /** `${tenant}|${user}` -> activity */
  learners: Record<string, Activity>;
}

export const ACTIVITY = 'stats.activity';

/** Events a learner makes while learning. */
export const LEARNING_EVENTS: ReadonlySet<string> = new Set([
  'catalog.exercise.attempted',
  'catalog.exercise.passed',
  'catalog.lesson.completed',
  'catalog.course.completed',
  'range.lab.started',
  'range.objective.submitted',
  'range.hint.revealed',
  'feedback.request.opened',
  'feedback.review.submitted',
  'feedback.course.rated',
]);

const activityKey = (tenant: string, user: string) => `${tenant}|${user}`;
const EMPTY: Activity = { days: [], last: '', touched: {} };

export function activityOf(state: StateView, tenant: string, user: string): Activity {
  return state.get<ActivityState>(ACTIVITY).learners[activityKey(tenant, user)] ?? EMPTY;
}

function addDay(days: string[], day: string): string[] {
  if (days.at(-1) === day || days.includes(day)) return days;
  return days.at(-1)! < day ? [...days, day] : [...days, day].sort();
}

/** The lesson or exercise an event is about, if any. */
function subject(type: string, object: string, payload: unknown): string | undefined {
  if (type.startsWith('catalog.exercise.') || type === 'catalog.lesson.completed') return object;
  const exercise = (payload as { exercise?: unknown } | undefined)?.exercise;
  return type === 'range.lab.started' && typeof exercise === 'string' ? exercise : undefined;
}

export const activityProjection = defineProjection<ActivityState>({
  name: ACTIVITY,
  initial: () => ({ learners: {} }),
  apply: (s, e) => {
    if (!LEARNING_EVENTS.has(e.type)) return s;
    const key = activityKey(e.context.tenant, e.actor);
    const before = s.learners[key] ?? EMPTY;
    const id = subject(e.type, e.object.id, e.payload);
    const after: Activity = {
      days: before.days.length ? addDay(before.days, e.time.slice(0, 10)) : [e.time.slice(0, 10)],
      last: e.time > before.last ? e.time : before.last,
      touched:
        id && (!before.touched[id] || e.time < before.touched[id])
          ? { ...before.touched, [id]: e.time }
          : before.touched,
    };
    return { learners: { ...s.learners, [key]: after } };
  },
});
