import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { accessModule } from '../access';
import { assessmentDrafts, assessmentModule } from '../assessment';
import { catalogDrafts, catalogModule } from '../catalog';
import { checkinDrafts, checkinModule } from '../checkin';
import { classroomDrafts as c, classroomModule } from '../classroom';
import {
  competencyDrafts,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
} from '../competency';
import { gamificationModule } from '../gamification';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  INDICATORS,
  timekeepingDrafts,
  timekeepingModule,
  trainingFile,
  type Piece,
  type PieceId,
} from '.';

const pressure = ecsfItemId('soft', 'Work under pressure');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const START = Date.parse('2025-12-20T09:00:00.000Z');

it('says what a training holds and what is missing', async () => {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
    gamificationModule,
    timekeepingModule,
  ]);
  const key = await generateSymmetricKey('test');
  h.runtime.useVault({
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfFramework));
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfSkills));
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  for (const u of ['sara', 'sam']) await run(groupDrafts.addMember('tom', 'acme', 'blue', u));
  await run(catalogDrafts.createCourse('tom', 'acme', 'web', { title: 'Web basics' }));
  const slot = {
    start: new Date(START).toISOString(),
    end: new Date(START + 3 * HOUR).toISOString(),
    meeting: { kind: 'none' as const },
    groups: ['blue'],
  };
  await run(c.schedule('tom', 'acme', 'd0', { ...slot, title: 'Day', focus: [pressure] }));

  const pieces = (at: number, courses: string[] = []) =>
    Object.fromEntries(
      trainingFile(h.runtime.state, 'acme', { sessions: ['d0'], courses }, at).pieces.map((p) => [
        p.id,
        p,
      ]),
    ) as Record<PieceId, Piece>;

  // Before it is held, only what is prepared can be expected
  const soon = pieces(START - DAY);
  expect(soon.aims).toMatchObject({ done: 1, of: 1 });
  expect(soon.programme).toMatchObject({ done: 1, of: 1 });
  for (const id of ['register', 'sheets', 'opinions', 'certificates'] as const)
    expect(soon[id].of).toBe(0);

  // Nobody can be told where to go, nor whom to ask for an adapted training, before both are known
  expect(soon.joining).toMatchObject({ done: 0, of: 1, sessions: ['d0'] });
  await run(timekeepingDrafts.provider('olga', 'acme', { accessibility: 'Jane, 01 23 45 67 89' }));
  expect(pieces(START - DAY).joining.done).toBe(0);
  await run(
    c.update('tom', 'acme', 'd0', { ...slot, title: 'Day', focus: [pressure], location: 'Room 4' }),
  );
  expect(pieces(START - DAY).joining).toMatchObject({ done: 1, of: 1 });

  const over = START + 4 * HOUR;
  expect(pieces(over).register).toMatchObject({ done: 0, of: 1, sessions: ['d0'] });
  await run(c.mark('tom', 'acme', 'd0', { learner: 'sara', status: 'present' }));
  await run(c.mark('tom', 'acme', 'd0', { learner: 'sam', status: 'absent' }));
  const scores = { useful: 4 };
  await run(checkinDrafts.opinion('sara', 'acme', 'd0', { when: 'end', scores }));
  await run(
    assessmentDrafts.rate('tom', 'acme', 'd0', { learner: 'sara', ratings: { [pressure]: 3 } }),
  );
  const after = pieces(over, ['web']);
  expect(after.register).toMatchObject({ done: 1, of: 1 });
  expect(after.sheets).toMatchObject({ done: 0, sessions: ['d0'] });
  // Sam came to nothing: nobody waits for their level or opinion, only for a catch-up
  expect(after.placement).toMatchObject({ done: 0, people: ['sara'] });
  expect(after.results).toMatchObject({ done: 1, of: 1 });
  expect(after.opinions).toMatchObject({ done: 1, of: 1 });
  expect(after.followUp).toMatchObject({ done: 0, of: 1, people: ['sam'], sessions: ['d0'] });
  expect(after.online).toMatchObject({ done: 0, of: 2 });
  expect(after.certificates).toMatchObject({ done: 0, of: 1, people: ['sara'] });
  expect(after.laterOpinions.of).toBe(0);
  expect(pieces(over + 91 * DAY).laterOpinions).toMatchObject({ done: 0, of: 1 });
});

it('names only indicators that apply to training actions', () => {
  // 14, 15, 20, 29 and 33 are for apprenticeships only
  const numbers = Object.values(INDICATORS).flat();
  expect(new Set(numbers)).toEqual(new Set([5, 6, 8, 9, 10, 11, 12, 19, 30]));
});
