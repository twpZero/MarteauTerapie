import { accessDrafts, accessModule, resourceOf } from '../access';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  canSeeCourse,
  canSeePath,
  catalogDrafts as c,
  catalogModule,
  catalogOf,
  courseProgress,
  courseStatus,
  flagSpec,
  lessonStatus,
  progressOf,
  type QuizSpec,
} from '.';

const quizSpec: QuizSpec = {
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

/** tom authors "web-101" (2 lessons, a quiz and a flag), shared with group "blue" (sara, xena). */
async function setup(classification: 'internal' | 'external' = 'internal') {
  const h = await acme([groupsModule, accessModule, catalogModule]);
  const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'xena'));

  await run(c.createCourse('tom', 'acme', 'web-101', { title: 'Web basics', classification }));
  await run(c.createLesson('tom', 'acme', 'web-101', 'l1', 'HTTP'));
  await run(
    c.updateLesson('tom', 'acme', 'l1', {
      title: 'HTTP and TLS',
      blocks: [
        { id: 'b1', type: 'text', markdown: '# HTTP' },
        { id: 'b2', type: 'video', url: 'https://example.org/v.mp4' },
      ],
    }),
  );
  await run(
    c.createExercise('tom', 'acme', 'l1', 'x-quiz', {
      title: 'Ports',
      kind: 'quiz',
      spec: quizSpec,
    }),
  );
  await run(c.createLesson('tom', 'acme', 'web-101', 'l2', 'Recon'));
  await run(
    c.createExercise('tom', 'acme', 'l2', 'x-flag', {
      title: 'Find it',
      kind: 'flag',
      spec: flagSpec('Find the hidden flag', 'FLAG{robots}', 'salt-salt'),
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
  const s = () => h.runtime.state;
  return { ...h, run, s };
}

const derived = (h: Awaited<ReturnType<typeof setup>>, type: string, actor?: string) =>
  h.runtime
    .log()
    .filter(
      (e) => e.event.type === type && e.status === 'applied' && (!actor || e.event.actor === actor),
    );

describe('catalog: authoring', () => {
  it('registers new courses for access control, owned by their author', async () => {
    const h = await setup();
    expect(resourceOf(h.s(), 'acme', { kind: 'course', id: 'web-101' })).toMatchObject({
      owner: 'tom',
      classification: 'internal',
    });
    expect(derived(h, 'access.resource.registered')[0]?.derived).toBe(true);
    expect(catalogOf(h.s()).courses['web-101']).toMatchObject({
      title: 'Web basics',
      lessons: ['l1', 'l2'],
      published: true,
    });
    expect(catalogOf(h.s()).lessons.l1).toMatchObject({
      title: 'HTTP and TLS',
      exercises: ['x-quiz'],
    });
  });

  it('lets only authors create and only editors change content', async () => {
    const h = await setup();
    await expect(
      h.run(c.createCourse('sara', 'acme', 'mine', { title: 'Mine', classification: 'internal' })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        c.createCourse('tina', 'acme', 'web-101', { title: 'Dup', classification: 'internal' }),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.updateCourse('tina', 'acme', 'web-101', { title: 'Hijack' })),
    ).rejects.toThrow('Not allowed');
    await expect(h.run(c.createLesson('sara', 'acme', 'web-101', 'l3', 'x'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(c.updateCourse('adam', 'acme', 'web-101', { title: 'Web basics (admin)' }));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'web-101' },
        { to: { kind: 'user', id: 'tina' }, permission: 'edit' },
      ),
    );
    await h.run(
      c.updateCourse('tina', 'acme', 'web-101', {
        title: 'Co-authored',
        summary: 'With Tina',
        sequential: true,
      }),
    );
    expect(catalogOf(h.s()).courses['web-101']).toMatchObject({
      title: 'Co-authored',
      summary: 'With Tina',
      sequential: true,
    });
  });

  it('validates content', async () => {
    const h = await setup();
    await expect(
      h.run(c.createCourse('tom', 'acme', 'x', { title: ' ', classification: 'secret' as never })),
    ).rejects.toThrow(/title is required.*classification/);
    await expect(
      h.run(c.updateCourse('tom', 'acme', 'web-101', { title: 'x'.repeat(121) })),
    ).rejects.toThrow('at most 120');
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'L',
          blocks: [{ id: 'v', type: 'video', url: 'http://insecure' }],
        }),
      ),
    ).rejects.toThrow('https URL');
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'L',
          blocks: [{ id: 'v', type: 'iframe' } as never, {} as never],
        }),
      ),
    ).rejects.toThrow(/unknown type.*needs an id/);
    await expect(
      h.run(c.updateLesson('tom', 'acme', 'l1', { title: 'L', blocks: 'nope' as never })),
    ).rejects.toThrow('blocks must be a list');
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'L',
          blocks: Array.from({ length: 101 }, (_, i) => ({
            id: `${i}`,
            type: 'text' as const,
            markdown: 'x',
          })),
        }),
      ),
    ).rejects.toThrow('at most 100 blocks');
    await expect(
      h.run(
        c.updateCourse('tom', 'acme', 'web-101', { title: 'T', requires: { kind: 1 } as never }),
      ),
    ).rejects.toThrow('invalid requirements');
    await expect(
      h.run(c.updateCourse('tom', 'acme', 'web-101', { title: 'T', requires: 'x' as never })),
    ).rejects.toThrow('requires has invalid requirements');
    await expect(
      h.run(c.createExercise('tom', 'acme', 'l1', 'x2', { title: 'T', kind: 'essay', spec: {} })),
    ).rejects.toThrow('unknown exercise kind');
    await expect(
      h.run(
        c.updateExercise('tom', 'acme', 'x-quiz', {
          title: 'T',
          kind: 'flag',
          spec: flagSpec('p', 'f', 'salt-salt'),
        }),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run({ ...c.createLesson('tom', 'acme', 'web-101', 'l9', 'T'), payload: { title: 'T' } }),
    ).rejects.toThrow('course is required');
  });

  it('reorders, removes lessons and exercises', async () => {
    const h = await setup();
    await expect(h.run(c.reorderLessons('tom', 'acme', 'web-101', ['l2']))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.run({ ...c.reorderLessons('tom', 'acme', 'web-101', []), payload: {} }),
    ).rejects.toThrow('lessons must be a list');
    await h.run(c.reorderLessons('tom', 'acme', 'web-101', ['l2', 'l1']));
    expect(catalogOf(h.s()).courses['web-101']?.lessons).toEqual(['l2', 'l1']);
    await h.run(
      c.updateExercise('tom', 'acme', 'x-quiz', {
        title: 'Ports v2',
        kind: 'quiz',
        spec: quizSpec,
      }),
    );
    await h.run(c.removeExercise('tom', 'acme', 'x-quiz'));
    expect(catalogOf(h.s()).lessons.l1?.exercises).toEqual([]);
    await h.run(c.removeLesson('tom', 'acme', 'l1'));
    expect(catalogOf(h.s()).courses['web-101']?.lessons).toEqual(['l2']);
    await expect(h.run(c.removeLesson('tom', 'acme', 'l1'))).rejects.toThrow('Not allowed');
  });
});

