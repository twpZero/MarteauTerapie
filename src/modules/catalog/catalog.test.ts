import { accessDrafts, accessModule, resourceOf } from '../access';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import { base64Bytes } from './module';
import {
  attachmentOf,
  canSeeCourse,
  canSeePath,
  catalogDrafts as c,
  catalogModule,
  catalogOf,
  courseProgress,
  courseStatus,
  createCatalogModule,
  defaultExerciseKinds,
  flagSpec,
  lessonOf,
  lessonStatus,
  MAX_PDF_BYTES,
  pathDone,
  pathOf,
  progressOf,
  requiredSteps,
  stepsOf,
  type PathSection,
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

describe('catalog: training paths', () => {
  /** A path made of sections: a course, a lab of another course, a session, an optional course. */
  async function trackSetup(order: 'free' | 'sequential' = 'free') {
    const h = await acme([
      groupsModule,
      accessModule,
      createCatalogModule({ ...defaultExerciseKinds, lab: defaultExerciseKinds.flag! }),
    ]);
    const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
    for (const id of ['web', 'net', 'extra']) {
      await run(c.createCourse('tom', 'acme', id, { title: id, classification: 'internal' }));
      await run(c.createLesson('tom', 'acme', id, `${id}-l1`, 'Only lesson'));
      await run(c.publishCourse('tom', 'acme', id));
      await run(
        accessDrafts.grant(
          'tom',
          'acme',
          { kind: 'course', id },
          { to: { kind: 'tenant' }, permission: 'view' },
        ),
      );
    }
    await run(
      c.createExercise('tom', 'acme', 'net-l1', 'net-lab', {
        title: 'Pivot',
        kind: 'lab',
        spec: flagSpec('Pivot to the DMZ', 'FLAG{pivot}', 'salt-salt'),
      }),
    );
    const sections: PathSection[] = [
      {
        id: 's1',
        title: ' Basics ',
        steps: [
          { kind: 'course', ref: 'web' },
          { kind: 'session', ref: 'web', optional: false },
        ],
      },
      {
        id: 's2',
        title: 'Practice',
        steps: [
          { kind: 'lab', ref: 'net-lab' },
          { kind: 'course', ref: 'extra', optional: true },
        ],
      },
    ];
    await run(
      c.createPath('tom', 'acme', 'track', {
        title: 'Track',
        classification: 'internal',
        sections,
        order,
      }),
    );
    return { ...h, run, s: () => h.runtime.state };
  }

  it('keeps sections and steps; sessions are always optional', async () => {
    const h = await trackSetup('sequential');
    const path = pathOf(h.s(), 'acme', 'track')!;
    expect(path.order).toBe('sequential');
    expect(path.courses).toEqual(['web', 'extra']);
    expect(path.sections.map((x) => x.title)).toEqual(['Basics', 'Practice']);
    expect(stepsOf(path).map((st) => [st.kind, st.ref, !!st.optional])).toEqual([
      ['course', 'web', false],
      ['session', 'web', true],
      ['lab', 'net-lab', false],
      ['course', 'extra', true],
    ]);
    expect(requiredSteps(path).map((st) => st.ref)).toEqual(['web', 'net-lab']);
  });

  it('completes once the required course and lab are done, whatever finishes last', async () => {
    const h = await trackSetup();
    const sara = { tenant: 'acme', user: 'sara' };
    await h.run(c.completeLesson('sara', 'acme', 'web', 'web-l1'));
    expect(h.s().progress({ kind: 'completed', ref: 'track' }, sara)).toBe(false);
    expect(derived(h as never, 'catalog.path.completed')).toEqual([]);
    await h.run(c.attempt('sara', 'acme', 'net-lab', { flag: 'FLAG{pivot}' }));
    expect(h.s().progress({ kind: 'completed', ref: 'track' }, sara)).toBe(true);
    expect(
      derived(h as never, 'catalog.path.completed').map(({ event: e }) => e.context.rule),
    ).toEqual(['catalog.path-completed-by-lab']);
    // The optional course, done afterwards, does not complete the path again
    await h.run(c.completeLesson('sara', 'acme', 'extra', 'extra-l1'));
    await h.run(c.completeLesson('sara', 'acme', 'net', 'net-l1'));
    expect(derived(h as never, 'catalog.path.completed')).toHaveLength(1);
  });

  it('refuses steps that do not exist and malformed sections', async () => {
    const h = await trackSetup();
    const update = (payload: unknown) =>
      h.run({ ...c.updatePath('tom', 'acme', 'track', { title: 'x', courses: [] }), payload });
    const step = (kind: string, ref: string) => [{ id: 's', title: '', steps: [{ kind, ref }] }];
    await expect(update({ title: 'x', sections: step('lab', 'web-l1') })).rejects.toThrow(
      'Not allowed',
    );
    await expect(update({ title: 'x', sections: step('course', 'ghost') })).rejects.toThrow(
      'Not allowed',
    );
    await expect(update({ title: 'x', sections: step('video', 'web') })).rejects.toThrow(
      'must be a course, a lab or a session',
    );
    await expect(update({ title: 'x', sections: 'all' })).rejects.toThrow(
      'sections must be a list',
    );
    await expect(
      update({ title: 'x', sections: [...step('course', 'web'), ...step('course', 'net')] }),
    ).rejects.toThrow('section 2 needs its own id');
    await expect(update({ title: 'x', sections: [{ id: 's', steps: [] }] })).rejects.toThrow(
      'section 1 title is required',
    );
    await expect(
      update({ title: 'x', sections: [{ id: 's', title: '', steps: [{ kind: 'course' }] }] }),
    ).rejects.toThrow('needs a ref');
    await expect(
      update({
        title: 'x',
        sections: [{ id: 's', title: '', steps: [{ kind: 'course', ref: 'web', optional: 1 }] }],
      }),
    ).rejects.toThrow('optional must be true or false');
    await expect(update({ title: 'x', courses: [], order: 'random' })).rejects.toThrow(
      'order must be free or sequential',
    );
    const many = Array.from({ length: 21 }, (_, i) => ({ id: `s${i}`, title: '', steps: [] }));
    await expect(update({ title: 'x', sections: many })).rejects.toThrow('at most 20 sections');
    const long = [
      {
        id: 's',
        title: '',
        steps: Array.from({ length: 101 }, () => ({ kind: 'course', ref: 'web' })),
      },
    ];
    await expect(update({ title: 'x', sections: long })).rejects.toThrow('at most 100 steps');
    await expect(update({ title: 'x', sections: [{ id: 's', title: '' }] })).rejects.toThrow(
      'steps must be a list',
    );
    // An empty path is never done
    await update({ title: 'x', sections: [] });
    expect(pathDone(pathOf(h.s(), 'acme', 'track')!, progressOf(h.s(), 'acme', 'sara'))).toBe(
      false,
    );
  });
});

describe('catalog: PDFs in lessons', () => {
  const pdf = (bytes: number) => {
    const data = btoa('%PDF-1.7\n' + 'a'.repeat(bytes - 9));
    return { data, size: bytes };
  };

  it('keeps a PDF for a lesson, shown by the blocks of that lesson only', async () => {
    const h = await setup();
    const file = pdf(2000);
    await expect(
      h.run(c.addAttachment('sara', 'acme', 'f1', { lesson: 'l1', name: 'notes.pdf', ...file })),
    ).rejects.toThrow('Not allowed');
    await h.run(
      c.addAttachment('tom', 'acme', 'f1', { lesson: 'l1', name: ' notes.pdf ', ...file }),
    );
    expect(attachmentOf(h.s(), 'acme', 'f1')).toMatchObject({
      lesson: 'l1',
      name: 'notes.pdf',
      size: 2000,
      by: 'tom',
    });
    expect(attachmentOf(h.s(), 'other', 'f1')).toBeUndefined();
    await expect(
      h.run(c.addAttachment('tom', 'acme', 'f1', { lesson: 'l1', name: 'again.pdf', ...file })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.addAttachment('tom', 'acme', 'f2', { lesson: 'ghost', name: 'x.pdf', ...file })),
    ).rejects.toThrow('Not allowed');

    const block = { id: 'b9', type: 'pdf' as const, attachment: 'f1', title: 'Notes' };
    await h.run(c.updateLesson('tom', 'acme', 'l1', { title: 'HTTP', blocks: [block] }));
    expect(lessonOf(h.s(), 'acme', 'l1')!.blocks).toEqual([block]);
    // A lesson can't show another lesson's document
    await expect(
      h.run(c.updateLesson('tom', 'acme', 'l2', { title: 'Recon', blocks: [block] })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'HTTP',
          blocks: [{ ...block, attachment: 3 } as never],
        }),
      ),
    ).rejects.toThrow('needs a document');
  });

  it('takes PDFs up to 5 MB only', async () => {
    const h = await setup();
    const add = (payload: unknown) =>
      h.run({
        ...c.addAttachment('tom', 'acme', 'f', { lesson: 'l1', name: 'x.pdf', size: 0, data: '' }),
        payload,
      });
    await expect(add({ lesson: 'l1', name: 'x.pdf', ...pdf(MAX_PDF_BYTES + 1) })).rejects.toThrow(
      'at most 5 MB',
    );
    const html = btoa('<html><script>alert(1)</script>');
    await expect(add({ lesson: 'l1', name: 'x.pdf', size: 32, data: html })).rejects.toThrow(
      'only PDF documents',
    );
    await expect(add({ lesson: 'l1', name: 'x.pdf', size: 3, data: 'JVBERi0*' })).rejects.toThrow(
      'data must be base64',
    );
    await expect(add({ lesson: 'l1', name: 'x.pdf', size: 3 })).rejects.toThrow('data is required');
    await expect(add({ lesson: 'l1', name: 'x.pdf', ...pdf(10), size: 11 })).rejects.toThrow(
      'size must match',
    );
    await h.run(
      c.addAttachment('tom', 'acme', 'big', {
        lesson: 'l1',
        name: 'big.pdf',
        ...pdf(MAX_PDF_BYTES),
      }),
    );
    expect(attachmentOf(h.s(), 'acme', 'big')!.size).toBe(MAX_PDF_BYTES);
    expect(base64Bytes('JVBERi0xLjQK')).toBe(9);
    expect(base64Bytes('JVBERi0xLg==')).toBe(7);
    expect(base64Bytes('JVBERi0xLjE=')).toBe(8);
  });
});
