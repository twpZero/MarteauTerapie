import { toCalendar } from './calendar';

const date = {
  id: 's1',
  title: 'Drill, day 1; morning',
  start: '2026-01-07T08:00:00.000Z',
  end: '2026-01-07T11:30:00.000Z',
};

it('writes dates any calendar reads', () => {
  const file = toCalendar([{ ...date, place: 'Room 4\nLyon', url: 'https://x.test/a' }], 0);
  expect(file.split('\r\n')).toEqual([
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MarteauTerapie//Sessions//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:s1@marteauterapie',
    'DTSTAMP:19700101T000000Z',
    'DTSTART:20260107T080000Z',
    'DTEND:20260107T113000Z',
    'SUMMARY:Drill\\, day 1\\; morning',
    'LOCATION:Room 4\\nLyon',
    'URL:https://x.test/a',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]);
});

it('folds long lines by bytes, without cutting a character', () => {
  const about = 'é'.repeat(100);
  const file = toCalendar([{ ...date, about }], 0);
  const size = (line: string) => new TextEncoder().encode(line).length;
  expect(file.split('\r\n').every((l) => size(l) <= 75)).toBe(true);
  expect(file.replace(/\r\n /g, '')).toContain(`DESCRIPTION:${about}`);
});
