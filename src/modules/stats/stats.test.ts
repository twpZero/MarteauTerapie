import { generateSymmetricKey, open, seal, type PayloadVault, type SymmetricKey } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { catalogDrafts as c, catalogModule, flagSpec, type QuizSpec } from '../catalog';
import { classroomDrafts as cl, classroomModule, type SessionInput } from '../classroom';
import { groupDrafts, groupsModule } from '../groups';
import { tenancyDrafts } from '../tenancy';
import { acme } from '../testing/org';
import {
  activityByDay,
  activityOf,
  courseLearnersInScope,
  courseStats,
  coursesInScope,
  coursesOfGroup,
  groupStats,
  hasStats,
  learnerReport,
  learnerStats,
  learnersInScope,
  mean,
  median,
  overview,
  statsModule,
  statsScope,
} from '.';

/** A device that holds every key: the keyring is tested in adapters/keyring. */
function allKeys(key: SymmetricKey): PayloadVault {
  return {
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  };
}

const quiz: QuizSpec = {
  passScore: 1,
  questions: [
    {
      id: 'q1',
      prompt: 'HTTPS port?',
      choices: [
        { id: 'a', text: '443' },
        { id: 'b', text: '80' },
      ],
      correct: ['a'],
    },
  ],
};

const lecture = (day: string): SessionInput => ({
  title: `Lecture ${day}`,
  groups: ['blue'],
  start: `2025-12-${day}T09:00:00.000Z`,
  end: `2025-12-${day}T11:00:00.000Z`,
  meeting: { kind: 'none' },
});

/** The clock of the harness starts on 2026-01-01. */
const soon = new Date('2026-01-10T00:00:00.000Z');
const later = new Date('2026-02-01T00:00:00.000Z');

/**
 * Tom teaches "web-101" (two lessons, a quiz and a flag) to the blue group (Sara, Sam).
 * Sara completes it and attends; Sam fails both exercises and misses three lectures.
 */
async function setup() {
  const h = await acme([groupsModule, accessModule, catalogModule, classroomModule, statsModule]);
  h.runtime.useVault(allKeys(await generateSymmetricKey('k')));
  const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
  await run(c.createCourse('tom', 'acme', 'web-101', { title: 'Web basics' }));
  await run(c.createLesson('tom', 'acme', 'web-101', 'l1', 'HTTP'));
  await run(
    c.createExercise('tom', 'acme', 'l1', 'x-quiz', { title: 'Ports', kind: 'quiz', spec: quiz }),
  );
  await run(c.createLesson('tom', 'acme', 'web-101', 'l2', 'Recon'));
  await run(
    c.createExercise('tom', 'acme', 'l2', 'x-flag', {
      title: 'Find it',
      kind: 'flag',
      spec: flagSpec('Find the flag', 'FLAG{robots}', 'salt-salt'),
    }),
  );
  await run(c.publishCourse('tom', 'acme', 'web-101'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'web-101' },
      { to: { kind: 'group', id: 'blue' }, permission: 'view' },
    ),
  );

  await run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
  await run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
  await run(c.attempt('sara', 'acme', 'x-flag', { flag: 'FLAG{robots}' }));
  await run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
  await run(c.attempt('sam', 'acme', 'x-quiz', { answers: { q1: ['b'] } }));
  await run(c.attempt('sam', 'acme', 'x-quiz', { answers: { q1: ['b'] } }));
  await run(c.attempt('sam', 'acme', 'x-flag', { flag: 'nope' }));

  for (const day of ['01', '02', '03']) {
    await run(cl.schedule('tom', 'acme', `s${day}`, lecture(day)));
    await run(cl.mark('tom', 'acme', `s${day}`, { learner: 'sara', status: 'present' }));
    await run(cl.mark('tom', 'acme', `s${day}`, { learner: 'sam', status: 'absent' }));
  }
  await run(
    cl.schedule('tom', 'acme', 'next', {
      ...lecture('01'),
      start: '2026-06-01T09:00:00.000Z',
      end: '2026-06-01T10:00:00.000Z',
    }),
  );
  return { ...h, run, s: () => h.runtime.state };
}

