import { catalogs } from './messages';

describe('interface texts', () => {
  it('call the people who teach trainers, and nothing else', () => {
    // One role, one word: `teacher` only survives in keys and stored data.
    const texts = Object.values(catalogs).flatMap((m) => Object.values(m));
    expect(texts.length).toBeGreaterThan(1000);
    expect(texts.filter((text) => /\bteachers?\b|enseignante?s?\b/i.test(text))).toEqual([]);
  });
});
