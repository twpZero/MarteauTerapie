import { accessDrafts, accessModule } from '../access';
import { groupDrafts, groupsModule } from '../groups';
import { labExercise } from '../range/exercise';
import { acme } from '../testing/org';
import {
  applyTexts,
  catalogDrafts as c,
  catalogIn,
  catalogOf,
  countTranslation,
  createCatalogModule,
  defaultExerciseKinds,
  fingerprint,
  flagSpec,
  itemsToTranslate,
  languagesOf,
  passagesOf,
  progressOf,
  shownLanguage,
  translationOf,
  translationsToFinish,
  type Lesson,
  type QuizSpec,
} from '.';

const quizSpec: QuizSpec = {
  passScore: 1,
  questions: [
    {
      id: 'q1',
      prompt: 'Which port does HTTPS use?',
      choices: [
        { id: 'a', text: 'Port 443' },
        { id: 'b', text: 'Port 80' },
      ],
      correct: ['a'],
    },
  ],
};
const pdf = 'JVBERi0x';
const file = { name: 'guide.pdf', size: 6, data: pdf };

/** tom's course in English: a lesson with every block, a quiz, a flag, a game and a lab. */
async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    createCatalogModule({ ...defaultExerciseKinds, lab: labExercise }),
  ]);
  const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(c.createCourse('tom', 'acme', 'web', { title: 'Web basics', language: 'en' }));
  await run(c.createLesson('tom', 'acme', 'web', 'l1', 'HTTP'));
  await run(c.createLesson('tom', 'acme', 'web', 'l2', 'Recon'));
  await run(c.addAttachment('tom', 'acme', 'pdf-en', { lesson: 'l1', ...file }));
  await run(c.addAttachment('tom', 'acme', 'pdf-fr', { lesson: 'l1', ...file }));
  await run(c.addAttachment('tom', 'acme', 'pdf-l2', { lesson: 'l2', ...file }));
  await run(
    c.updateLesson('tom', 'acme', 'l1', {
      title: 'HTTP and TLS',
      blocks: [
        { id: 'b1', type: 'text', markdown: '# Requests' },
        { id: 'b2', type: 'video', url: 'https://example.org/en.mp4' },
        { id: 'b3', type: 'pdf', attachment: 'pdf-en', title: 'Guide' },
        { id: 'b4', type: 'game', title: 'Ports', html: '<p>Play</p>', height: 400 },
      ],
    }),
  );
  const exercise = (id: string, kind: string, spec: unknown) =>
    run(c.createExercise('tom', 'acme', 'l1', id, { title: `The ${kind}`, kind, spec }));
  await exercise('x-quiz', 'quiz', quizSpec);
  await exercise('x-flag', 'flag', flagSpec('Find the flag', 'FLAG{x}', 'salt-salt'));
  await exercise('x-game', 'game', { html: '<p>Go</p>', height: 400, passScore: 50 });
  await exercise('x-lab', 'lab', {
    range: 'practice',
    scenario: 'web',
    briefing: 'Scan the server',
    passScore: 1,
    timeLimit: 30,
    objectives: [
      { id: 'o.1/a', title: 'Open ports', points: 10, hint: 'Try nmap', check: { kind: 'range' } },
    ],
  });
  await run(c.publishCourse('tom', 'acme', 'web'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'web' },
      { to: { kind: 'group', id: 'blue' }, permission: 'view' },
    ),
  );
  const s = () => h.runtime.state;
  /** Saves French for these passages, made from the original as it is now. */
  const french = (
    id: string,
    texts: Record<string, string>,
    more: { by?: string; suggested?: boolean; from?: string } = {},
  ) => {
    const item = itemsToTranslate(s(), 'web').find((x) => x.id === id)!;
    const originals = Object.fromEntries(passagesOf(item).map((p) => [p.key, p.text]));
    const kind = id === 'web' ? 'course' : id.startsWith('l') ? 'lesson' : 'exercise';
    return run(
      c.saveTranslation(
        more.by ?? 'tom',
        'acme',
        { kind, id },
        {
          locale: 'fr',
          texts: Object.fromEntries(
            Object.entries(texts).map(([k, text]) => [
              k,
              {
                text,
                from: fingerprint(more.from ?? originals[k] ?? ''),
                ...(more.suggested ? { suggested: true } : {}),
              },
            ]),
          ),
        },
      ),
    );
  };
  const publish = () =>
    run(c.publishTranslation('tom', 'acme', { kind: 'course', id: 'web' }, 'fr'));
  const status = (id: string, key: string) =>
    translationOf(
      s(),
      itemsToTranslate(s(), 'web').find((x) => x.id === id)!,
      'fr',
    ).find((p) => p.key === key)?.status;
  return { ...h, run, s, french, publish, status };
}

