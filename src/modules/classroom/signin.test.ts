import { generateSymmetricKey, open, seal, type EventDraft, type PayloadVault } from '@/core';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  classroomDrafts as c,
  classroomModule,
  classroomOf,
  codeMatches,
  halfDayAt,
  halfDays,
  handSignatureErrors,
  newSignInSecret,
  presenceErrors,
  readCode,
  sessionOf,
  signInCode,
  signInSheet,
  type SessionInput,
} from '.';

async function vault(): Promise<PayloadVault & { refs: string[] }> {
  const key = await generateSymmetricKey('test');
  const refs: string[] = [];
  return {
    refs,
    seal: async (event, ref) => {
      refs.push(ref);
      return seal(event.payload, key);
    },
    open: async (_tenant, sealed) => open(sealed, key),
  };
}

const paris = (start: string, end: string) => ({ start, end, zone: 'Europe/Paris' });
const HOUR = 3_600_000;

describe('half-days', () => {
  it('splits a day at lunch, in the zone the session was planned in', () => {
    expect(halfDays(paris('2026-03-02T08:00:00.000Z', '2026-03-02T16:00:00.000Z'))).toEqual([
      {
        id: '2026-03-02-am',
        day: '2026-03-02',
        part: 'am',
        start: '2026-03-02T08:00:00.000Z',
        end: '2026-03-02T12:00:00.000Z',
      },
      {
        id: '2026-03-02-pm',
        day: '2026-03-02',
        part: 'pm',
        start: '2026-03-02T12:00:00.000Z',
        end: '2026-03-02T16:00:00.000Z',
      },
    ]);
    const tokyo = { ...paris('2026-03-02T00:00:00.000Z', '2026-03-02T03:00:00.000Z') };
    expect(halfDays({ ...tokyo, zone: 'Asia/Tokyo' }).map((h) => h.id)).toEqual(['2026-03-02-am']);
  });

  it('ignores a few minutes on the other side of lunch', () => {
    const until = halfDays(paris('2026-03-02T08:00:00.000Z', '2026-03-02T12:15:00.000Z'));
    expect(until).toMatchObject([{ id: '2026-03-02-am', end: '2026-03-02T12:15:00.000Z' }]);
    const from = halfDays(paris('2026-03-02T11:45:00.000Z', '2026-03-02T15:00:00.000Z'));
    expect(from).toMatchObject([{ id: '2026-03-02-pm', start: '2026-03-02T11:45:00.000Z' }]);
    // Short sessions still have one to sign
    expect(halfDays(paris('2026-03-02T08:00:00.000Z', '2026-03-02T08:20:00.000Z'))).toHaveLength(1);
  });

  it('finds the half-day to sign, an hour before to an hour after', () => {
    const day = paris('2026-03-02T08:00:00.000Z', '2026-03-02T16:00:00.000Z');
    const at = (iso: string) => halfDayAt(day, Date.parse(iso))?.id;
    expect(at('2026-03-02T06:59:00.000Z')).toBeUndefined();
    expect(at('2026-03-02T07:00:00.000Z')).toBe('2026-03-02-am');
    expect(at('2026-03-02T12:30:00.000Z')).toBe('2026-03-02-pm');
    expect(at('2026-03-02T17:00:00.000Z')).toBe('2026-03-02-pm');
    expect(at('2026-03-02T17:01:00.000Z')).toBeUndefined();
  });
});

describe('sign-in codes', () => {
  it('change every 30 seconds and show typing mistakes', async () => {
    const secret = newSignInSecret();
    const now = Date.parse('2026-01-01T09:00:00.000Z');
    const code = await signInCode(secret, 's1', now);
    expect(code).toMatch(/^\d{6}$/);
    expect(await signInCode(secret, 's1', now + 29_000)).toBe(code);
    const later = [1, 2, 3].map((n) => signInCode(secret, 's1', now + n * 30_000));
    expect(new Set([code, ...(await Promise.all(later))]).size).toBeGreaterThan(1);
    expect(readCode(` ${code.slice(0, 3)} ${code.slice(3)}`)).toBe(code);
    const wrong = `${code.slice(0, 5)}${(Number(code[5]) + 1) % 10}`;
    expect(readCode(wrong)).toBeUndefined();
    expect(readCode('123')).toBeUndefined();
  });
});

/** Tom teaches Sara and Sam from 0:00 to 4:00 UTC; the clock starts at midnight. */
async function setup() {
  const h = await acme([groupsModule, classroomModule]);
  const keys = await vault();
  h.runtime.useVault(keys);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  for (const u of ['sara', 'sam']) await run(groupDrafts.addMember('tom', 'acme', 'blue', u));
  const drill: SessionInput = {
    title: 'Drill',
    groups: ['blue'],
    start: '2026-01-01T00:00:00.000Z',
    end: '2026-01-01T04:00:00.000Z',
    zone: 'UTC',
    meeting: { kind: 'none' },
  };
  await run(c.schedule('tom', 'acme', 's1', drill));
  const s = () => h.runtime.state;
  const session = () => sessionOf(s(), 'acme', 's1')!;
  const room = () => classroomOf(s(), 'acme');
  const sheet = (now = Date.parse(drill.end)) => signInSheet(s(), session(), now);
  return { ...h, keys, run, s, session, room, sheet };
}
const AM = '2026-01-01-am';

