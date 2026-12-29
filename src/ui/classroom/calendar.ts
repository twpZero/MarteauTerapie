/** One date for a calendar file (iCalendar, RFC 5545). */
export interface CalendarDate {
  /** Keeps its place when the file is opened again */
  id: string;
  title: string;
  start: string;
  end: string;
  place?: string;
  url?: string;
  about?: string;
}

const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d+/g, '');
const escape = (text: string) =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Lines hold 75 bytes at most; the rest goes on, after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      lines.push(current);
      current = ' ';
      size = 1;
    }
    current += char;
    size += bytes;
  }
  return [...lines, current].join('\r\n');
}

/** A calendar file any calendar opens: phone, Outlook, Google. */
export function toCalendar(dates: CalendarDate[], now: number): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MarteauTerapie//Sessions//EN',
    'METHOD:PUBLISH',
    ...dates.flatMap((d) => [
      'BEGIN:VEVENT',
      `UID:${escape(d.id)}@marteauterapie`,
      `DTSTAMP:${utc(new Date(now).toISOString())}`,
      `DTSTART:${utc(d.start)}`,
      `DTEND:${utc(d.end)}`,
      `SUMMARY:${escape(d.title)}`,
      ...(d.place ? [`LOCATION:${escape(d.place)}`] : []),
      ...(d.about ? [`DESCRIPTION:${escape(d.about)}`] : []),
      ...(d.url ? [`URL:${d.url}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
