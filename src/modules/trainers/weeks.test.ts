import type { Flight, Trainer } from './types';
import {
  carriedOver,
  coachingDue,
  flightsOf,
  localDay,
  mondayOf,
  shiftDay,
  weekSpan,
  weekToLog,
} from './weeks';

const trainer = (since: string, weeks: string[]): Trainer => ({
  id: 'tom',
  coaches: [],
  since,
  byRole: true,
  enrolled: false,
  withdrawn: false,
  showRank: false,
  feminine: false,
  badges: {},
  achievements: {},
  grades: [],
  log: Object.fromEntries(
    weeks.map((week) => [week, { week, teaching: 1, deliberate: 1, at: since }]),
  ),
  flights: [],
  observations: [],
});

const flight = (date: string, more: Partial<Flight> = {}): Flight => ({
  id: `f-${date}`,
  date,
  week: mondayOf(date),
  teaching: 0,
  deliberate: 0,
  at: `${date}T18:00:00.000Z`,
  ...more,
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
    expect(carriedOver(t, '2026-01-12')).toEqual({ date: '2026-01-05', skill: 'H2' });
    expect(carriedOver(t, '2026-01-05')).toEqual({
      date: '2025-12-29',
      actionPoint: 'Slow down',
      skill: 'S1',
    });
    expect(carriedOver(t, '2025-12-29')).toBeUndefined();
    // Flight records carry over the same way, the latest first
    t.flights.push(flight('2026-01-14', { actionPoint: 'Ask more questions' }));
    expect(carriedOver(t)).toEqual({ date: '2026-01-14', actionPoint: 'Ask more questions' });
    expect(carriedOver(t, '2026-01-14')).toEqual({ date: '2026-01-05', skill: 'H2' });
  });

  it('lists flight records with the weeks kept before them, latest first', () => {
    const t = trainer('2026-01-01T00:00:00.000Z', ['2026-01-05']);
    t.flights.push(flight('2026-01-14'), flight('2026-01-15'));
    t.flights.push(flight('2026-01-14', { id: 'later', at: '2026-01-14T20:00:00.000Z' }));
    expect(flightsOf(t).map((f) => f.id)).toEqual([
      'f-2026-01-15',
      'later',
      'f-2026-01-14',
      'week:2026-01-05',
    ]);
    expect(flightsOf(t).at(-1)).toMatchObject({ date: '2026-01-05', legacy: true });
    // A record in a week logs it: the inbox and the coaches stop asking
    const tuesday = local('2026-01-20');
    expect(weekToLog(t, tuesday)).toBe('2026-01-19');
    expect(coachingDue(t, local('2026-01-27'))).toEqual({});
  });

  it('tells coaches about two quiet weeks and an observation due', () => {
    const t = trainer('2026-01-01T00:00:00.000Z', ['2026-01-05']);
    // Tuesday 20 January: the weeks of 5 and 12 January are the last two
    expect(coachingDue(t, local('2026-01-20'))).toEqual({});
    // Tuesday 27 January: 12 and 19 January are both missing; 26 days since joining
    expect(coachingDue(t, local('2026-01-27'))).toEqual({ quiet: { lastWeek: '2026-01-05' } });
    // 3 February: a month since joining, never observed
    expect(coachingDue(t, local('2026-02-03'))).toEqual({
      quiet: { lastWeek: '2026-01-05' },
      observe: {},
    });
    t.observations.push({
      id: 'o1',
      skill: 'H1',
      level: 1,
      audience: 'dev',
      date: '2026-01-29',
      by: 'tina',
      at: '2026-01-29T12:00:00.000Z',
    });
    expect(coachingDue(t, local('2026-02-03')).observe).toBeUndefined();
    expect(coachingDue(t, local('2026-03-03')).observe).toEqual({ last: '2026-01-29' });
    // Not before two full weeks in the programme
    expect(coachingDue(trainer('2026-01-14T00:00:00.000Z', []), local('2026-01-27'))).toEqual({});
  });
});