describe('passages', () => {
  it('cover every kind of block and exercise, and go back where they came from', async () => {
    const h = await setup();
    const items = itemsToTranslate(h.s(), 'web');
    expect(items.map((x) => x.id)).toEqual([
      'web',
      'l1',
      'x-quiz',
      'x-flag',
      'x-game',
      'x-lab',
      'l2',
    ]);
    expect(items.flatMap((x) => passagesOf(x).map((p) => `${x.id} ${p.key}`))).toEqual([
      'web title',
      'l1 title',
      'l1 blocks/b1/markdown',
      'l1 blocks/b2/url',
      'l1 blocks/b3/title',
      'l1 blocks/b3/attachment',
      'l1 blocks/b4/title',
      'l1 blocks/b4/html',
      'x-quiz title',
      'x-quiz questions/q1/prompt',
      'x-quiz questions/q1/choices/a/text',
      'x-quiz questions/q1/choices/b/text',
      'x-flag title',
      'x-flag prompt',
      'x-game title',
      'x-game html',
      'x-lab title',
      'x-lab briefing',
      'x-lab objectives/o.1%2Fa/title',
      'x-lab objectives/o.1%2Fa/hint',
      'l2 title',
    ]);
    for (const item of items) {
      const texts = Object.fromEntries(passagesOf(item).map((p) => [p.key, `FR ${p.text}`]));
      const next = applyTexts(item, texts);
      const strip = (x: unknown) => JSON.parse(JSON.stringify(x).replaceAll('FR ', '')) as unknown;
      expect(JSON.stringify(next).split('FR ').length - 1).toBe(passagesOf(item).length);
      expect(strip(next)).toEqual(JSON.parse(JSON.stringify(item)));
    }
  });

  it('leave out what decides the grade', async () => {
    const h = await setup();
    const quiz = catalogOf(h.s()).exercises['x-quiz']!;
    const hacked = applyTexts(quiz, { 'questions/q1/correct': 'b', passScore: '0', kind: 'flag' });
    expect(hacked).toEqual(quiz);
  });
});

