import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { accessModule } from '../access';
import { catalogDrafts, catalogModule } from '../catalog';
import {
  classroomDrafts as c,
  classroomModule,
  departureErrors,
  departureOf,
  expectedAt,
  missedBy,
  sessionOf,
  trainingOf,
  classroomOf,
  type SessionInput,
} from '../classroom';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import { quietLearners, sessionsAround, timekeepingModule } from '.';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const START = Date.parse('2026-01-05T09:00:00.000Z');

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    classroomModule,
    timekeepingModule,
  ]);
  const key = await generateSymmetricKey('test');
  const refs: string[] = [];
  h.runtime.useVault({
    seal: async (event, ref) => {
      refs.push(ref);
      return seal(event.payload, key);
    },
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  for (const u of ['sara', 'sam']) await run(groupDrafts.addMember('tom', 'acme', 'blue', u));
  const day = (n: number, more: Partial<SessionInput> = {}): SessionInput => ({
    title: `Day ${n}`,
    groups: ['blue'],
    start: new Date(START + n * DAY).toISOString(),
    end: new Date(START + n * DAY + 8 * HOUR).toISOString(),
    meeting: { kind: 'none' },
    ...more,
  });
  const plan = (id: string, input: SessionInput) => run(c.schedule('tom', 'acme', id, input));
  const s = () => h.runtime.state;
  const session = (id: string) => sessionOf(s(), 'acme', id)!;
  const training = (id: string) =>
    trainingOf(Object.values(classroomOf(s(), 'acme').sessions), session(id)).map((x) => x.id);
  return { ...h, refs, run, day, plan, s, session, training };
}

describe('follow-up', () => {
  it('counts a catch-up as part of the training it completes', async () => {
    const h = await setup();
    await h.plan('d0', h.day(0));
    await h.plan('d7', h.day(7));
    await h.run(c.mark('tom', 'acme', 'd0', { learner: 'sam', status: 'absent' }));
    await h.run(c.mark('tom', 'acme', 'd0', { learner: 'sara', status: 'present' }));
    expect(missedBy(h.s(), h.session('d0'))).toEqual([{ learner: 'sam' }]);
    const again = h.day(9, { groups: [], learners: ['sam'], purpose: 'catchUp', follows: 'd0' });
    await h.plan('again', again);
    expect(missedBy(h.s(), h.session('d0'))).toMatchObject([
      { learner: 'sam', catchUp: { id: 'again', purpose: 'catchUp' } },
    ]);
    // Something else for the same person isn't part of it
    await h.plan('other', h.day(9, { groups: [], learners: ['sam'] }));
    for (const id of ['d0', 'd7', 'again']) expect(h.training(id)).toEqual(['d0', 'd7', 'again']);
    expect(
      sessionsAround(h.s(), 'acme', h.session('d7'), START + 10 * DAY).map((x) => x.id),
    ).toEqual(['d0', 'd7', 'again']);
    await expect(h.plan('bad', { ...again, purpose: 'party' as never })).rejects.toThrow(/purpose/);
    await expect(h.plan('bad', { ...again, follows: 'no spaces' })).rejects.toThrow(/follows/);
  });

  it('no longer expects someone who left the training, until they come back', async () => {
    const h = await setup();
    await h.plan('d0', h.day(0));
    await h.plan('d7', h.day(7));
    await h.plan('d90', h.day(90));
    const leave = { learner: 'sam', on: '2026-01-08', reason: 'work' as const, note: ' New job ' };
    await h.run(c.leave('tom', 'acme', 'd0', leave));
    expect(h.refs.at(-1)).toBe('member:sam');
    expect(departureOf(h.s(), h.session('d7'), 'sam')).toMatchObject({
      on: '2026-01-08',
      note: 'New job',
      session: 'd0',
    });
    expect(expectedAt(h.s(), h.session('d0'))).toEqual(['sam', 'sara']);
    expect(expectedAt(h.s(), h.session('d7'))).toEqual(['sara']);
    // Another training, months later, with the same group
    expect(expectedAt(h.s(), h.session('d90'))).toEqual(['sam', 'sara']);
    // Someone the register has is there all the same
    await h.run(c.mark('tom', 'acme', 'd7', { learner: 'sam', status: 'present' }));
    expect(expectedAt(h.s(), h.session('d7'))).toEqual(['sam', 'sara']);
    await h.run(c.comeBack('tom', 'acme', 'd0', 'sam'));
    expect(departureOf(h.s(), h.session('d7'), 'sam')).toBeUndefined();
    await expect(h.run(c.leave('sara', 'acme', 'd0', leave))).rejects.toThrow(/cannot emit/);
    expect(departureErrors(undefined)).toEqual(['learner', 'date', 'reason']);
    expect(departureErrors({ ...leave, on: '2026-13-01', note: 3 })).toHaveLength(2);
  });

  it('tells trainers who stopped working on a course for 14 days', async () => {
    const h = await setup();
    await h.run(catalogDrafts.createCourse('tom', 'acme', 'web', { title: 'Web basics' }));
    await h.run(catalogDrafts.createLesson('tom', 'acme', 'web', 'l1', 'HTTP'));
    await h.run(catalogDrafts.publishCourse('tom', 'acme', 'web'));
    await h.plan('d0', h.day(0, { course: 'web' }));
    const over = START + 8 * HOUR;
    const quiet = (days: number, runs = true) =>
      quietLearners(h.s(), 'acme', over + days * DAY, () => runs).map((q) => q.learner);
    expect(quiet(13)).toEqual([]);
    expect(quiet(14)).toEqual(['sam', 'sara']);
    expect(quiet(14, false)).toEqual([]);
    expect(quiet(60)).toEqual([]);

    // A one-to-one is planned with one, the other left
    await h.plan(
      'talk',
      h.day(20, { groups: [], learners: ['sara'], purpose: 'oneToOne', follows: 'd0' }),
    );
    expect(quiet(14)).toEqual(['sam']);
    await h.run(
      c.leave('tom', 'acme', 'd0', { learner: 'sam', on: '2026-01-10', reason: 'other' }),
    );
    expect(quiet(14)).toEqual([]);
    // It took place: the count starts again
    await h.run(c.mark('tom', 'acme', 'talk', { learner: 'sara', status: 'present' }));
    expect(quiet(30)).toEqual([]);
    expect(quiet(35)).toEqual(['sara']);
  });
});
