import { noTranslator, suggestText, translateMarkdown } from './suggest';

const upper = async (text: string) =>
  text.replace(/`[^`]+`|\]\([^)]*\)|[^`\]]+/g, (x) => (/^[`\]]/.test(x) ? x : x.toUpperCase()));

describe('suggested translations', () => {
  it('keeps the shape of Markdown and everything that is code', async () => {
    const text = [
      '# Open ports',
      '',
      '> - [ ] run `nmap -sV` first  ',
      '1. see [the guide](https://example.org/a)',
      '   - nested',
      '| port | use |',
      '|---|:-:|',
      '| 443 | web |',
      '---',
      '    indented code',
      '```bash',
      'echo hello',
      '~~~',
      '```',
      '~~~~',
      'more code',
      '~~~',
      '~~~~',
      'the end',
    ].join('\n');
    expect(await translateMarkdown(text, upper)).toBe(
      [
        '# OPEN PORTS',
        '',
        '> - [ ] RUN `nmap -sV` FIRST  ',
        '1. SEE [THE GUIDE](https://example.org/a)',
        '   - NESTED',
        '| PORT | USE |',
        '|---|:-:|',
        '| 443 | WEB |',
        '---',
        '    indented code',
        '```bash',
        'echo hello',
        '~~~',
        '```',
        '~~~~',
        'more code',
        '~~~',
        '~~~~',
        'THE END',
      ].join('\n'),
    );
  });

  it('keeps the original of a line whose code or links come out damaged', async () => {
    const damage = async (x: string) => x.replace('`ls`', '« ls »').replace('list', 'liste');
    expect(await translateMarkdown('list\nlist with `ls`', damage)).toBe('liste\nlist with `ls`');
    expect(await translateMarkdown('list with `ls`', damage)).toBeUndefined();
    expect(await translateMarkdown('words', async () => '')).toBeUndefined();
  });

  it('never asks for what has no words', async () => {
    const translate = vi.fn(upper);
    expect(await translateMarkdown('443\n`ls -l`\n***', translate)).toBe('443\n`ls -l`\n***');
    expect(translate).not.toHaveBeenCalled();
  });

  it('leaves media and texts that would not fit to a person', async () => {
    const session = { translate: async (x: string) => `${x} et plus`, close: () => {} };
    const passage = { key: 'title', kind: 'line' as const, text: 'Ports', max: 13 };
    expect(await suggestText(passage, session)).toBe('Ports et plus');
    expect(await suggestText({ ...passage, max: 12 }, session)).toBeUndefined();
    for (const kind of ['url', 'html', 'pdf'] as const) {
      expect(await suggestText({ ...passage, kind }, session)).toBeUndefined();
    }
  });

  it('says so on a device without a translator', async () => {
    expect(await noTranslator.availability('en', 'fr')).toBe('unavailable');
    const options = { signal: new AbortController().signal, onProgress: () => {} };
    await expect(noTranslator.open('en', 'fr', options)).rejects.toThrow('No translator');
  });
});
