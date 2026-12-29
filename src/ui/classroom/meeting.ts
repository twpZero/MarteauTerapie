import type { LiveSession } from '@/modules/classroom';

/** What everyone is told about: a catch-up or a one-to-one concerns those it is for only. */
export function commonSessions(sessions: LiveSession[]): LiveSession[] {
  const common = sessions.filter((s) => s.purpose !== 'catchUp' && s.purpose !== 'oneToOne');
  return common.length ? common : sessions;
}

const PUBLIC_JITSI = 'https://meet.jit.si';

/** The room's address on the organisation's Jitsi server, or on the public one. */
export const jitsiUrl = (room: string, server?: string) => `${server ?? PUBLIC_JITSI}/${room}`;

/** Where to click to join, from outside the app; its own rooms open on the session's page. */
export function joinUrl(session: LiveSession, server?: string): string | undefined {
  const { meeting } = session;
  if (meeting.kind === 'link') return meeting.url;
  if (meeting.kind === 'jitsi') return jitsiUrl(meeting.room, server);
  if (meeting.kind === 'room')
    return `${window.location.origin}${window.location.pathname}#/sessions/${session.id}`;
  return undefined;
}
