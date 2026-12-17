import type { DomainEvent, EventDraft } from '@/core';
import { accessModule } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { classroomDrafts as cl, classroomModule } from '../classroom';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  hourTier,
  hoursByWeek,
  monthsUpTo,
  nextTier,
  statsModule,
  taughtByWeek,
  teachersOf,
  teachingOf,
  teachingProjection,
} from '.';

const at = (time: string, type: string, id: string, payload: unknown = {}): DomainEvent =>
  ({
    id: `${type}-${id}-${time}`,
    type,
    actor: 'tom',
    object: { kind: 'x', id },
    context: { tenant: 'acme', scope: { kind: 'tenant' } },
    payload,
    time,
  }) as unknown as DomainEvent;

describe('stats: teaching', () => {
  it('counts what a teacher wrote, updated, published, reviewed and rated', () => {
    const events = [
      at('2026-01-02T10:00:00Z', 'catalog.course.created', 'web'),
      at('2026-01-02T10:01:00Z', 'catalog.lesson.created', 'l1'),
      at('2026-01-02T10:02:00Z', 'catalog.exercise.created', 'x1', { kind: 'quiz' }),
      at('2026-01-02T10:03:00Z', 'catalog.exercise.created', 'lab1', { kind: 'lab' }),
      at('2026-02-10T10:00:00Z', 'catalog.lesson.updated', 'l1'),
      at('2026-02-10T10:01:00Z', 'catalog.exercise.updated', 'lab1'),
      at('2026-02-10T10:02:00Z', 'catalog.course.published', 'web'),
      at('2026-02-11T10:00:00Z', 'catalog.course.published', 'web'),
      at('2026-02-12T10:00:00Z', 'catalog.path.created', 'blue'),
      at('2026-02-12T11:00:00Z', 'feedback.review.submitted', 'r1'),
      at('2026-02-12T12:00:00Z', 'assessment.skills.rated', 's1'),
      at('2026-02-12T12:01:00Z', 'assessment.skills.rated', 's1'),
      at('2026-02-12T12:02:00Z', 'catalog.lesson.completed', 'l1'),
    ];
    const state = events.reduce(
      (s, e) => teachingProjection.apply(s, e),
      teachingProjection.initial(),
    );
    const tom = state.teachers['acme|tom']!;
    expect(tom).toMatchObject({
      courses: ['web'],
      paths: ['blue'],
      labs: ['lab1'],
      lessons: 1,
      exercises: 1,
      updates: 2,
      published: ['web'],
      reviews: 1,
      rated: ['s1'],
      months: { '2026-01': 4, '2026-02': 3 },
      last: '2026-02-12T12:01:00Z',
    });
    expect(monthsUpTo(tom, '2026-03-05T00:00:00Z', 3)).toEqual([
      { month: '2026-01', count: 4 },
      { month: '2026-02', count: 3 },
      { month: '2026-03', count: 0 },
    ]);
  });

  it('adds the sessions taught and their hours, as the author or a teacher', async () => {
    const h = await acme([groupsModule, accessModule, catalogModule, classroomModule, statsModule]);
    const run = (d: EventDraft) => h.runtime.dispatch(d);
    await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
    const session = (start: string, hours: number, teachers: string[] = []) => ({
      title: 'Drill',
      groups: ['blue'],
      teachers,
      start,
      end: new Date(Date.parse(start) + hours * 3_600_000).toISOString(),
      meeting: { kind: 'none' as const },
    });
    await run(cl.schedule('tom', 'acme', 's1', session('2026-01-05T09:00:00.000Z', 3)));
    await run(cl.schedule('tom', 'acme', 's2', session('2026-01-06T09:00:00.000Z', 2, ['tina'])));
    await run(cl.schedule('tom', 'acme', 's3', session('2026-01-07T09:00:00.000Z', 7)));
    await run(cl.cancel('tom', 'acme', 's3', 'Strike'));
    await run(cl.schedule('tina', 'acme', 's4', session('2026-03-01T09:00:00.000Z', 1)));
    await run(c.createCourse('tina', 'acme', 'web', { title: 'Web', classification: 'internal' }));
    const now = '2026-02-01T00:00:00.000Z';
    expect(teachingOf(h.runtime.state, 'acme', 'tom', now)).toMatchObject({
      sessions: 2,
      hours: 5,
      upcoming: 0,
      last: '2026-01-06T11:00:00.000Z',
    });
    expect(teachingOf(h.runtime.state, 'acme', 'tina', now)).toMatchObject({
      sessions: 1,
      hours: 2,
      upcoming: 1,
      courses: ['web'],
    });
    expect(teachersOf(h.runtime.state, 'acme', now).map((t) => [t.user, t.hours])).toEqual([
      ['tom', 5],
      ['tina', 2],
    ]);
    // Per week, for a trainer's logbook: only sessions since they joined, and over
    const weeks = taughtByWeek(h.runtime.state, 'acme', 'tom', 0, Date.parse(now));
    expect(weeks).toEqual({ '2026-01-05': { sessions: 2, hours: 5 } });
    expect(hoursByWeek(weeks)).toEqual({ '2026-01-05': 5 });
    const since = Date.parse('2026-01-06T00:00:00.000Z');
    expect(taughtByWeek(h.runtime.state, 'acme', 'tom', since, Date.parse(now))).toEqual({
      '2026-01-05': { sessions: 1, hours: 2 },
    });
    expect(taughtByWeek(h.runtime.state, 'acme', 'tina', 0, Date.parse(now))).toEqual({
      '2026-01-05': { sessions: 1, hours: 2 },
    });
  });
});

describe('stats: hour tiers', () => {
  it('rounds hours down to 20, 100, 1000 or 10000, and says how far the next one is', () => {
    expect([0, 19.5, 20, 99, 100, 999, 1000, 12000].map(hourTier)).toEqual([
      0, 0, 20, 20, 100, 100, 1000, 10000,
    ]);
    expect(nextTier(60)).toEqual({ tier: 100, share: 0.5 });
    expect(nextTier(10)).toEqual({ tier: 20, share: 0.5 });
    expect(nextTier(10000)).toBeUndefined();
  });
});
