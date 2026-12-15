import type { DomainEvent, EventDraft } from '../events/types';
import { defineModule } from '../module/types';
import { defineProjection } from '../projection/types';
import { InMemoryEventStore } from '../store/memory';
import { Runtime, type RuntimeOptions } from '../runtime/runtime';

/** Tiny module used to test the core end to end. */
export interface DemoState {
  completed: Record<string, string[]>;
  points: Record<string, number>;
  badges: Record<string, string[]>;
  teachers: string[];
}

export const demoProjection = defineProjection<DemoState>({
  name: 'demo',
  initial: () => ({ completed: {}, points: {}, badges: {}, teachers: [] }),
  apply: (s, e) => {
    switch (e.type) {
      case 'demo.lesson.completed':
        return {
          ...s,
          completed: { ...s.completed, [e.actor]: [...(s.completed[e.actor] ?? []), e.object.id] },
        };
      case 'demo.points.awarded':
        return {
          ...s,
          points: {
            ...s.points,
            [e.actor]: (s.points[e.actor] ?? 0) + Number((e.payload as { amount: number }).amount),
          },
        };
      case 'demo.badge.granted':
        return {
          ...s,
          badges: { ...s.badges, [e.actor]: [...(s.badges[e.actor] ?? []), e.object.id] },
        };
      case 'demo.teacher.appointed':
        return { ...s, teachers: [...s.teachers, e.object.id] };
      default:
        return s;
    }
  },
});

export const demoModule = defineModule({
  id: 'demo',
  eventTypes: {
    'demo.lesson.completed': { verb: 'completed' },
    'demo.points.awarded': {
      verb: 'earned',
      validate: (p) =>
        typeof (p as { amount?: unknown }).amount === 'number' ? [] : ['amount must be a number'],
    },
    'demo.badge.granted': {
      verb: 'earned',
      // Only teachers may grant badges by hand; rules may always.
      authorize: (e, state) => state.get<DemoState>('demo').teachers.includes(e.actor),
    },
    'demo.teacher.appointed': {
      verb: 'created',
      // Bootstrap: the "admin" user appoints teachers.
      authorize: (e) => e.actor === 'admin',
    },
  },
  projections: [demoProjection],
  queries: {
    completedCount: (state, args) =>
      state.get<DemoState>('demo').completed[String(args.user)]?.length ?? 0,
  },
  rules: [
    {
      id: 'points-per-lesson',
      when: { type: 'demo.lesson.completed' },
      then: [
        {
          type: 'demo.points.awarded',
          object: { kind: 'points', id: 'xp' },
          payload: { amount: 10 },
        },
      ],
    },
    {
      id: 'badge-after-two-lessons',
      when: { type: 'demo.lesson.completed' },
      if: { query: 'completedCount', args: { user: '{{event.actor}}' }, gte: 2 },
      onceKey: '{{event.actor}}',
      then: [{ type: 'demo.badge.granted', object: { kind: 'badge', id: 'starter' } }],
    },
  ],
});

export function lesson(actor: string, id: string): EventDraft {
  return {
    type: 'demo.lesson.completed',
    actor,
    object: { kind: 'lesson', id },
    context: { tenant: 't1', scope: { kind: 'tenant' } },
  };
}

export function makeRuntime(overrides: Partial<RuntimeOptions> = {}) {
  let t = 1_700_000_000_000;
  let n = 0;
  const store = overrides.store ?? new InMemoryEventStore();
  const runtime = new Runtime({
    store,
    node: 'test',
    now: () => (t += 1000),
    newId: () => `e${String(++n).padStart(4, '0')}`,
    ...overrides,
  }).use(demoModule);
  return { runtime, store };
}

export function applied(entries: readonly { event: DomainEvent; status: string }[]) {
  return entries.filter((e) => e.status === 'applied').map((e) => e.event.type);
}
