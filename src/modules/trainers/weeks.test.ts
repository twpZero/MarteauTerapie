import type { Trainer } from './types';
import { carriedOver, localDay, mondayOf, shiftDay, weekSpan, weekToLog } from './weeks';

const trainer = (since: string, weeks: string[]): Trainer => ({
  id: 'tom',
  coaches: [],
  since,
  withdrawn: false,
  showRank: false,
  feminine: false,
  badges: {},
  achievements: {},
  grades: [],
  log: Object.fromEntries(
    weeks.map((week) => [week, { week, teaching: 1, deliberate: 1, at: since }]),
  ),
  observations: [],
});

const local = (day: string, time = '12:00') => new Date(`${day}T${time}:00`).getTime();

describe('trainers: logbook weeks', () => {
  it('works in local days and Monday weeks', () => {
    expect(localDay(local('2026-01-07', '00:30'))).toBe('2026-01-07');
    expect(mondayOf('2026-01-04')).toBe('2025-12-29');
    expect(mondayOf('2026-01-05')).toBe('2026-01-05');
    expect(shiftDay('2026-01-05', -7)).toBe('2025-12-29');
    const [from, to] = weekSpan('2026-01-05');
    expect([from, to]).toEqual([local('2026-01-05', '00:00'), local('2026-01-12', '00:00')]);
  });

  it('asks for last week while it is missing, then for this week', () => {
    const tuesday = local('2026-01-13');
    expect(weekToLog(trainer('2026-01-01T00:00:00.000Z', []), tuesday)).toBe('2026-01-05');
    expect(weekToLog(trainer('2026-01-01T00:00:00.000Z', ['2026-01-05']), tuesday)).toBe(
      '2026-01-12',
    );
    // Not before joining the programme
    expect(
      weekToLog(trainer(new Date(local('2026-01-12', '09:00')).toISOString(), []), tuesday),
    ).toBe('2026-01-12');
  });

  it('carries the latest action point and skill over to a new week', () => {
    const t = trainer('2026-01-01T00:00:00.000Z', ['2025-12-29', '2026-01-05', '2026-01-12']);
    t.log['2025-12-29'] = { ...t.log['2025-12-29']!, actionPoint: 'Slow down', skill: 'S1' };
    t.log['2026-01-05'] = { ...t.log['2026-01-05']!, skill: 'H2' };
    expect(carriedOver(t, '2026-01-12')).toEqual({ week: '2026-01-05', skill: 'H2' });
    expect(carriedOver(t, '2026-01-05')).toEqual({
      week: '2025-12-29',
      actionPoint: 'Slow down',
      skill: 'S1',
    });
    expect(carriedOver(t, '2025-12-29')).toBeUndefined();
  });
});
