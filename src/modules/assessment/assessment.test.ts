import type { EventDraft } from '@/core';
import { accessModule } from '../access';
import { catalogDrafts, catalogModule } from '../catalog';
import { classroomDrafts as c, classroomModule, sessionOf, type SessionInput } from '../classroom';
import {
  aptitudeId,
  competencyDrafts as d,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
  levelInfo,
  standingOf,
} from '../competency';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  assessmentDrafts as a,
  assessmentModule,
  focusOf,
  pointsDue,
  ratingErrors,
  ratingsIn,
  ratingsOf,
} from '.';

const lecture: SessionInput = {
  title: 'Incident drill',
  groups: ['blue'],
  start: '2026-01-01T00:00:00.000Z',
  end: '2026-01-01T02:00:00.000Z',
  meeting: { kind: 'none' },
};

const pressure = ecsfItemId('soft', 'Work under pressure');
const logs = ecsfItemId('know-how', 'Manage and analyse log files');
const threats = ecsfItemId('knowledge', 'Cyber threats');

async function setup() {
  const h = await acme([groupsModule, competencyModule, classroomModule, assessmentModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const s = () => h.runtime.state;
  await run(d.importFramework('olga', 'acme', ecsfFramework));
  await run(d.importFramework('olga', 'acme', ecsfSkills));
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
  await run(c.schedule('tom', 'acme', 's1', lecture));
  const points = (user: string, competency: string) =>
    standingOf(s(), 'acme', user, competency).points;
  return { ...h, run, s, points };
}

describe('assessment: ratings in live sessions', () => {
  it('turns ratings into aptitude points, kept as evidence of the session', async () => {
    const h = await setup();
    expect(ecsfSkills.competencies?.some((x) => x.id === pressure)).toBe(true);
    expect(ecsfSkills.competencies?.find((x) => x.id === pressure)?.tags?.[0]).toBe(
      aptitudeId('soft'),
    );
    await h.run(
      a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 3, [logs]: 1 } }),
    );
    expect(h.points('sara', pressure)).toBe(20);
    expect(h.points('sara', logs)).toBe(2);
    expect(levelInfo(h.s(), 'acme', 'sara', pressure).level).toBe(1);
    const evidence = standingOf(h.s(), 'acme', 'sara', pressure).evidence[0];
    expect(evidence).toMatchObject({
      kind: 'points',
      by: 'tom',
      source: 'rule',
      points: 20,
      rating: 3,
      object: { kind: 'session', id: 's1' },
    });
    expect(ratingsIn(h.s(), 'acme', 's1', 'sara')[pressure]).toMatchObject({
      rating: 3,
      previous: 0,
      by: 'tom',
    });
    expect(
      ratingsOf(h.s(), 'acme', 'sara')
        .map((r) => r.competency)
        .sort(),
    ).toEqual([logs, pressure].sort());
    expect(h.points('sam', pressure)).toBe(0);
  });

  it('corrects a rating within a session instead of adding it up', async () => {
    const h = await setup();
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 2 } }));
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 4 } }));
    expect(h.points('sara', pressure)).toBe(30);
    // The same rating again changes nothing; a lower one takes the difference back.
    const before = h.runtime.log().length;
    await h.run(
      a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 4, [threats]: 0 } }),
    );
    expect(
      h.runtime.log().filter((e) => e.event.type === 'competency.points.adjusted'),
    ).toHaveLength(2);
    expect(h.runtime.log().length).toBe(before + 1);
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 1 } }));
    expect(h.points('sara', pressure)).toBe(2);
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 0 } }));
    expect(h.points('sara', pressure)).toBe(0);
    // Another session adds up.
    await h.run(c.schedule('tom', 'acme', 's2', lecture));
    await h.run(a.rate('tom', 'acme', 's2', { learner: 'sara', ratings: { [pressure]: 3 } }));
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 3 } }));
    expect(h.points('sara', pressure)).toBe(40);
    expect(levelInfo(h.s(), 'acme', 'sara', pressure).level).toBe(2);
  });

  it('rebuilds the same points on replay', async () => {
    const h = await setup();
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 2 } }));
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 3 } }));
    await h.runtime.rebuild();
    expect(h.points('sara', pressure)).toBe(20);
    expect(
      pointsDue(
        h.s(),
        'acme',
        's1',
        'sara',
        ratingsIn(h.s(), 'acme', 's1', 'sara')[pressure]!.event,
      ),
    ).toEqual([{ user: 'sara', competency: pressure, delta: 10, rating: 3 }]);
  });

  it('lets only the session’s teachers rate its learners, once it has started', async () => {
    const h = await setup();
    const rate = (
      actor: string,
      session: string,
      learner: string,
      ratings: Record<string, number>,
    ) => h.run(a.rate(actor, 'acme', session, { learner, ratings } as never));
    // Not a teacher of the session, a learner, or someone outside it
    await expect(rate('tina', 's1', 'sara', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    await expect(rate('sam', 's1', 'sara', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    await expect(rate('tom', 's1', 'xena', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    await expect(rate('tom', 's1', 'tom', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    // Unknown session or competency, or an archived one
    await expect(rate('tom', 'ghost', 'sara', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    await expect(rate('tom', 's1', 'sara', { ghost: 2 })).rejects.toThrow('Not allowed');
    await h.run(d.archive('olga', 'acme', logs));
    await expect(rate('tom', 's1', 'sara', { [logs]: 2 })).rejects.toThrow('Not allowed');
    // Not started yet, or cancelled
    await h.run(
      c.schedule('tom', 'acme', 'later', {
        ...lecture,
        start: '2099-01-01T09:00:00.000Z',
        end: '2099-01-01T10:00:00.000Z',
      }),
    );
    await expect(rate('tom', 'later', 'sara', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    await h.run(c.cancel('tom', 'acme', 's1'));
    await expect(rate('tom', 's1', 'sara', { [pressure]: 2 })).rejects.toThrow('Not allowed');
    // An organisation manager may rate in any session.
    await h.run(c.schedule('tina', 'acme', 's3', lecture));
    await rate('adam', 's3', 'sara', { [pressure]: 2 });
    expect(h.points('sara', pressure)).toBe(10);
    // Nobody grants the points by hand.
    await expect(
      h.run({
        type: 'competency.points.adjusted',
        actor: 'tom',
        object: { kind: 'competency', id: pressure },
        context: { tenant: 'acme', scope: { kind: 'tenant' } },
        payload: { user: 'sara', delta: 100 },
      }),
    ).rejects.toThrow();
  });

  it('validates ratings', () => {
    expect(ratingErrors({ learner: 'sara', ratings: { x: 4 } })).toEqual([]);
    expect(ratingErrors({ learner: 'sara', ratings: { x: 0 } })).toEqual([]);
    expect(ratingErrors({ learner: 'sa ra', ratings: {} })).toEqual([
      'learner',
      'rate 1 to 200 competencies',
    ]);
    expect(ratingErrors({ learner: 'sara', ratings: { x: 5, y: 1.5 } })).toEqual([
      'x: rating from 0 to 4',
      'y: rating from 0 to 4',
    ]);
    expect(ratingErrors({ learner: 'sara', ratings: [] })).toEqual(['ratings']);
    expect(ratingErrors(undefined)).toEqual(['learner', 'ratings']);
    expect(ratingErrors({ learner: 'sara', ratings: { ['x'.repeat(201)]: 1 } })).toEqual([
      'competency id',
    ]);
  });

  it('focuses a session on the skills it names and those of its course', async () => {
    const h = await setup();
    await expect(
      h.run(c.schedule('tom', 'acme', 'bad', { ...lecture, focus: [pressure, pressure] })),
    ).rejects.toThrow(/focus/);
    await expect(
      h.run(
        c.schedule('tom', 'acme', 'big', {
          ...lecture,
          focus: Array.from({ length: 61 }, (_, i) => `c${i}`),
        }),
      ),
    ).rejects.toThrow(/focus/);
    await h.run(c.update('tom', 'acme', 's1', { ...lecture, focus: [pressure, logs, 'gone'] }));
    const session = () => sessionOf(h.s(), 'acme', 's1')!;
    expect(focusOf(h.s(), 'acme', session())).toEqual([pressure, logs]);
    await h.run(d.archive('olga', 'acme', logs));
    expect(focusOf(h.s(), 'acme', session())).toEqual([pressure]);
  });

  it('adds the skills aligned with the session’s course', async () => {
    const h = await acme([
      accessModule,
      groupsModule,
      competencyModule,
      catalogModule,
      classroomModule,
      assessmentModule,
    ]);
    const run = (draft: EventDraft) => h.runtime.dispatch(draft);
    await run(d.importFramework('olga', 'acme', ecsfFramework));
    await run(d.importFramework('olga', 'acme', ecsfSkills));
    await run(
      catalogDrafts.createCourse('tom', 'acme', 'ir-101', {
        title: 'Incident response',
        classification: 'internal',
      }),
    );
    await run(
      d.align('tom', 'acme', { kind: 'course', id: 'ir-101' }, threats, { level: 1, points: 10 }),
    );
    await run(
      c.schedule('tom', 'acme', 's2', {
        ...lecture,
        groups: [],
        course: 'ir-101',
        focus: [pressure],
      }),
    );
    expect(focusOf(h.runtime.state, 'acme', sessionOf(h.runtime.state, 'acme', 's2')!)).toEqual([
      pressure,
      threats,
    ]);
  });
});