describe('stats: scope', () => {
  it('shows the organisation to its stats viewers, and teachers and viewers their own part', async () => {
    const h = await setup();
    await h.run(tenancyDrafts.setRoles('olga', 'acme', 'xena', ['analyst']));
    for (const who of ['olga', 'adam', 'xena']) {
      expect(statsScope(h.s(), 'acme', who)).toEqual({
        all: true,
        groups: ['blue'],
        courses: ['web-101'],
      });
    }
    expect(learnersInScope(h.s(), 'acme', statsScope(h.s(), 'acme', 'olga'))).toEqual([
      'sam',
      'sara',
    ]);

    // Tom manages the group and edits the course
    expect(statsScope(h.s(), 'acme', 'tom')).toEqual({
      all: false,
      groups: ['blue'],
      courses: ['web-101'],
    });
    // Tina sees nothing, until she teaches the group
    expect(hasStats(statsScope(h.s(), 'acme', 'tina'))).toBe(false);
    await h.run(cl.update('tom', 'acme', 's01', { ...lecture('01'), teachers: ['tina'] }));
    expect(statsScope(h.s(), 'acme', 'tina')).toEqual({
      all: false,
      groups: ['blue'],
      courses: [],
    });

    // A stats viewer of the group sees the group, and its courses through it
    await h.run(groupDrafts.addMember('olga', 'acme', 'blue', 'adam', 'viewer'));
    await h.run(tenancyDrafts.setRoles('olga', 'acme', 'adam', ['student']));
    const adam = statsScope(h.s(), 'acme', 'adam');
    expect(adam).toEqual({ all: false, groups: ['blue'], courses: [] });
    expect(coursesInScope(h.s(), 'acme', adam)).toEqual(['web-101']);
    expect(learnersInScope(h.s(), 'acme', adam)).toEqual(['sam', 'sara']);
    // Adam, a student who only follows the group, is nobody's fellow learner
    expect(courseLearnersInScope(h.s(), 'acme', 'web-101', adam)).toEqual(['sam', 'sara']);
    const olga = statsScope(h.s(), 'acme', 'olga');
    expect(courseLearnersInScope(h.s(), 'acme', 'web-101', olga)).toEqual(['sam', 'sara']);
    // Once he joins a group as a learner, he counts
    await h.run(groupDrafts.create('olga', 'acme', 'red', 'Red team'));
    await h.run(groupDrafts.addMember('olga', 'acme', 'red', 'adam'));
    expect(courseLearnersInScope(h.s(), 'acme', 'web-101', olga)).toEqual(['adam', 'sam', 'sara']);
    expect(statsScope(h.s(), 'acme', 'sara')).toEqual({ all: false, groups: [], courses: [] });
  });

  it('shows trainers the people they invited by name', async () => {
    const h = await setup();
    await h.run(tenancyDrafts.setRoles('olga', 'acme', 'xena', ['student']));
    await h.run(
      cl.schedule('tina', 'acme', 'one', { ...lecture('04'), groups: [], learners: ['xena'] }),
    );
    await h.run(cl.mark('tina', 'acme', 'one', { learner: 'xena', status: 'present' }));
    const tina = statsScope(h.s(), 'acme', 'tina');
    expect(tina).toEqual({ all: false, groups: [], courses: [], learners: ['xena'] });
    expect(hasStats(tina)).toBe(true);
    expect(learnersInScope(h.s(), 'acme', tina)).toEqual(['xena']);
    const report = learnerReport(h.s(), 'acme', tina, 'xena', later)!;
    expect(report.attendance.map((a) => a.session.id)).toEqual(['one']);
  });

  it('finds the courses a group takes', async () => {
    const h = await setup();
    await h.run(c.createCourse('tom', 'acme', 'net-101', { title: 'Networks' }));
    await h.run(c.publishCourse('tom', 'acme', 'net-101'));
    await h.run(
      c.createPath('tom', 'acme', 'p1', {
        title: 'Track',
        courses: ['net-101'],
      }),
    );
    await h.run(c.publishPath('tom', 'acme', 'p1'));
    expect(coursesOfGroup(h.s(), 'acme', 'blue')).toEqual(['web-101']);
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'path', id: 'p1' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );
    expect(coursesOfGroup(h.s(), 'acme', 'blue')).toEqual(['net-101', 'web-101']);
  });
});