describe('reading a translation', () => {
  it('shows it once published, and the original for passages without one', async () => {
    const h = await setup();
    await h.french('web', { title: 'Les bases du web' });
    await h.french('l1', { 'blocks/b1/markdown': '# Requêtes', 'blocks/b3/attachment': 'pdf-fr' });
    expect(catalogIn(h.s(), 'fr').courses.web!.title).toBe('Web basics');
    expect(catalogIn(h.s(), 'fr', 'web').courses.web!.title).toBe('Les bases du web');

    await h.publish();
    const fr = catalogIn(h.s(), 'fr');
    expect(catalogIn(h.s(), 'fr')).toBe(fr);
    expect(fr.courses.web!.title).toBe('Les bases du web');
    expect(fr.lessons.l1).toMatchObject({
      title: 'HTTP and TLS',
      blocks: [
        { markdown: '# Requêtes' },
        { url: 'https://example.org/en.mp4' },
        { attachment: 'pdf-fr', title: 'Guide' },
        { html: '<p>Play</p>' },
      ],
    });
    expect(catalogIn(h.s(), 'en').courses.web!.title).toBe('Web basics');
    expect(languagesOf(catalogOf(h.s()).courses.web!)).toEqual(['en', 'fr']);

    await h.run(c.unpublishTranslation('tom', 'acme', { kind: 'course', id: 'web' }, 'fr'));
    expect(catalogIn(h.s(), 'fr').courses.web!.title).toBe('Web basics');
    expect(shownLanguage(catalogOf(h.s()).courses.web!, 'fr')).toBe('en');
  });

  it('gives the same grade and one progress, whatever the language', async () => {
    const h = await setup();
    await h.french('x-quiz', {
      'questions/q1/prompt': 'Quel port utilise HTTPS ?',
      'questions/q1/choices/a/text': 'Le port 443',
    });
    await h.publish();
    const spec = catalogIn(h.s(), 'fr').exercises['x-quiz']!.spec as QuizSpec;
    expect(spec.questions[0]).toMatchObject({
      prompt: 'Quel port utilise HTTPS ?',
      correct: ['a'],
    });
    await h.run(c.attempt('sara', 'acme', 'x-quiz', { answers: { q1: ['a'] } }));
    expect(progressOf(h.s(), 'acme', 'sara').exercises['x-quiz']?.passed).toBe(true);
  });

  it('keeps suggestions from readers until someone checks them', async () => {
    const h = await setup();
    await h.publish();
    await h.french('web', { title: 'Bases de toile' }, { suggested: true });
    expect(h.status('web', 'title')).toBe('suggested');
    expect(catalogIn(h.s(), 'fr').courses.web!.title).toBe('Web basics');
    await h.french('web', { title: 'Les bases du web' });
    expect(h.status('web', 'title')).toBe('done');
    expect(catalogIn(h.s(), 'fr').courses.web!.title).toBe('Les bases du web');
  });

  it('works on content that never said its language', async () => {
    const h = await setup();
    await h.run(c.createCourse('tom', 'acme', 'old', { title: 'Old' }));
    const old = () => catalogOf(h.s()).courses.old!;
    expect(languagesOf(old())).toEqual([]);
    expect(shownLanguage(old(), 'fr')).toBeUndefined();
    const publish = c.publishTranslation('tom', 'acme', { kind: 'course', id: 'old' }, 'fr');
    await expect(h.run(publish)).rejects.toThrow('Not allowed');
    await h.run(c.updateCourse('tom', 'acme', 'old', { title: 'Old', language: 'en' }));
    await h.run(publish);
    expect(languagesOf(old())).toEqual(['en', 'fr']);
    // A course can't be translated into its own language
    await h.run(c.updateCourse('tom', 'acme', 'old', { title: 'Vieux', language: 'fr' }));
    expect(languagesOf(old())).toEqual(['fr']);
  });

  it('covers learning paths and their sections', async () => {
    const h = await setup();
    await h.run(
      c.createPath('tom', 'acme', 'p', {
        title: 'Start',
        language: 'en',
        sections: [{ id: 's1', title: 'First', steps: [{ kind: 'course', ref: 'web' }] }],
      }),
    );
    const ref = { kind: 'path', id: 'p' } as const;
    await h.run(
      c.saveTranslation('tom', 'acme', ref, {
        locale: 'fr',
        texts: { 'sections/s1/title': { text: 'Au début', from: fingerprint('First') } },
      }),
    );
    await h.run(c.publishTranslation('tom', 'acme', ref, 'fr'));
    expect(catalogIn(h.s(), 'fr').paths.p).toMatchObject({
      title: 'Start',
      sections: [{ id: 's1', title: 'Au début', steps: [{ ref: 'web' }] }],
    });
    expect(countTranslation(h.s(), 'p', 'fr')).toEqual({ total: 2, done: 1 });
  });
});

