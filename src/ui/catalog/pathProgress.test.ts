import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { accessDrafts, accessModule } from '@/modules/access';
import {
  catalogDrafts as c,
  createCatalogModule,
  defaultExerciseKinds,
  flagSpec,
  pathOf,
} from '@/modules/catalog';
import { classroomDrafts, classroomModule } from '@/modules/classroom';
import { competencyModule } from '@/modules/competency';
import { gamificationModule } from '@/modules/gamification';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { acme } from '@/modules/testing/org';
import { nextStepOf } from '../next/nextStep';
import { pathProgressOf, pathToContinue } from './pathProgress';

const NOW = Date.parse('2026-03-01T08:00:00.000Z');

async function setup(order: 'free' | 'sequential') {
  const h = await acme([
    groupsModule,
    accessModule,
    createCatalogModule({ ...defaultExerciseKinds, lab: defaultExerciseKinds.flag! }),
    competencyModule,
    classroomModule,
    gamificationModule,
  ]);
  const key = await generateSymmetricKey('k');
  h.runtime.useVault({
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (d: EventDraft) => h.runtime.dispatch(d);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  for (const [id, title] of [
    ['web', 'Web basics'],
    ['net', 'Networks'],
    ['hidden', 'Hidden'],
  ] as const) {
    await run(c.createCourse('tom', 'acme', id, { title, classification: 'internal' }));
    await run(c.createLesson('tom', 'acme', id, `${id}-1`, 'One'));
    await run(c.updateLesson('tom', 'acme', `${id}-1`, { title: 'One', blocks: [], minutes: 30 }));
    await run(c.createLesson('tom', 'acme', id, `${id}-2`, 'Two'));
    await run(c.publishCourse('tom', 'acme', id));
    if (id !== 'hidden') {
      await run(
        accessDrafts.grant(
          'tom',
          'acme',
          { kind: 'course', id },
          { to: { kind: 'group', id: 'blue' }, permission: 'view' },
        ),
      );
    }
  }
  await run(
    c.createExercise('tom', 'acme', 'net-2', 'pivot', {
      title: 'Pivot',
      kind: 'lab',
      spec: flagSpec('Pivot', 'FLAG{pivot}', 'salt-salt'),
    }),
  );
  await run(c.updateLesson('tom', 'acme', 'net-2', { title: 'Two', blocks: [], minutes: 45 }));
  await run(
    c.createPath('tom', 'acme', 'track', {
      title: 'Track',
      classification: 'internal',
      order,
      sections: [
        {
          id: 'a',
          title: 'Basics',
          steps: [
            { kind: 'course', ref: 'web' },
            { kind: 'session', ref: 'web' },
          ],
        },
        {
          id: 'b',
          title: 'Practice',
          steps: [
            { kind: 'lab', ref: 'pivot' },
            { kind: 'course', ref: 'hidden', optional: true },
          ],
        },
      ],
    }),
  );
  await run(c.publishPath('tom', 'acme', 'track'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'path', id: 'track' },
      { to: { kind: 'group', id: 'blue' }, permission: 'view' },
    ),
  );
  const progress = () =>
    pathProgressOf(h.runtime.state, 'acme', 'sara', pathOf(h.runtime.state, 'acme', 'track')!, NOW);
  return { ...h, run, progress };
}

describe('path progress', () => {
  it('opens steps one after the other, with time left and a step to continue with', async () => {
    const h = await setup('sequential');
    let p = h.progress();
    expect(p.steps.map((s) => [s.title, s.done, s.locked, s.visible])).toEqual([
      ['Web basics', false, false, true],
      ['Web basics', false, true, true],
      ['Pivot', false, true, true],
      ['Hidden', false, true, false],
    ]);
    expect([p.done, p.total, p.completed, p.minutesLeft]).toEqual([0, 2, false, 75]);
    expect(p.next?.to).toBe('/courses/web/lessons/web-1');
    expect(pathToContinue(h.runtime.state, 'acme', 'sara', NOW)).toBeUndefined();

    await h.run(c.completeLesson('sara', 'acme', 'web', 'web-1'));
    p = h.progress();
    expect(p.next?.to).toBe('/courses/web/lessons/web-2');
    expect(p.minutesLeft).toBe(45);
    expect(nextStepOf(h.runtime.state, 'acme', 'sara', NOW)).toMatchObject({
      kind: 'path',
      step: { title: 'Web basics' },
      done: 0,
      total: 2,
    });

    await h.run(c.completeLesson('sara', 'acme', 'web', 'web-2'));
    p = h.progress();
    expect(p.steps.map((s) => s.locked)).toEqual([false, false, false, true]);
    expect(p.next).toMatchObject({ title: 'Pivot', to: '/courses/net/lessons/net-2' });
    expect([p.done, p.minutesLeft]).toEqual([1, 45]);

    await h.run(c.attempt('sara', 'acme', 'pivot', { flag: 'FLAG{pivot}' }));
    p = h.progress();
    expect([p.done, p.completed, p.minutesLeft]).toEqual([2, true, 0]);
    // Optional steps stay open: the session step, pointing at the course with no session
    expect(p.next).toMatchObject({ step: { kind: 'session' }, to: '/courses/web' });
    expect(pathToContinue(h.runtime.state, 'acme', 'sara', NOW)).toBeUndefined();
  });

  it('points session steps at the next session, done once attended', async () => {
    const h = await setup('free');
    const session = (id: string, day: string) =>
      classroomDrafts.schedule('tom', 'acme', id, {
        title: `Web ${day}`,
        course: 'web',
        groups: ['blue'],
        start: `2026-03-${day}T09:00:00.000Z`,
        end: `2026-03-${day}T11:00:00.000Z`,
        meeting: { kind: 'none' },
      });
    await h.run(session('s-old', '01'));
    await h.run(session('s-next', '09'));
    await h.run(session('s-later', '16'));
    const sessionStep = () => h.progress().steps[1]!;
    expect(sessionStep()).toMatchObject({ done: false, to: '/sessions/s-old' });
    expect(
      pathProgressOf(
        h.runtime.state,
        'acme',
        'sara',
        pathOf(h.runtime.state, 'acme', 'track')!,
        Date.parse('2026-03-02T00:00:00.000Z'),
      ).steps[1],
    ).toMatchObject({ to: '/sessions/s-next' });
    await h.run(
      classroomDrafts.mark('tom', 'acme', 's-old', { learner: 'sara', status: 'absent' }),
    );
    expect(sessionStep().done).toBe(false);
    await h.run(classroomDrafts.mark('tom', 'acme', 's-old', { learner: 'sara', status: 'late' }));
    expect(sessionStep().done).toBe(true);
    // Sessions never count towards the required steps
    expect(h.progress().total).toBe(2);
  });
});
