import type { EventDraft } from '@/core';
import { accessDrafts, accessModule } from '@/modules/access';
import { catalogDrafts as c, catalogModule } from '@/modules/catalog';
import { classroomDrafts, classroomModule } from '@/modules/classroom';
import {
  competencyDrafts as d,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfProfileId,
  ecsfSkills,
} from '@/modules/competency';
import { gamificationModule } from '@/modules/gamification';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { acme } from '@/modules/testing/org';
import { nextStepOf } from './nextStep';

const at = (iso: string) => Date.parse(iso);

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    gamificationModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(
    c.createCourse('tom', 'acme', 'web', { title: 'Web basics', classification: 'internal' }),
  );
  await run(c.createLesson('tom', 'acme', 'web', 'l1', 'HTTP'));
  await run(c.createLesson('tom', 'acme', 'web', 'l2', 'TLS'));
  await run(c.publishCourse('tom', 'acme', 'web'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'web' },
      {
        to: { kind: 'group', id: 'blue' },
        permission: 'view',
      },
    ),
  );
  await run(d.importFramework('olga', 'acme', ecsfFramework));
  await run(d.importFramework('olga', 'acme', ecsfSkills));
  const step = (now: string) => nextStepOf(h.runtime.state, 'acme', 'sara', at(now));
  return { ...h, run, step };
}

describe('next step', () => {
  it('follows sessions, lessons, skills and the streak, in that order', async () => {
    const h = await setup();
    const noon = '2026-01-01T12:00:00.000Z';
    expect(h.step(noon)).toEqual({ kind: 'explore' });

    // A lesson done: resume the course at the next one
    await h.run(c.completeLesson('sara', 'acme', 'web', 'l1'));
    expect(h.step(noon)).toMatchObject({
      kind: 'resume',
      course: { id: 'web' },
      lesson: { id: 'l2' },
    });

    // A session later today comes after the lesson; one going on comes first
    const session = (id: string, start: string, end: string) =>
      classroomDrafts.schedule('tom', 'acme', id, {
        title: id,
        groups: ['blue'],
        start,
        end,
        meeting: { kind: 'none' },
      });
    await h.run(session('later', '2026-01-01T15:00:00.000Z', '2026-01-01T16:00:00.000Z'));
    expect(h.step(noon).kind).toBe('resume');
    await h.run(session('now', '2026-01-01T11:00:00.000Z', '2026-01-01T13:00:00.000Z'));
    expect(h.step(noon)).toMatchObject({ kind: 'session', now: true, session: { id: 'now' } });
    await h.run(c.completeLesson('sara', 'acme', 'web', 'l2'));
    expect(h.step('2026-01-01T14:00:00.000Z')).toMatchObject({
      kind: 'session',
      now: false,
      session: { id: 'later' },
    });

    // The next day: keep the streak going
    const tomorrow = '2026-01-02T12:00:00.000Z';
    expect(h.step(tomorrow)).toEqual({ kind: 'streak', days: 1 });

    // A started skill beats the streak, with a course that teaches it
    const skill = ecsfItemId('soft', 'Work under pressure');
    await h.run(
      c.createCourse('tom', 'acme', 'more', { title: 'More web', classification: 'internal' }),
    );
    await h.run(c.publishCourse('tom', 'acme', 'more'));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'more' },
        {
          to: { kind: 'tenant' },
          permission: 'view',
        },
      ),
    );
    await h.run(
      d.align('tom', 'acme', { kind: 'course', id: 'more' }, skill, { level: 1, points: 10 }),
    );
    await h.run(d.grant('tom', 'acme', skill, 'sara', { points: 4 }));
    expect(h.step(tomorrow)).toMatchObject({
      kind: 'skill',
      competency: { id: skill },
      points: 4,
      needed: 10,
      course: { id: 'more', title: 'More web' },
    });
  });

  it('points at the target job’s nearest item, even before any points', async () => {
    const h = await setup();
    await h.run(d.setTarget('sara', 'acme', ecsfProfileId('responder')));
    const step = h.step('2026-01-03T12:00:00.000Z');
    expect(step).toMatchObject({ kind: 'skill', points: 0, needed: 10 });
    expect(step.kind === 'skill' && step.competency.tags).toContain(ecsfProfileId('responder'));
  });
});