describe('catalog: visibility', () => {
  it('shows published courses to granted groups only', async () => {
    const h = await setup();
    expect(canSeeCourse(h.s(), 'acme', 'sara', 'web-101')).toBe(true);
    expect(canSeeCourse(h.s(), 'acme', 'sam', 'web-101')).toBe(false);
    await h.run(c.unpublishCourse('tom', 'acme', 'web-101'));
    expect(canSeeCourse(h.s(), 'acme', 'sara', 'web-101')).toBe(false);
    expect(canSeeCourse(h.s(), 'acme', 'tom', 'web-101')).toBe(true); // preview
    expect(canSeeCourse(h.s(), 'acme', 'tom', 'ghost')).toBe(false);
  });

  it('keeps internal courses from external members of the group', async () => {
    const internal = await setup('internal');
    expect(canSeeCourse(internal.s(), 'acme', 'xena', 'web-101')).toBe(false);
    await expect(
      internal.run(c.attempt('xena', 'acme', 'x-quiz', { answers: { q1: ['a'] } })),
    ).rejects.toThrow('Not allowed');
    const external = await setup('external');
    expect(canSeeCourse(external.s(), 'acme', 'xena', 'web-101')).toBe(true);
  });

  it('hides archived courses and freezes them', async () => {
    const h = await setup();
    await h.run(c.archiveCourse('tom', 'acme', 'web-101'));
    expect(canSeeCourse(h.s(), 'acme', 'tom', 'web-101')).toBe(false);
    await expect(h.run(c.updateCourse('tom', 'acme', 'web-101', { title: 'x' }))).rejects.toThrow(
      'Not allowed',
    );
  });
});

