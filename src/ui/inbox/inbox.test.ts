import { generateSymmetricKey, open, seal, type EventDraft, type PayloadVault } from '@/core';
import { accessModule } from '@/modules/access';
import { assessmentDrafts as a, assessmentModule } from '@/modules/assessment';
import { catalogDrafts, catalogModule } from '@/modules/catalog';
import { checkinDrafts, checkinModule } from '@/modules/checkin';
import { classroomDrafts as c, classroomModule, type SessionInput } from '@/modules/classroom';
import {
  competencyDrafts,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
} from '@/modules/competency';
import { credentialsModule } from '@/modules/credentials';
import { feedbackDrafts as f, feedbackModule } from '@/modules/feedback';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { keyringModule } from '@/modules/keyring';
import { acme } from '@/modules/testing/org';
import { gamificationModule } from '@/modules/gamification';
import { timekeepingModule } from '@/modules/timekeeping';
import { cyberTrainers, trainersDrafts as t, trainersModule } from '@/modules/trainers';
import { inboxOf, type InboxItem } from './inbox';

async function allKeys(): Promise<PayloadVault> {
  const key = await generateSymmetricKey('k');
  return {
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  };
}

const pressure = ecsfItemId('soft', 'Work under pressure');
const hour = 3_600_000;

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
    feedbackModule,
    trainersModule,
    credentialsModule,
    keyringModule,
    gamificationModule,
    timekeepingModule,
  ]);
  h.runtime.useVault(await allKeys());
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfFramework));
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfSkills));
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
  const kinds = (user: string, now: number) =>
    inboxOf(h.runtime.state, 'acme', user, now).map((i: InboxItem) => i.kind);
  return { ...h, run, kinds };
}

const at = (iso: string, hours: number): SessionInput => ({
  title: `Drill at ${iso}`,
  groups: ['blue'],
  start: iso,
  end: new Date(Date.parse(iso) + hours * hour).toISOString(),
  meeting: { kind: 'none' },
});