describe('keeping a translation up to date', () => {
  it('asks to review what changed in the original, and nothing else', async () => {
    const h = await setup();
    await h.french('l1', { title: 'HTTP et TLS', 'blocks/b1/markdown': '# Requêtes' });
    const lesson = catalogOf(h.s()).lessons.l1 as Lesson;
    await h.run(
      c.updateLesson('tom', 'acme', 'l1', {
        title: lesson.title,
        blocks: lesson.blocks.map((b) =>
          b.type === 'text' ? { ...b, markdown: '# Requests and answers' } : b,
        ),
      }),
    );
    expect(h.status('l1', 'title')).toBe('done');
    expect(h.status('l1', 'blocks/b1/markdown')).toBe('review');
    // Media can stay as they are
    expect(h.status('l1', 'blocks/b2/url')).toBe('done');
    await h.french('l1', { 'blocks/b1/markdown': '# Requêtes' });
    expect(h.status('l1', 'blocks/b1/markdown')).toBe('done');
  });

  it('keeps the work of two people on the same lesson', async () => {
    const h = await setup();
    await h.french('l1', { title: 'HTTP et TLS' });
    await h.french('l1', { 'blocks/b1/markdown': '# Requêtes' }, { by: 'adam' });
    expect(catalogOf(h.s()).translations.l1!.fr).toMatchObject({
      title: { text: 'HTTP et TLS', by: 'tom' },
      'blocks/b1/markdown': { text: '# Requêtes', by: 'adam' },
    });
    await h.french('l1', { title: '' });
    expect(h.status('l1', 'title')).toBe('missing');
  });

  it('tells the owner which published versions are unfinished', async () => {
    const h = await setup();
    const left = (user: string) =>
      translationsToFinish(h.s(), 'acme', user).map((x) => [x.item.id, x.locale, x.left]);
    expect(left('tom')).toEqual([]);
    await h.publish();
    expect(countTranslation(h.s(), 'web', 'fr')).toEqual({ total: 17, done: 0 });
    await h.french('web', { title: 'Les bases du web' });
    expect(left('tom')).toEqual([['web', 'fr', 16]]);
    expect(left('adam')).toEqual([]);
  });
});

describe('who and what', () => {
  it('lets only editors of the course translate it', async () => {
    const h = await setup();
    await expect(h.french('l1', { title: 'Non' }, { by: 'sara' })).rejects.toThrow('Not allowed');
    await expect(h.french('x-quiz', { title: 'Non' }, { by: 'tina' })).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.run(c.publishTranslation('sara', 'acme', { kind: 'course', id: 'web' }, 'fr')),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.publishTranslation('tom', 'acme', { kind: 'course', id: 'web' }, 'en')),
    ).rejects.toThrow('Not allowed');
  });

  it('refuses unsafe media, other lessons’ documents and texts that do not fit', async () => {
    const h = await setup();
    await expect(h.french('l1', { 'blocks/b2/url': 'http://example.org/fr.mp4' })).rejects.toThrow(
      'https',
    );
    await expect(h.french('l1', { 'blocks/b3/attachment': 'pdf-l2' })).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.french('l1', { title: 'x'.repeat(121) })).rejects.toThrow('Not allowed');
    await expect(h.french('l1', { 'blocks/b1/markdown': 'x'.repeat(20001) })).rejects.toThrow(
      'too long',
    );
    await expect(h.french('l1', { 'blocks/b4/html': 'x'.repeat(180_001) })).rejects.toThrow(
      'at most',
    );
    const bad = (payload: unknown) =>
      h.run(c.saveTranslation('tom', 'acme', { kind: 'course', id: 'web' }, payload as never));
    const from = fingerprint('Web basics');
    await expect(bad({ locale: 'de', texts: { title: { text: 'a', from } } })).rejects.toThrow(
      'unknown language',
    );
    await expect(bad({ locale: 'fr', texts: [] })).rejects.toThrow('texts must be an object');
    await expect(bad({ locale: 'fr', texts: {} })).rejects.toThrow('1 to 500');
    await expect(bad({ locale: 'fr', texts: { title: null } })).rejects.toThrow('needs a text');
    await expect(bad({ locale: 'fr', texts: { title: { text: 'a', from: 'x' } } })).rejects.toThrow(
      'which original',
    );
    await expect(
      bad({ locale: 'fr', texts: { title: { text: 'a', from, suggested: 1 } } }),
    ).rejects.toThrow('true or false');
    await expect(
      h.run(c.createCourse('tom', 'acme', 'de', { title: 'Netz', language: 'de' as never })),
    ).rejects.toThrow('unknown language');
  });
});
