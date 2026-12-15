import { flag, flagSpec, hashFlag, quiz, type QuizSpec } from './exercises';

const spec: QuizSpec = {
  passScore: 0.5,
  questions: [
    {
      id: 'q1',
      prompt: 'Port of HTTPS?',
      choices: [
        { id: 'a', text: '443' },
        { id: 'b', text: '80' },
      ],
      correct: ['a'],
    },
    {
      id: 'q2',
      prompt: 'Which are hashes?',
      choices: [
        { id: 'a', text: 'SHA-256' },
        { id: 'b', text: 'AES' },
        { id: 'c', text: 'MD5' },
      ],
      correct: ['a', 'c'],
    },
  ],
};

describe('quiz', () => {
  it('scores fully correct questions only', () => {
    expect(quiz.grade(spec, { answers: { q1: ['a'], q2: ['a', 'c'] } })).toEqual({
      score: 1,
      success: true,
    });
    expect(quiz.grade(spec, { answers: { q1: ['a'], q2: ['a'] } })).toEqual({
      score: 0.5,
      success: true,
    });
    expect(quiz.grade(spec, { answers: { q1: ['b'], q2: ['a', 'b', 'c'] } })).toEqual({
      score: 0,
      success: false,
    });
    expect(quiz.grade(spec, {})).toEqual({ score: 0, success: false });
    expect(quiz.grade(spec, null)).toEqual({ score: 0, success: false });
  });

  it('validates specs', () => {
    expect(quiz.validate(spec)).toEqual([]);
    expect(quiz.validate({})).toEqual(['a quiz needs questions']);
    expect(
      quiz.validate({
        passScore: 2,
        questions: [{ id: 'q', prompt: ' ', choices: [{ id: 'a', text: 'x' }], correct: ['z'] }],
      }),
    ).toEqual([
      'passScore must be between 0 and 1',
      'question 1 needs a prompt',
      'question 1 needs at least 2 choices',
      'question 1 needs valid correct choices',
    ]);
  });
});

describe('flag', () => {
  const s = flagSpec('Find the flag', 'FLAG{Hidden}', 'pepper-123');

  it('never stores the flag and accepts it case-insensitively by default', () => {
    expect(JSON.stringify(s)).not.toContain('Hidden');
    expect(flag.grade(s, { flag: ' flag{hidden} ' })).toEqual({ score: 1, success: true });
    expect(flag.grade(s, { flag: 'FLAG{nope}' })).toEqual({ score: 0, success: false });
    expect(flag.grade(s, {})).toEqual({ score: 0, success: false });
  });

  it('can be case sensitive', () => {
    const strict = flagSpec('p', 'FLAG{X}', 'pepper-123', true);
    expect(flag.grade(strict, { flag: 'flag{x}' }).success).toBe(false);
    expect(flag.grade(strict, { flag: 'FLAG{X}' }).success).toBe(true);
    expect(hashFlag('a', 'salt', true)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('validates specs', () => {
    expect(flag.validate(s)).toEqual([]);
    expect(flag.validate({ prompt: '', salt: 'x', hash: 'abc' })).toHaveLength(3);
  });
});