describe('stats: KPIs', () => {
  it('records when learners were active and what they touched first', async () => {
    const h = await setup();
    const sara = activityOf(h.s(), 'acme', 'sara');
    expect(sara.days).toEqual(['2026-01-01']);
    expect(Object.keys(sara.touched).sort()).toEqual(['l1', 'l2', 'x-flag', 'x-quiz']);
    expect(activityOf(h.s(), 'acme', 'tom').days).toEqual([]);
    const days = activityByDay(h.s(), 'acme', ['sara', 'sam'], soon, 10);
    expect(days).toHaveLength(10);
    expect(days.find((d) => d.day === '2026-01-01')?.active).toBe(2);
  });

  it('follows a course: completion, drop-off, scores and attempts', async () => {
    const h = await setup();
    const stats = courseStats(h.s(), 'acme', 'web-101', ['sara', 'sam', 'xena']);
    expect(stats).toMatchObject({
      learners: 3,
      started: 2,
      completed: 1,
      completionRate: 1 / 3,
      averageScore: 0.5,
      medianScore: 0.5,
    });
    expect(stats.medianDays).toBeGreaterThanOrEqual(0);
    expect(stats.lessons).toEqual([
      { lesson: 'l1', title: 'HTTP', reached: 2, completed: 1 },
      { lesson: 'l2', title: 'Recon', reached: 2, completed: 1 },
    ]);
    expect(stats.exercises[0]).toMatchObject({
      exercise: 'x-quiz',
      attempted: 2,
      passed: 1,
      passRate: 0.5,
      averageAttempts: 1.5,
      averageBest: 0.5,
    });
    expect(stats.rows.map((r) => [r.learner, r.status, r.done])).toEqual([
      ['sara', 'completed', 2],
      ['sam', 'inProgress', 0],
      ['xena', 'notStarted', 0],
    ]);
    expect(courseStats(h.s(), 'acme', 'web-101', [])).toMatchObject({ learners: 0, started: 0 });
  });

  it('flags learners at risk, with reasons', async () => {
    const h = await setup();
    const options = { courses: ['web-101'] };
    const sam = learnerStats(h.s(), 'acme', 'sam', soon, options);
    expect(sam.attendance).toMatchObject({ recorded: 3, rate: 0 });
    expect(sam.averageScore).toBe(0);
    expect(sam.risks).toEqual(['attendance', 'absences', 'scores']);
    expect(learnerStats(h.s(), 'acme', 'sara', soon, options).risks).toEqual([]);
    // A month later, without learning, both need attention
    expect(learnerStats(h.s(), 'acme', 'sara', later, options).risks).toEqual(['inactive']);
    // Low evaluations count too
    await h.run(
      cl.saveRubric('tom', 'acme', 'r1', {
        title: 'Report',
        criteria: [
          {
            id: 'c',
            title: 'Clarity',
            weight: 1,
            levels: [
              { id: 'no', label: 'No', points: 0 },
              { id: 'yes', label: 'Yes', points: 1 },
            ],
          },
        ],
      }),
    );
    await h.run(
      cl.evaluate('tom', 'acme', 'e1', { learner: 'sara', rubric: 'r1', scores: { c: 'no' } }),
    );
    const sara = learnerStats(h.s(), 'acme', 'sara', soon, options);
    expect(sara).toMatchObject({ evaluation: 0, evaluations: 1, risks: ['evaluations'] });
  });

  it('sums up a group: attendance per session, completion and learners at risk', async () => {
    const h = await setup();
    const blue = groupStats(h.s(), 'acme', 'blue', soon)!;
    expect(blue.courses).toEqual(['web-101']);
    expect(blue.sessions.map((s) => [s.session.id, s.recorded, s.rate])).toEqual([
      ['s03', 2, 0.5],
      ['s02', 2, 0.5],
      ['s01', 2, 0.5],
    ]);
    expect(blue.summary).toEqual({
      learners: 2,
      active7: 0,
      active30: 2,
      attendanceRate: 0.5,
      absences: 3,
      lates: 0,
      completionRate: 0.5,
      averageScore: 0.5,
      atRisk: 1,
    });
    expect(groupStats(h.s(), 'acme', 'nope', soon)).toBeUndefined();
  });

  it('gives an overview of a scope, and a learner as far as it reaches', async () => {
    const h = await setup();
    const all = overview(h.s(), 'acme', statsScope(h.s(), 'acme', 'olga'), soon);
    expect(all.summary).toMatchObject({ learners: 3, attendanceRate: 0.5, atRisk: 1 });
    expect(all.groups.map((g) => [g.group.id, g.summary.learners])).toEqual([['blue', 2]]);
    expect(all.courses.map((c) => [c.course, c.learners, c.completed])).toEqual([
      ['web-101', 2, 1],
    ]);

    await h.run(groupDrafts.addMember('olga', 'acme', 'blue', 'xena', 'viewer'));
    const xena = statsScope(h.s(), 'acme', 'xena');
    expect(overview(h.s(), 'acme', xena, soon).summary.learners).toBe(2);
    const sam = learnerReport(h.s(), 'acme', xena, 'sam', soon)!;
    expect(sam.attendance.map((a) => [a.session.id, a.record?.status])).toEqual([
      ['s03', 'absent'],
      ['s02', 'absent'],
      ['s01', 'absent'],
    ]);
    expect(sam.stats.courses.map((c) => c.course)).toEqual(['web-101']);
    expect(learnerReport(h.s(), 'acme', xena, 'tina', soon)).toBeUndefined();
    expect(
      learnerReport(h.s(), 'acme', statsScope(h.s(), 'acme', 'olga'), 'sara', soon)?.evaluations,
    ).toEqual([]);
  });

  it('computes means and medians', () => {
    expect(mean([])).toBeUndefined();
    expect(median([])).toBeUndefined();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
  });
});