describe('signing in', () => {
  it('a learner signs with the code, a trainer’s device confirms and fills the register', async () => {
    const h = await setup();
    const secret = newSignInSecret();
    await h.run(c.openSignIn('tom', 'acme', 's1', secret));
    expect(h.keys.refs.at(-1)).toBe('staff');
    const signed = await h.run(c.signIn('sara', 'acme', 's1', { half: AM, code: '000000' }));
    expect(h.keys.refs.at(-1)).toBe('member:sara');
    const waiting = h.room().waiting.s1![0]!;
    expect(waiting).toMatchObject({ id: signed.id, learner: 'sara', half: AM });
    expect(h.room().attendance.s1?.sara).toBeUndefined();

    const at = Date.parse(waiting.at);
    const matches = async (when: number, half = AM) =>
      codeMatches([newSignInSecret(), secret], h.session(), {
        ...waiting,
        half,
        code: await signInCode(secret, 's1', when),
      });
    expect(await matches(at)).toBe(true);
    expect(await matches(at - 110_000)).toBe(true);
    expect(await matches(at - 600_000)).toBe(false);
    // Another half-day than the one the clock says
    expect(await matches(at, '2026-01-01-pm')).toBe(false);

    await h.run(c.confirm('tom', 'acme', 's1', { learner: 'sara', signature: signed.id }));
    expect(h.room().waiting.s1).toEqual([]);
    expect(h.room().attendance.s1!.sara).toMatchObject({ status: 'present', by: 'tom' });
    expect(h.room().signatures.s1!.sara![AM]).toMatchObject({
      how: 'code',
      by: 'tom',
      at: waiting.at,
    });
    // Confirmed twice, from two trainers' devices: nothing changes
    await h.run(c.confirm('tom', 'acme', 's1', { learner: 'sara', signature: signed.id }));
    expect(h.room().signatures.s1!.sara![AM]!.how).toBe('code');
  });

  it('only learners expected sign for themselves, only its trainers confirm', async () => {
    const h = await setup();
    const code = '000000';
    await expect(h.run(c.signIn('olga', 'acme', 's1', { half: AM, code }))).rejects.toThrow(
      /cannot emit/,
    );
    const hand = { learner: 'sam', half: AM, typed: 'Sam' };
    await expect(h.run(c.signByHand('sara', 'acme', 's1', hand))).rejects.toThrow(/cannot emit/);
    await expect(h.run(c.openSignIn('sara', 'acme', 's1', newSignInSecret()))).rejects.toThrow(
      /cannot emit/,
    );
    await expect(h.run(c.signSheet('sara', 'acme', 's1'))).rejects.toThrow(/cannot emit/);
    const signed = await h.run(c.signIn('sara', 'acme', 's1', { half: AM, code }));
    // Someone else's signature can't be used
    await h.run(c.confirm('tom', 'acme', 's1', { learner: 'sam', signature: signed.id }));
    expect(h.room().signatures.s1).toBeUndefined();
    await h.run(
      c.confirm('tom', 'acme', 's1', { learner: 'sara', signature: signed.id, vouched: true }),
    );
    expect(h.room().signatures.s1!.sara![AM]!.how).toBe('vouched');
  });

  it('compares the sheet with the register', async () => {
    const h = await setup();
    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sara', status: 'present' }));
    expect(h.sheet().used).toBe(false);
    expect(h.sheet().rows.some((r) => r.problem)).toBe(false);

    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sam', status: 'absent' }));
    await h.run(
      c.signByHand('tom', 'acme', 's1', { learner: 'sam', half: AM, drawn: 'M10 10L20 20' }),
    );
    // The register is the trainer's: a signature doesn't overwrite it
    expect(h.room().attendance.s1!.sam!.status).toBe('absent');
    const problems = (now?: number) =>
      Object.fromEntries(h.sheet(now).rows.map((r) => [r.learner, r.problem]));
    expect(problems()).toEqual({ sam: 'signedAbsent', sara: 'unsigned' });
    // The morning isn't over: Sara can still sign
    expect(problems(Date.parse('2026-01-01T00:00:00.000Z') + HOUR).sara).toBeUndefined();

    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sam', status: 'late', minutesLate: 5 }));
    await h.run(c.signByHand('tom', 'acme', 's1', { learner: 'sara', half: AM, typed: 'Sara' }));
    await h.run(c.signSheet('tom', 'acme', 's1'));
    expect(problems()).toEqual({ sam: undefined, sara: undefined });
    expect(h.sheet().trainers.tom).toBeTruthy();
  });

  it('refuses malformed signatures', () => {
    const errors = (p: object) => handSignatureErrors({ learner: 'sam', half: AM, ...p });
    expect(errors({ drawn: 'M1 1L2 2M5 5L6 6L7 7' })).toEqual([]);
    expect(errors({ typed: 'Sam' })).toEqual([]);
    expect(errors({})).toEqual(['signature']);
    expect(errors({ drawn: 'M1 1"/><script>' })).toEqual(['drawing']);
    expect(errors({ drawn: `M1 1${'L2 2'.repeat(4000)}` })).toEqual(['drawing']);
    expect(handSignatureErrors(undefined)).toEqual(['learner', 'half-day', 'signature']);
    expect(presenceErrors({ half: 'monday', code: '12' })).toEqual(['half-day', 'code']);
  });
});
