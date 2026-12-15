import { fileSlug, toCsv } from './csv';

describe('csv', () => {
  it('quotes what needs quoting and defuses formulas', () => {
    expect(
      toCsv(
        [
          ['Name', 'Note'],
          ['Sara', 'late, 10 min'],
          ['=HYPERLINK("x")', '-3'],
        ],
        'en',
      ),
    ).toBe('\uFEFFName,Note\r\nSara,"late, 10 min"\r\n"\'=HYPERLINK(""x"")",\'-3\r\n');
    expect(toCsv([['a', 1]], 'fr')).toBe('\uFEFFa;1\r\n');
  });

  it('makes file names', () => {
    expect(fileSlug('Réseau & scan', '2026-03-02')).toBe('reseau-scan-2026-03-02');
    expect(fileSlug('!!!')).toBe('export');
  });
});