describe('catalog: learning', () => {
  it('grades attempts itself, so a forged "success" does not pass', async () => {
    const h = await setup();
    await h.run({
      ...c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['b'] } }),
      result: { success: true, score: 1 },
    });
    expect(progressOf(h.s(), 'acme', 'sara').exercises['x-quiz']).toEqual({
      attempts: 1,
      best: 0,
      passed: false,
    });
    expect(derived(h, 'catalog.exercise.passed')).toHaveLength(0);
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    expect(progressOf(h.s(), 'acme', 'sara').exercises['x-quiz']).toEqual({
      attempts: 3,
      best: 1,
      passed: true,
    });
    expect(derived(h, 'catalog.exercise.passed', 'sara')).toHaveLength(1); // once
  });

  it('completes lessons only once their exercises pass, then completes the course', async () => {
    const h = await setup();
    await expect(h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await expect(h.run(c.completeLesson('sara', 'acme', 'other', 'l1'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await expect(h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'))).rejects.toThrow(
      'Not allowed',
    );
    expect(courseProgress(h.s(), 'acme', 'sara', 'web-101')).toEqual({
      done: 1,
      total: 2,
      completed: false,
    });

    await h.run(c.attempt('sara', 'acme', 'x-flag', { flag: 'flag{ROBOTS}' }));
    const done = await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
    expect(courseProgress(h.s(), 'acme', 'sara', 'web-101')).toEqual({
      done: 2,
      total: 2,
      completed: true,
    });
    const [completed] = derived(h, 'catalog.course.completed', 'sara');
    expect(h.runtime.explain(completed!.event.id).map((e) => e.id)).toEqual([
      done.id,
      completed!.event.id,
    ]);
    expect(h.runtime.rules.list().length).toBeGreaterThan(0);
  });

  it('never accepts rule-only events from users', async () => {
    const h = await setup();
    const forged = {
      type: 'catalog.course.completed',
      actor: 'sara',
      object: { kind: 'course', id: 'web-101' },
      context: { tenant: 'acme', scope: { kind: 'tenant' as const } },
    };
    await expect(h.run(forged)).rejects.toThrow('Not allowed');
    await expect(h.run({ ...forged, type: 'catalog.exercise.passed' })).rejects.toThrow(
      'Not allowed',
    );
  });

  it('locks lessons in sequential courses', async () => {
    const h = await setup();
    await h.run(
      c.updateCourse('tom', 'acme', 'web-101', { title: 'Web basics', sequential: true }),
    );
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l2')).toEqual({
      unlocked: false,
      missing: [{ kind: 'completed', ref: 'l1' }],
    });
    await expect(
      h.run(c.attempt('sara', 'acme', 'x-flag', { flag: 'FLAG{robots}' })),
    ).rejects.toThrow('Not allowed');
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l2').unlocked).toBe(true);
  });

  it('combines lesson requirements with the sequence', async () => {
    const h = await setup();
    await h.run(
      c.updateCourse('tom', 'acme', 'web-101', { title: 'Web basics', sequential: true }),
    );
    await h.run(
      c.updateLesson('tom', 'acme', 'l2', {
        title: 'Recon',
        blocks: [],
        requires: { kind: 'completed', ref: 'x-quiz' },
      }),
    );
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l2').missing).toEqual([
      { kind: 'completed', ref: 'l1' },
      { kind: 'completed', ref: 'x-quiz' },
    ]);
    await h.run(
      c.updateLesson('tom', 'acme', 'l1', {
        title: 'HTTP',
        blocks: [],
        requires: { kind: 'completed', ref: 'l2' },
      }),
    );
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l1').unlocked).toBe(false);
    await h.run(c.updateLesson('tom', 'acme', 'l1', { title: 'HTTP', blocks: [], requires: null }));
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l1').unlocked).toBe(true);
    expect(lessonStatus(h.s(), 'acme', 'sara', 'ghost')).toEqual({ unlocked: false, missing: [] });
  });

  it('unlocks a course once its prerequisite course is completed', async () => {
    const h = await setup();
    await h.run(
      c.createCourse('tom', 'acme', 'web-201', {
        title: 'Web attacks',
        classification: 'internal',
      }),
    );
    await h.run(
      c.updateCourse('tom', 'acme', 'web-201', {
        title: 'Web attacks',
        requires: { kind: 'completed', ref: 'web-101' },
      }),
    );
    await h.run(c.createLesson('tom', 'acme', 'web-201', 'l21', 'SQLi'));
    await h.run(c.publishCourse('tom', 'acme', 'web-201'));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'web-201' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );
    expect(courseStatus(h.s(), 'acme', 'sara', 'web-201')).toEqual({
      unlocked: false,
      missing: [{ kind: 'completed', ref: 'web-101' }],
    });
    expect(lessonStatus(h.s(), 'acme', 'sara', 'l21').unlocked).toBe(false);
    await expect(h.run(c.completeLesson('sara', 'acme', 'web-201', 'l21'))).rejects.toThrow(
      'Not allowed',
    );

    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.run(c.attempt('sara', 'acme', 'x-flag', { flag: 'FLAG{robots}' }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
    expect(courseStatus(h.s(), 'acme', 'sara', 'web-201').unlocked).toBe(true);
    await h.run(c.completeLesson('sara', 'acme', 'web-201', 'l21'));
    expect(courseStatus(h.s(), 'acme', 'sara', 'ghost')).toEqual({ unlocked: false, missing: [] });
  });

  it('answers progress queries for rules and replays identically', async () => {
    const h = await setup();
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.runtime.setRule({
      id: 'first-lesson',
      when: { type: 'catalog.lesson.completed' },
      if: {
        all: [
          {
            query: 'catalog.lessonsCompleted',
            args: { tenant: 'acme', user: '{{event.actor}}' },
            eq: 1,
          },
          {
            query: 'catalog.coursesCompleted',
            args: { tenant: 'acme', user: '{{event.actor}}' },
            eq: 0,
          },
        ],
      },
      then: [
        { type: 'catalog.exercise.passed', object: { kind: 'exercise', id: 'first-lesson-bonus' } },
      ],
    });
    expect(derived(h, 'catalog.exercise.passed', 'sara').map((e) => e.event.object.id)).toContain(
      'first-lesson-bonus',
    );
    const before = JSON.stringify(catalogOf(h.s()));
    await h.runtime.rebuild();
    expect(JSON.stringify(catalogOf(h.s()))).toBe(before);
  });
});