describe('inbox', () => {
  it('asks for the register, the ratings of the focus, and today’s sessions', async () => {
    const h = await setup();
    // The harness clock is at 2026-01-01; sessions start then.
    await h.run(
      c.schedule('tom', 'acme', 'past', {
        ...at('2026-01-01T00:00:00.000Z', 1),
        focus: [pressure],
      }),
    );
    const now = Date.parse('2026-01-01T03:00:00.000Z');
    await h.run(c.schedule('tom', 'acme', 'later', at('2026-01-01T15:00:00.000Z', 1)));
    await h.run(c.schedule('tom', 'acme', 'old', at('2026-01-01T00:00:00.000Z', 1)));

    const items = inboxOf(h.runtime.state, 'acme', 'tom', now);
    const register = items.find((i) => i.kind === 'register' && i.session.id === 'past');
    expect(register).toMatchObject({ marked: 0, expected: 2 });
    expect(items.some((i) => i.kind === 'ratings' && i.session.id === 'past')).toBe(true);
    expect(items.some((i) => i.kind === 'ratings' && i.session.id === 'old')).toBe(false);
    // "Later" starts today, unless the day has changed where the test runs.
    const sameDay =
      new Date(now).getDate() === new Date(Date.parse('2026-01-01T15:00:00.000Z')).getDate();
    expect(items.some((i) => i.kind === 'startsToday' && i.session.id === 'later')).toBe(sameDay);

    // Done: the register is complete and someone is rated.
    for (const id of ['past', 'old']) {
      await h.run(c.mark('tom', 'acme', id, { learner: 'sara', status: 'present' }));
      await h.run(c.mark('tom', 'acme', id, { learner: 'sam', status: 'absent' }));
    }
    await h.run(a.rate('tom', 'acme', 'past', { learner: 'sara', ratings: { [pressure]: 2 } }));
    expect(h.kinds('tom', now).filter((k) => k === 'register' || k === 'ratings')).toEqual([]);

    // Learners and other teachers see none of it; old sessions drop out after two weeks.
    expect(h.kinds('sara', now)).toEqual([]);
    expect(h.kinds('tina', now)).toEqual([]);
    // Once the last session is over, a learner is asked for one opinion on the training
    expect(h.kinds('sara', now + 14 * hour)).toEqual(['opinion']);
    await h.run(
      checkinDrafts.opinion('sara', 'acme', 'later', { when: 'end', scores: { useful: 4 } }),
    );
    expect(h.kinds('sara', now + 14 * hour)).toEqual([]);
    await h.run(c.schedule('tom', 'acme', 'stale', at('2026-01-01T00:00:00.000Z', 1)));
    expect(
      inboxOf(h.runtime.state, 'acme', 'tom', now + 15 * 24 * hour).some(
        (i) => i.kind === 'register',
      ),
    ).toBe(false);
  });

  it('sends the owner of a published version to what is left to translate', async () => {
    const h = await setup();
    const now = Date.parse('2026-01-01T03:00:00.000Z');
    const web = { kind: 'course', id: 'web' } as const;
    await h.run(
      catalogDrafts.createCourse('tom', 'acme', 'web', { title: 'Web basics', language: 'en' }),
    );
    await h.run(catalogDrafts.publishTranslation('tom', 'acme', web, 'fr'));
    // A draft course has no readers yet
    expect(h.kinds('tom', now)).not.toContain('translation');
    await h.run(catalogDrafts.publishCourse('tom', 'acme', 'web'));
    expect(inboxOf(h.runtime.state, 'acme', 'tom', now)).toContainEqual({
      kind: 'translation',
      to: '/courses/web/translate',
      title: 'Web basics',
      locale: 'fr',
      left: 1,
    });
    expect(h.kinds('adam', now)).not.toContain('translation');
  });

  it('suggests a one-to-one with learners who stopped working on a course', async () => {
    const h = await setup();
    const end = Date.parse('2026-01-01T01:00:00.000Z');
    await h.run(catalogDrafts.createCourse('tom', 'acme', 'web', { title: 'Web basics' }));
    await h.run(catalogDrafts.createLesson('tom', 'acme', 'web', 'l1', 'HTTP'));
    const day = { ...at('2026-01-01T00:00:00.000Z', 1), course: 'web' };
    await h.run(c.schedule('tom', 'acme', 'd0', day));
    const quiet = (user: string) =>
      inboxOf(h.runtime.state, 'acme', user, end + 15 * 24 * hour).flatMap((i) =>
        i.kind === 'quiet' ? [[i.learner, i.session.id]] : [],
      );
    expect(quiet('tom')).toEqual([
      ['sam', 'd0'],
      ['sara', 'd0'],
    ]);
    expect(quiet('tina')).toEqual([]);
  });

  it('lists feedback to give until it is given', async () => {
    const h = await setup();
    await h.run(
      f.open('sara', 'acme', 'r1', {
        kind: 'work',
        title: 'My incident report',
        reviewers: ['sam'],
        criteria: ['Clarity'],
      }),
    );
    expect(h.kinds('sam', Date.now())).toEqual(['feedback']);
    expect(h.kinds('sara', Date.now())).toEqual([]);
    await h.run(f.review('sam', 'acme', 'r1', { user: 'sara', relation: 'peer', ratings: [4] }));
    expect(h.kinds('sam', Date.now())).toEqual([]);
  });

  it('tells coaches which micro-badges to confirm and managers which grade to award', async () => {
    const h = await setup();
    await h.run(t.importFramework('olga', 'acme', cyberTrainers));
    await h.run(t.enrol('olga', 'acme', 'tom', ['adam']));
    // Grade 1: one star everywhere, two on H2, H3 and S1.
    const stars = Object.fromEntries(
      cyberTrainers.skills.map((s) => [s.id, ['H2', 'H3', 'S1'].includes(s.id) ? 2 : 1]),
    );
    await h.run(t.assess('olga', 'acme', 'tom', { stars }));

    const adam = inboxOf(h.runtime.state, 'acme', 'adam', Date.now());
    const badges = adam.find((i) => i.kind === 'badges');
    expect(badges && badges.kind === 'badges' && badges.badges.length).toBe(19);
    expect(h.kinds('olga', Date.now())).toContain('grade');
    expect(h.kinds('tom', Date.now())).not.toContain('grade');

    const first = cyberTrainers.badges.find((b) => b.target === 1)!;
    await h.run(t.awardBadge('adam', 'acme', 'tom', first.id));
    const after = inboxOf(h.runtime.state, 'acme', 'adam', Date.now()).find(
      (i) => i.kind === 'badges',
    );
    expect(after && after.kind === 'badges' && after.badges).not.toContain(first.id);
    await h.run(t.awardGrade('olga', 'acme', 'tom', 1));
    expect(h.kinds('olga', Date.now())).not.toContain('grade');
  });

  it('reminds a trainer of last week’s logbook, with the hours they taught', async () => {
    const h = await setup();
    await h.run(t.importFramework('olga', 'acme', cyberTrainers));
    // Enrolled on Thursday 1 January, where the harness clock stands
    await h.run(t.enrol('olga', 'acme', 'tom', ['adam']));
    await h.run(c.schedule('tom', 'acme', 'thu', at('2026-01-01T09:00:00.000Z', 2)));
    await h.run(c.schedule('tom', 'acme', 'fri', at('2026-01-02T09:00:00.000Z', 1.5)));
    // Next week: not counted
    await h.run(c.schedule('tom', 'acme', 'later', at('2026-01-07T09:00:00.000Z', 1)));
    const logbook = (now: number) =>
      inboxOf(h.runtime.state, 'acme', 'tom', now).find((i) => i.kind === 'logbook');

    // The week they joined isn't over yet
    expect(logbook(new Date('2026-01-03T12:00:00').getTime())).toBeUndefined();
    const tuesday = new Date('2026-01-06T12:00:00').getTime();
    expect(logbook(tuesday)).toEqual({
      kind: 'logbook',
      week: '2025-12-29',
      sessions: 2,
      hours: 3.5,
    });
    // Only for the trainer themself
    expect(h.kinds('adam', tuesday)).not.toContain('logbook');

    await h.run(t.log('tom', 'acme', { week: '2025-12-29', teaching: 3.5, deliberate: 1 }));
    expect(logbook(tuesday)).toBeUndefined();
  });

  it('tells coaches about a quiet logbook and an observation due', async () => {
    const h = await setup();
    await h.run(t.importFramework('olga', 'acme', cyberTrainers));
    // Enrolled on 1 January, coached by Adam; Sam has no coach
    await h.run(t.enrol('olga', 'acme', 'tom', ['adam']));
    await h.run(t.enrol('olga', 'acme', 'sam', []));
    await h.run(c.schedule('tom', 'acme', 'next', at('2026-02-05T09:00:00.000Z', 2)));
    const now = new Date('2026-02-03T12:00:00').getTime();
    const coach = (user: string, locked = new Set<string>()) =>
      inboxOf(h.runtime.state, 'acme', user, now, locked).filter(
        (i) => (i.kind === 'quietLog' || i.kind === 'observe') && i.trainer === 'tom',
      );

    expect(coach('adam')).toEqual([
      { kind: 'quietLog', trainer: 'tom' },
      {
        kind: 'observe',
        trainer: 'tom',
        session: expect.objectContaining({ id: 'next' }) as unknown,
      },
    ]);
    // Managers get one line for all the trainers nobody coaches: Tina has the role too
    const manager = inboxOf(h.runtime.state, 'acme', 'olga', now);
    expect(manager.filter((i) => ['quietLog', 'observe', 'uncoached'].includes(i.kind))).toEqual([
      { kind: 'uncoached', trainers: ['tina', 'sam'] },
    ]);
    expect(h.kinds('adam', now)).toContain('uncoached');
    expect(h.kinds('tina', now)).not.toContain('uncoached');
    // Nothing for a trainer whose records this device can't open
    expect(coach('adam', new Set(['tom']))).toEqual([]);

    await h.run(t.log('tom', 'acme', { week: '2026-01-26', teaching: 2, deliberate: 1 }));
    await h.run(
      t.observe('adam', 'acme', 'tom', {
        skill: 'H1',
        level: 1,
        audience: 'dev',
        date: '2026-02-02',
      }),
    );
    expect(coach('adam')).toEqual([]);
    const later = inboxOf(h.runtime.state, 'acme', 'adam', now + 21 * 24 * hour);
    expect(later.find((i) => i.kind === 'quietLog')).toEqual({
      kind: 'quietLog',
      trainer: 'tom',
      lastWeek: '2026-01-26',
    });
  });
});
