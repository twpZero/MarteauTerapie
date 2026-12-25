import { screen, waitFor, within } from '@testing-library/react';
import {
  catalogDrafts as c,
  catalogOf,
  MAX_PDF_BYTES,
  type TextTranslator,
} from '@/modules/catalog';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, openPage, startApp, type User } from './testing/journey';

const setLanguage = (user: User, name: string) =>
  user.selectOptions(screen.getByLabelText(name === 'English' ? 'Langue' : 'Language'), name);

/** Tom's published course in English, with a lesson of text and a quiz, open in the app. */
async function course(learners: string[] = [], translator?: TextTranslator) {
  const app = await startApp(translator ? { services: { translator } } : {});
  const { user, runtime } = app;
  await acmeWith(user, learners);
  const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
  const tom = tenancyOf(runtime.state).tenants[tenant]!.createdBy;
  await openPage(user, 'Courses');
  const form = await screen.findByRole('form', { name: 'New course' });
  await user.type(within(form).getByLabelText('Title'), 'Web basics');
  await user.click(within(form).getByRole('button', { name: 'Create' }));
  await screen.findByRole('heading', { name: 'Edit course' });
  const id = Object.keys(catalogOf(runtime.state).courses)[0]!;
  const blocks = (markdown: string) => ({
    title: 'HTTP',
    blocks: [
      { id: 'b1', type: 'text' as const, markdown },
      { id: 'b2', type: 'pdf' as const, attachment: 'pdf-en', title: 'Guide' },
      { id: 'b3', type: 'video' as const, url: 'https://example.org/en.mp4' },
    ],
  });
  await runtime.dispatch(c.createLesson(tom, tenant, id, 'l1', 'HTTP'));
  await runtime.dispatch(
    c.addAttachment(tom, tenant, 'pdf-en', {
      lesson: 'l1',
      name: 'guide.pdf',
      size: 6,
      data: 'JVBERi0x',
    }),
  );
  const write = (markdown: string) =>
    runtime.dispatch(c.updateLesson(tom, tenant, 'l1', blocks(markdown)));
  await write('HTTPS uses TLS.');
  await runtime.dispatch(
    c.createExercise(tom, tenant, 'l1', 'x1', {
      title: 'Ports',
      kind: 'quiz',
      spec: {
        passScore: 1,
        questions: [
          {
            id: 'q1',
            prompt: 'HTTPS port?',
            choices: [
              { id: 'a', text: 'Port 443' },
              { id: 'b', text: 'Port 80' },
            ],
            correct: ['a'],
          },
        ],
      },
    }),
  );
  await runtime.dispatch(c.publishCourse(tom, tenant, id));
  await openPage(user, 'Courses');
  await user.click(await screen.findByRole('link', { name: 'Web basics' }));
  return { ...app, id, tenant, tom, write };
}

beforeEach(() => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:guide');
});
afterEach(() => {
  vi.restoreAllMocks();
});

const field = (text: RegExp) => screen.findByRole('textbox', { name: text });

