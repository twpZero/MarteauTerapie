import { fingerprint, type Course, type TranslatedPassage } from '@/modules/catalog';
import { fromXliff, MAX_XLIFF_BYTES, toXliff, type Row } from './xliff';

const item = { id: 'web/1', title: 'A & <b>' } as Course;
const passage = (key: string, text: string, more: Partial<TranslatedPassage> = {}) =>
  ({
    key,
    kind: 'line',
    text,
    max: 120,
    now: fingerprint(text),
    status: 'missing',
    ...more,
  }) as TranslatedPassage;
const said = (text: string, from: string, suggested = false) => ({
  text,
  from: fingerprint(from),
  by: 'tom',
  at: '',
  ...(suggested ? { suggested } : {}),
});

const MARKDOWN = '# Ports\r\n\n  - `a < b && c`\n\t"quoted" ]]> \u0007é 🦊\n';
const rows: Row[] = [
  {
    item,
    passages: [
      passage('title', 'A & <b>'),
      passage('blocks/b1/markdown', MARKDOWN, { kind: 'markdown', max: 20000 }),
      passage('done', 'Yes', { status: 'done', translation: said('Oui', 'Yes') as never }),
      passage('old', 'New', { status: 'review', translation: said('Ancien', 'Old') as never }),
      passage('idea', 'Idea', {
        status: 'suggested',
        translation: said('Idée', 'Idea', true) as never,
      }),
      passage('blocks/b2/url', 'https://example.org', { kind: 'url', status: 'done' }),
    ],
  },
];
const options = { id: 'web/1', from: 'en', to: 'fr', rows } as const;
const out = toXliff({ ...options, title: 'A & <b>', markdownNote: 'Keep `code`' });
const read = (text: string) => fromXliff(new TextEncoder().encode(text), options);
const ok = (text: string) => {
  const result = read(text);
  if (typeof result === 'string') throw new Error(result);
  return result;
};
/** The exported file with a target for one passage. */
const answer = (key: string, target: string) =>
  out.replace(
    new RegExp(
      `(<trans-unit id="web%2F1/${key}"[^>]*>\\n<source>[^]*?</source>)(\\n<target[^\\n]*)?`,
    ),
    (_all, start: string) => start + target,
  );

describe('XLIFF', () => {
  it('is well formed, says where each text stands and leaves media out', () => {
    const doc = new DOMParser().parseFromString(out, 'application/xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    const units = [...doc.getElementsByTagName('trans-unit')];
    expect(
      units.map((u) => [
        u.getAttribute('id'),
        u.querySelector('target')?.getAttribute('state') ?? null,
      ]),
    ).toEqual([
      ['web%2F1/title', null],
      ['web%2F1/blocks/b1/markdown', null],
      ['web%2F1/done', 'final'],
      ['web%2F1/old', 'needs-translation'],
      ['web%2F1/idea', 'needs-review-translation'],
    ]);
    expect(units[1]!.querySelector('source')!.textContent).toBe(
      '# Ports\n\n  - `a < b && c`\n\t"quoted" ]]> é 🦊\n',
    );
  });

  it('brings nothing back when nothing was done', () => {
    expect(ok(out)).toMatchObject({ drafts: {}, count: 0, unknown: 0 });
  });

  it('reads texts back, against the original as it is now', () => {
    const result = ok(answer('blocks/b1/markdown', '<target># Les ports &amp; co</target>'));
    expect(result).toMatchObject({ count: 1, suggested: 0, outdated: 0, replaced: 0 });
    expect(result.drafts['web/1']).toEqual({
      'blocks/b1/markdown': { text: '# Les ports & co', from: fingerprint(MARKDOWN) },
    });
  });

  it('flags what still needs checking, replaces, or translates an older original', () => {
    const still = '<target state="needs-review-translation">Titre</target>';
    expect(ok(answer('title', still)).drafts['web/1']!.title).toMatchObject({ suggested: true });
    expect(ok(answer('done', '<target>Ouais</target>'))).toMatchObject({ count: 1, replaced: 1 });
    const older = answer('title', '<target>Titre</target>').replace(
      '<source>A &amp; &lt;b&gt;</source>',
      '<source>Older</source>',
    );
    expect(ok(older)).toMatchObject({
      outdated: 1,
      drafts: { 'web/1': { title: { from: fingerprint('Older') } } },
    });
  });

  it('takes the same text as news once someone checked it', () => {
    for (const key of ['old', 'idea']) {
      const same = key === 'old' ? 'Ancien' : 'Idée';
      const result = ok(answer(key, `<target state="final">${same}</target>`));
      expect(result).toMatchObject({ count: 1, replaced: 0, suggested: 0, outdated: 0 });
    }
  });

  it('leaves out empty, copied, unknown and too long texts', () => {
    expect(ok(answer('title', '<target/>')).count).toBe(0);
    expect(ok(answer('title', '<target state="new">A &amp; &lt;b&gt;</target>')).count).toBe(0);
    expect(ok(answer('title', `<target>${'x'.repeat(121)}</target>`))).toMatchObject({
      count: 0,
      tooLong: 1,
    });
    const gone = answer('title', '<target>Titre</target>').replace('web%2F1/title', '__proto__');
    expect(ok(gone)).toMatchObject({ count: 0, unknown: 1, drafts: {} });
    // Media are not taken from a file, even if someone adds them
    const media = answer('title', '<target>https://evil.example</target>').replace(
      'web%2F1/title',
      'web%2F1/blocks/b2/url',
    );
    expect(ok(media)).toMatchObject({ count: 0, unknown: 1 });
  });

  it('reads files from tools that use regions, prefixes and UTF-16', () => {
    const text = answer('title', '<target>Titre é</target>')
      .replace('target-language="fr"', 'target-language="fr-FR"')
      .replace('source-language="en"', 'source-language="en_US"')
      .replace('encoding="UTF-8"', 'encoding="UTF-16"');
    const bytes = new Uint8Array(
      new Uint16Array([...`\uFEFF${text}`].flatMap((c) => c.split('').map((x) => x.charCodeAt(0))))
        .buffer,
    );
    const result = fromXliff(bytes, options);
    expect(result).toMatchObject({ count: 1, drafts: { 'web/1': { title: { text: 'Titre é' } } } });
  });

  it('refuses hostile, broken and foreign files', () => {
    expect(fromXliff(new Uint8Array(MAX_XLIFF_BYTES + 1), options)).toBe('too-large');
    for (const text of [
      '',
      'hello',
      '<html/>',
      out.slice(0, -20),
      out.replace('version="1.2"', 'version="2.0"'),
      out.replace('<xliff', '<!DOCTYPE x [<!ENTITY a "aaaa">]><xliff'),
    ]) {
      expect(read(text)).toBe('not-xliff');
    }
    expect(read(out.replace('original="web/1"', 'original="other"'))).toBe('other-content');
    expect(read(out.replace('target-language="fr"', 'target-language="de"'))).toBe(
      'other-language',
    );
    expect(read(out.replace('source-language="en"', 'source-language="fr"'))).toBe(
      'other-language',
    );
  });
});
