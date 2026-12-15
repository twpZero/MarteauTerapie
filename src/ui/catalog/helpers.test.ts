import { parseChoices } from './LessonEditor';
import { completedRefs, requireCompleted } from './requirements';

describe('catalog UI helpers', () => {
  it('parses choices, starred ones being correct', () => {
    expect(parseChoices('*443\n 80 \n\n* 8443')).toEqual({
      choices: [
        { id: 'c1', text: '443' },
        { id: 'c2', text: '80' },
        { id: 'c3', text: '8443' },
      ],
      correct: ['c1', 'c3'],
    });
  });

  it('round-trips simple prerequisite lists', () => {
    expect(requireCompleted([])).toBeNull();
    expect(requireCompleted(['a'])).toEqual({ kind: 'completed', ref: 'a' });
    expect(completedRefs(requireCompleted(['a', 'b'])!)).toEqual(['a', 'b']);
    expect(completedRefs(requireCompleted(['a'])!)).toEqual(['a']);
    expect(completedRefs(undefined)).toEqual([]);
    expect(completedRefs({ any: [{ kind: 'completed', ref: 'a' }] })).toEqual([]);
  });
});
