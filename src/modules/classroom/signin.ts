import { fromBase64Url, toBase64Url, utf8, type StateView } from '@/core';
import { classroomOf } from './state';
import { expectedAt } from './training';
import type { HalfDay, LiveSession, PresenceSignature, SignedPresence } from './types';

/** Mornings end at 1 pm, so that a lunch break falls between two half-days. */
const NOON = 13 * 60;
const MIDNIGHT = 24 * 60;
/** A few minutes past 1 pm don't make another half-day to sign. */
const SHORT = 30 * 60_000;
/** People sign from an hour before a half-day to an hour after it. */
export const SIGN_MARGIN = 60 * 60_000;
export const CODE_SECONDS = 30;
/** Codes older or newer than this are refused: about two minutes, for slow typing and clocks. */
const CODE_DRIFT = 4;

const clocks = new Map<string, Intl.DateTimeFormat>();

/** Day and minute of the day of an instant, in a time zone (the device's by default). */
function localClock(at: number, zone = ''): { day: string; minute: number } {
  let f = clocks.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      ...(zone ? { timeZone: zone } : {}),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    clocks.set(zone, f);
  }
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return {
    day: `${p.year}-${p.month}-${p.day}`,
    minute: Number(p.hour) * 60 + Number(p.minute),
  };
}

/** The half-days a session covers, one signature each, in the time zone it was planned in. */
export function halfDays(session: Pick<LiveSession, 'start' | 'end' | 'zone'>): HalfDay[] {
  const end = Date.parse(session.end);
  const parts: { id: string; day: string; part: HalfDay['part']; from: number; to: number }[] = [];
  let at = Date.parse(session.start);
  while (at < end && parts.length < 60) {
    const { day, minute } = localClock(at, session.zone);
    const part = minute < NOON ? 'am' : 'pm';
    const to = Math.min(end, at + ((part === 'am' ? NOON : MIDNIGHT) - minute) * 60_000);
    parts.push({ id: `${day}-${part}`, day, part, from: at, to });
    at = to;
  }
  const kept: typeof parts = [];
  let early: number | undefined;
  parts.forEach((p, i) => {
    const last = kept.at(-1);
    if (p.to - p.from > SHORT || (!last && i === parts.length - 1)) {
      kept.push({ ...p, from: early ?? p.from });
      early = undefined;
    } else if (last) last.to = p.to;
    else early ??= p.from;
  });
  return kept.map(({ id, day, part, from, to }) => ({
    id,
    day,
    part,
    start: new Date(from).toISOString(),
    end: new Date(to).toISOString(),
  }));
}

/** The half-day someone signs at a given time: the closest one, an hour before to an hour after. */
export function halfDayAt(
  session: Pick<LiveSession, 'start' | 'end' | 'zone'>,
  at: number,
): HalfDay | undefined {
  const away = (h: HalfDay) => Math.max(Date.parse(h.start) - at, at - Date.parse(h.end), 0);
  return halfDays(session)
    .filter((h) => away(h) <= SIGN_MARGIN)
    .sort((a, b) => away(a) - away(b) || a.start.localeCompare(b.start))[0];
}

// ---- the code ----------------------------------------------------------------------

export const newSignInSecret = () => toBase64Url(crypto.getRandomValues(new Uint8Array(32)));

/** Last digit of a code, so that a typing mistake shows at once (Luhn). */
function checkDigit(digits: string): string {
  const sum = [...digits].reverse().reduce((acc, d, i) => {
    const n = Number(d) * (i % 2 === 0 ? 2 : 1);
    return acc + (n > 9 ? n - 9 : n);
  }, 0);
  return String((10 - (sum % 10)) % 10);
}

/** The six digits typed, without spaces, or nothing if one is wrong. */
export function readCode(typed: string): string | undefined {
  const code = typed.replace(/\D/g, '');
  return code.length === 6 && checkDigit(code.slice(0, 5)) === code[5] ? code : undefined;
}

const windowOf = (at: number) => Math.floor(at / 1000 / CODE_SECONDS);

async function codeIn(secret: string, session: string, window: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    fromBase64Url(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, utf8.encode(`sign-in:${session}:${window}`));
  const digits = String(new DataView(mac).getUint32(0) % 100_000).padStart(5, '0');
  return digits + checkDigit(digits);
}

/** The code trainers show at a given time. Only staff hold the secret it comes from. */
export const signInCode = (secret: string, session: string, at: number) =>
  codeIn(secret, session, windowOf(at));

/** Whether a learner had the code on screen when they signed. */
export async function codeMatches(
  secrets: string[],
  session: LiveSession,
  signed: SignedPresence,
): Promise<boolean> {
  const at = Date.parse(signed.at);
  if (halfDayAt(session, at)?.id !== signed.half) return false;
  const now = windowOf(at);
  for (const secret of secrets)
    for (let w = now - CODE_DRIFT; w <= now + CODE_DRIFT; w++)
      if ((await codeIn(secret, session.id, w)) === signed.code) return true;
  return false;
}

// ---- the sheet ---------------------------------------------------------------------

export interface SheetRow {
  learner: string;
  /** Half-day -> its signature */
  signed: Record<string, PresenceSignature>;
  /** Half-day -> a signature with a code that no trainer's device has confirmed */
  waiting: Record<string, SignedPresence>;
  /**
   * What disagrees with the register: present without signing a half-day that is over, or
   * signed though marked absent.
   */
  problem?: 'unsigned' | 'signedAbsent';
}

export interface SignInSheet {
  /** Whether anyone used the sign-in. If not, there is nothing to compare. */
  used: boolean;
  halves: HalfDay[];
  rows: SheetRow[];
  /** Trainer -> when they signed the sheet */
  trainers: Record<string, string | undefined>;
}

export function signInSheet(state: StateView, session: LiveSession, now: number): SignInSheet {
  const room = classroomOf(state, session.tenant);
  const halves = halfDays(session);
  const signatures = room.signatures[session.id] ?? {};
  const waiting = room.waiting[session.id] ?? [];
  const records = room.attendance[session.id] ?? {};
  const signers = room.sheets[session.id] ?? {};
  const used = !!room.signIn[session.id] || Object.keys(signatures).length > 0;
  const over = halves.filter((h) => Date.parse(h.end) <= now);
  const people = [...new Set([...expectedAt(state, session), ...Object.keys(signatures)])];
  return {
    used,
    halves,
    rows: people.map((learner) => {
      const signed = signatures[learner] ?? {};
      const status = records[learner]?.status;
      const there = status === 'present' || status === 'late';
      const problem =
        used && there && over.some((h) => !signed[h.id])
          ? 'unsigned'
          : status && !there && Object.keys(signed).length > 0
            ? 'signedAbsent'
            : undefined;
      return {
        learner,
        signed,
        waiting: Object.fromEntries(
          waiting.filter((w) => w.learner === learner && !signed[w.half]).map((w) => [w.half, w]),
        ),
        ...(problem ? { problem } : {}),
      };
    }),
    trainers: Object.fromEntries(
      [...new Set([...session.teachers, ...Object.keys(signers)])].map((u) => [u, signers[u]]),
    ),
  };
}
