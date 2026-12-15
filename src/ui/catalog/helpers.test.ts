import { parseChoices } from './LessonEditor';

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
});