describe('catalog: learning paths', () => {
  it('groups courses into a path that completes with them', async () => {
    const h = await setup();
    await expect(
      h.run(
        c.createPath('tom', 'acme', 'p1', {
          title: 'Web track',
          classification: 'internal',
          courses: ['ghost'],
        }),
      ),
    ).rejects.toThrow('Not allowed');
    await h.run(
      c.createPath('tom', 'acme', 'p1', {
        title: 'Web track',
        classification: 'internal',
        courses: ['web-101'],
      }),
    );
    expect(canSeePath(h.s(), 'acme', 'sara', 'p1')).toBe(false);
    await h.run(c.publishPath('tom', 'acme', 'p1'));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'path', id: 'p1' },
        { to: { kind: 'group', id: 'blue' }, permission: 'view' },
      ),
    );
    expect(canSeePath(h.s(), 'acme', 'sara', 'p1')).toBe(true);
    expect(h.s().progress({ kind: 'completed', ref: 'p1' }, { tenant: 'acme', user: 'sara' })).toBe(
      false,
    );

    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.run(c.attempt('sara', 'acme', 'x-flag', { flag: 'FLAG{robots}' }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
    expect(h.s().progress({ kind: 'completed', ref: 'p1' }, { tenant: 'acme', user: 'sara' })).toBe(
      true,
    );
    expect(
      derived(h, 'catalog.path.completed').map(({ event: e }) => [
        e.actor,
        e.object.id,
        e.context.rule,
      ]),
    ).toEqual([['sara', 'p1', 'catalog.path-completed']]);
    expect(progressOf(h.s(), 'acme', 'sara').paths.p1).toBeDefined();
    const sara = { tenant: 'acme', user: 'sara' };
    expect(
      ['lessons', 'courses', 'paths'].map((kind) => h.s().progress({ kind, ref: '' }, sara)),
    ).toEqual([2, 1, 1]);
    expect(
      h.s().progress({ kind: 'completed', ref: 'nothing' }, { tenant: 'acme', user: 'sara' }),
    ).toBe(false);

    await expect(
      h.run(c.updatePath('tina', 'acme', 'p1', { title: 'x', courses: [] })),
    ).rejects.toThrow('Not allowed');
    await h.run(c.updatePath('tom', 'acme', 'p1', { title: 'Web track 2026', courses: [] }));
    await expect(
      h.run({
        ...c.updatePath('tom', 'acme', 'p1', { title: 'x', courses: [] }),
        payload: { title: 'x' },
      }),
    ).rejects.toThrow('courses must be a list');
    await expect(
      h.run({
        ...c.createPath('tom', 'acme', 'p2', {
          title: 'x',
          classification: 'internal',
          courses: [],
        }),
        payload: { title: 'x', classification: 'internal' },
      }),
    ).rejects.toThrow('courses must be a list');
    await h.run(c.unpublishPath('tom', 'acme', 'p1'));
    expect(canSeePath(h.s(), 'acme', 'sara', 'p1')).toBe(false);
    expect(canSeePath(h.s(), 'acme', 'tom', 'p1')).toBe(true);
    await h.run(c.archivePath('tom', 'acme', 'p1'));
    expect(canSeePath(h.s(), 'acme', 'tom', 'p1')).toBe(false);
  });
});