describe('translating a course', () => {
  it('goes from the original to a published version that says when it falls behind', async () => {
    const { user, write } = await course();
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await screen.findByRole('heading', { name: 'Translate into French' });
    expect(screen.getByText('0 of 8 passages done')).toBeInTheDocument();

    await user.type(await field(/^Translation \(Title\): Web basics/), 'Les bases du web');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('1 of 8 passages done');

    await user.click(screen.getByRole('heading', { name: 'HTTP' }));
    const lesson = await screen.findByRole('form', { name: 'HTTP' });
    await user.type(await field(/HTTPS uses TLS/), 'HTTPS utilise TLS.');
    await user.type(await field(/HTTPS port/), 'Port de HTTPS ?');
    await user.click(within(lesson).getByRole('button', { name: 'Copy the original: HTTP' }));
    await user.click(within(lesson).getByRole('button', { name: 'Save lesson' }));
    await screen.findByText('4 of 8 passages done');

    // Nobody but editors sees it before it is published
    await user.click(screen.getByRole('link', { name: 'Preview' }));
    await screen.findByRole('heading', { name: 'Les bases du web' });
    expect(screen.getByText(/Preview in French: not published yet/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByRole('button', { name: 'Publish in French' }));
    await screen.findByRole('button', { name: 'Unpublish in French' });

    await setLanguage(user, 'Français');
    await openFrenchCourse(user);
    await user.click(await screen.findByRole('link', { name: 'HTTP' }));
    expect(await screen.findByText('HTTPS utilise TLS.')).toBeInTheDocument();
    expect(screen.getByText('Port de HTTPS ?')).toBeInTheDocument();
    // Not translated yet: the original, marked as English for screen readers
    expect(
      screen.getByRole('heading', { name: 'Ports' }).querySelector('[lang=en]'),
    ).not.toBeNull();
    expect(screen.getByText(/Traduit de l’original en anglais/)).toBeInTheDocument();

    await write('HTTPS uses TLS 1.3.');
    await screen.findByText(/L’original a changé depuis cette traduction/);
    expect(screen.getByText('HTTPS utilise TLS.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Voir l’original' }));
    expect(await screen.findByText('HTTPS uses TLS 1.3.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Lire en français' }));
    expect(await screen.findByText('HTTPS utilise TLS.')).toBeInTheDocument();

    // Tom finds what is left from his home page
    await setLanguage(user, 'English');
    await user.click(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Home' }),
    );
    await user.click(
      await screen.findByRole('link', {
        name: 'Translate: Web basics in French: 5 passages to translate or review',
      }),
    );
    await user.click(await screen.findByLabelText('Only what is left'));
    expect(screen.queryByRole('heading', { name: 'Title and summary' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /^Mark as checked: HTTPS uses/ }));
    await screen.findByText('4 of 8 passages done');
  });

  it('takes other media for the other language, and refuses what is not a PDF', async () => {
    const { user, runtime } = await course();
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByRole('heading', { name: 'HTTP' }));
    const lesson = await screen.findByRole('form', { name: 'HTTP' });
    const upload = within(lesson).getByLabelText('Choose a PDF: HTTP');
    await user.upload(upload, new File(['hello'], 'a.pdf', { type: 'application/pdf' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('isn');
    const huge = new File(['%PDF-1'], 'b.pdf', { type: 'application/pdf' });
    Object.defineProperty(huge, 'size', { value: MAX_PDF_BYTES + 1 });
    await user.upload(upload, huge);
    expect(await screen.findByRole('alert')).toHaveTextContent('larger than 5 MB');

    await user.upload(upload, new File(['%PDF-1'], 'guide-fr.pdf', { type: 'application/pdf' }));
    await screen.findByText(/guide-fr\.pdf/);
    await user.type(
      within(lesson).getByLabelText('Video URL (https)'),
      'https://example.org/fr.mp4',
    );
    await user.click(within(lesson).getByRole('button', { name: 'Save lesson' }));
    await within(lesson).findByText('Saved');
    const saved = () => catalogOf(runtime.state).translations.l1!.fr!;
    expect(saved()['blocks/b3/url']?.text).toBe('https://example.org/fr.mp4');
    const file = saved()['blocks/b2/attachment']!.text;
    expect(catalogOf(runtime.state).attachments[file]).toMatchObject({ name: 'guide-fr.pdf' });

    await user.click(within(lesson).getByRole('button', { name: 'Remove' }));
    await user.click(within(lesson).getByRole('button', { name: 'Save lesson' }));
    await waitFor(() => expect(saved()['blocks/b2/attachment']).toBeUndefined());
  });

  it('asks the language of older content once', async () => {
    const { user, runtime, tenant, tom } = await course();
    await runtime.dispatch(c.createCourse(tom, tenant, 'old', { title: 'Vieux cours' }));
    await runtime.dispatch(c.createPath(tom, tenant, 'p', { title: 'Parcours', courses: [] }));
    for (const title of ['Vieux cours', 'Parcours']) {
      await openPage(user, 'Courses');
      await user.click(await screen.findByRole('link', { name: title }));
      await user.click(await screen.findByRole('link', { name: 'Translate' }));
      await user.selectOptions(await screen.findByLabelText('Written in'), 'French');
      await user.click(screen.getByRole('button', { name: 'Start translating' }));
      await screen.findByRole('heading', { name: 'Translate into English' });
    }
    const cat = catalogOf(runtime.state);
    expect([cat.courses.old!.language, cat.paths.p!.language]).toEqual(['fr', 'fr']);
    // Readers of the other language are told before they open it
    await openPage(user, 'Courses');
    expect(await screen.findAllByText('In French')).toHaveLength(2);
    await user.click(screen.getByRole('link', { name: 'Vieux cours' }));
    await screen.findByText('Only available in French for now.');
  });

  it('never saves the translation over the original of a path', async () => {
    const { user, runtime, tenant, tom } = await course();
    await runtime.dispatch(
      c.createPath(tom, tenant, 'p', { title: 'Start', language: 'en', courses: [] }),
    );
    await openPage(user, 'Courses');
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.type(await field(/Start/), 'Départ');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Publish in French' }));
    await screen.findByRole('button', { name: 'Unpublish in French' });
    await setLanguage(user, 'Français');
    await user.click(screen.getByRole('link', { name: '← Start' }));
    await screen.findByRole('heading', { name: 'Départ' });
    const form = screen.getByRole('form', { name: 'Modifier' });
    expect(within(form).getByLabelText('Titre')).toHaveValue('Start');
    await user.click(within(form).getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(catalogOf(runtime.state).paths.p!.title).toBe('Start'));
  });

  it('is only for editors, unpublished versions included', async () => {
    const { user, id, runtime, tenant, tom } = await course(['Sara']);
    const web = { kind: 'course', id } as const;
    await runtime.dispatch(c.publishTranslation(tom, tenant, web, 'fr'));
    await runtime.dispatch(c.unpublishTranslation(tom, tenant, web, 'fr'));
    await user.click(screen.getByRole('link', { name: 'Edit course' }));
    await user.click(await screen.findByRole('button', { name: 'Share' }));
    await screen.findByText(/Everyone in the organisation · View/);
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    window.location.hash = `#/courses/${id}/translate`;
    await screen.findByText('404');
    window.location.hash = `#/courses/${id}?in=fr`;
    await screen.findByRole('heading', { name: 'Web basics' });
    expect(screen.queryByText(/Preview in French/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Translate' })).not.toBeInTheDocument();
  });
});

describe('suggestions from the browser', () => {
  /** Puts `fr:` before each text; `gate` holds the texts it matches until released. */
  function fake(gate?: RegExp) {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const close = vi.fn();
    const translator: TextTranslator = {
      availability: async () => 'download',
      open: async (_from, _to, { onProgress }) => {
        onProgress(0.4);
        return {
          translate: async (text) => {
            if (gate?.test(text)) await held;
            return `fr:${text}`;
          },
          close,
        };
      },
    };
    return { translator, close, release: () => release() };
  }

  it('fills what is missing, and shows it to learners once accepted', async () => {
    const { translator, close, release } = fake(/HTTPS uses TLS/);
    const { user, runtime, id } = await course([], translator);
    const texts = (item: string) => catalogOf(runtime.state).translations[item]?.fr ?? {};
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByRole('button', { name: 'Suggest the 8 missing passages' }));
    await screen.findByText(/^Translating: \d of 8$/);
    // Translated by hand meanwhile: the person's text stays
    await user.click(screen.getByRole('heading', { name: 'HTTP' }));
    await user.type(await field(/HTTPS uses TLS/), 'À la main');
    await user.click(screen.getByRole('button', { name: 'Save lesson' }));
    await waitFor(() => expect(texts('l1')['blocks/b1/markdown']?.text).toBe('À la main'));
    release();
    await screen.findByText(/^7 passages suggested/);
    expect(close).toHaveBeenCalled();
    expect(texts(id).title).toMatchObject({ text: 'fr:Web basics', suggested: true });
    expect(texts('l1')['blocks/b1/markdown']).toMatchObject({ text: 'À la main' });
    expect(texts('l1')['blocks/b3/url']).toBeUndefined();
    expect(screen.getByText('1 of 8 passages done')).toBeInTheDocument();

    const lesson = screen.getByRole('form', { name: 'HTTP' });
    await user.click(within(lesson).getByRole('button', { name: 'Mark as checked: HTTPS port?' }));
    await screen.findByText('2 of 8 passages done');
    await user.click(within(lesson).getByRole('button', { name: 'Accept the 5 suggestions' }));
    await screen.findByText('7 of 8 passages done');
    expect(texts('x1').title).not.toHaveProperty('suggested', true);
    expect(texts(id).title).toHaveProperty('suggested', true);
  });

  it('stops when asked, and keeps what is saved', async () => {
    const { translator, close, release } = fake(/HTTPS uses TLS/);
    const { user, runtime, id } = await course([], translator);
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByRole('button', { name: /^Suggest the 8/ }));
    await waitFor(() => expect(catalogOf(runtime.state).translations[id]?.fr).toBeDefined());
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    release();
    await screen.findByRole('button', { name: 'Suggest the 7 missing passages' });
    expect(close).toHaveBeenCalled();
    expect(catalogOf(runtime.state).translations.l1).toBeUndefined();
  });

  it('says what to do when the browser fails or has no translator', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { translator } = fake();
    const broken = { ...translator, open: () => Promise.reject(new Error('NetworkError')) };
    const { user } = await course([], broken);
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByRole('button', { name: /^Suggest the 8/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('try again for the rest');
    expect(screen.getByRole('button', { name: /^Suggest the 8/ })).toBeEnabled();
  });

  it('explains which browsers can', async () => {
    const { user } = await course();
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await screen.findByText(/need a recent Chrome or Edge/);
    expect(screen.queryByRole('button', { name: /^Suggest/ })).not.toBeInTheDocument();
  });
});

describe('translating in another tool', () => {
  it('exports a file, and imports it back after a summary', async () => {
    let exported: Blob | undefined;
    vi.mocked(URL.createObjectURL).mockImplementation((x) => {
      exported = x as Blob;
      return 'blob:file';
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { user, runtime, write } = await course();
    await user.click(await screen.findByRole('link', { name: 'Translate' }));
    await user.click(await screen.findByText('Translate in another tool'));
    await user.click(screen.getByRole('button', { name: 'Download the file' }));
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(exported!);
    });
    expect(text).toContain('<source>HTTPS uses TLS.</source>');
    const translated = text.replace(
      /<source>(.*)<\/source>/g,
      (all, source: string) => `${all}<target state="translated">fr ${source}</target>`,
    );
    const input = screen.getByLabelText('Import a translated file');
    const upload = (content: string) =>
      user.upload(input, new File([content], 'web.xlf', { type: 'application/xliff+xml' }));

    await upload(translated.replace(/original="[^"]*"/, 'original="other"'));
    expect(await screen.findByRole('alert')).toHaveTextContent('belongs to another course');

    // The original changes while the translator works
    await write('HTTPS uses TLS 1.3.');
    await upload(translated);
    const summary = await screen.findByRole('group', { name: 'web.xlf' });
    expect(within(summary).getByRole('status')).toHaveTextContent('8 passages to import');
    expect(summary).toHaveTextContent('1 translates an original that changed since');
    expect(catalogOf(runtime.state).translations.l1).toBeUndefined();
    await user.click(within(summary).getByRole('button', { name: 'Import' }));
    await screen.findByText('8 passages imported.');
    expect(screen.getByText('7 of 8 passages done')).toBeInTheDocument();
    expect(catalogOf(runtime.state).translations.x1!.fr!.title!.text).toBe('fr Ports');

    // Nothing new the second time
    await upload(translated);
    await screen.findByText('web.xlf: 0 passages to import');
    expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'web.xlf' })).not.toBeInTheDocument();
  });
});

/** The course from the French menu. */
async function openFrenchCourse(user: User) {
  await user.click(screen.getByRole('link', { name: 'Cours' }));
  await user.click(await screen.findByRole('link', { name: 'Les bases du web' }));
}
