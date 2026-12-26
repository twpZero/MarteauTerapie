import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { assessmentModule } from '../assessment';
import { classroomDrafts as c, classroomModule, sessionOf, type SessionInput } from '../classroom';
import {
  competencyDrafts,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
} from '../competency';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  checkinDrafts as d,
  checkinModule,
  opinionErrors,
  opinionsOf,
  placementErrors,
  questionsFor,
  selfViews,
} from '.';

const pressure = ecsfItemId('soft', 'Work under pressure');
const logs = ecsfItemId('know-how', 'Manage and analyse log files');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const START = Date.parse('2026-01-01T09:00:00.000Z');

/** Two days of training for the blue team, 9:00 to 17:00, eight days apart. */
async function setup() {
  const h = await acme([
    groupsModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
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
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfFramework));
  await run(competencyDrafts.importFramework('olga', 'acme', ecsfSkills));
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  for (const u of ['sara', 'sam']) await run(groupDrafts.addMember('tom', 'acme', 'blue', u));
  const day = (n: number, focus: string[]): SessionInput => ({
    title: `Day ${n}`,
    groups: ['blue'],
    start: new Date(START + n * 8 * DAY).toISOString(),
    end: new Date(START + n * 8 * DAY + 8 * HOUR).toISOString(),
    meeting: { kind: 'none' },
    focus,
  });
  await run(c.schedule('tom', 'acme', 'd0', day(0, [pressure])));
  await run(c.schedule('tom', 'acme', 'd1', day(1, [pressure, logs])));
  const s = () => h.runtime.state;
  const ask = (id: string, at: number, who = 'sara') =>
    questionsFor(s(), sessionOf(s(), 'acme', id)!, who, at);
  return { ...h, refs, run, s, ask };
}

describe('check-in', () => {
  it('asks once at the start of a training and once at its end', async () => {
    const h = await setup();
    const d1 = START + 8 * DAY;
    expect(h.ask('d0', START - 2 * HOUR)).toEqual({});
    expect(h.ask('d0', START, 'olga')).toEqual({});
    expect(h.ask('d0', START)).toEqual({ place: { moment: 'before', skills: [pressure] } });
    await h.run(d.place('sara', 'acme', 'd0', { moment: 'before', ratings: { [pressure]: 1 } }));
    expect(h.refs.at(-1)).toBe('member:sara');
    expect(h.ask('d0', START)).toEqual({});
    // Nothing at lunch, nor at the end of a day another one follows with the same skill
    expect(h.ask('d0', START + 5 * HOUR)).toEqual({});
    expect(h.ask('d0', START + 8 * HOUR)).toEqual({});

    // The second day only asks about what is new, then about everything
    expect(h.ask('d1', d1)).toEqual({ place: { moment: 'before', skills: [logs] } });
    const over = d1 + 8 * HOUR;
    expect(h.ask('d1', over)).toEqual({
      place: { moment: 'after', skills: [pressure, logs] },
      opinion: 'end',
    });
    expect(h.ask('d1', over + 15 * DAY)).toEqual({});
    await h.run(
      d.place('sara', 'acme', 'd1', { moment: 'after', ratings: { [pressure]: 3, [logs]: 2 } }),
    );
    await h.run(d.opinion('sara', 'acme', 'd1', { when: 'end', scores: { useful: 5 } }));
    expect(h.ask('d1', over)).toEqual({});
    expect(h.ask('d1', over + 91 * DAY)).toEqual({ opinion: 'later' });
    expect(h.ask('d0', over + 91 * DAY)).toEqual({});
    await h.run(d.opinion('sara', 'acme', 'd1', { when: 'later', scores: { used: 4 } }));
    expect(h.ask('d1', over + 91 * DAY)).toEqual({});

    expect(selfViews(h.s(), 'acme', 'sara', ['d0', 'd1'])).toEqual({
      [pressure]: { before: 1, after: 3 },
      [logs]: { after: 2 },
    });
  });

  it('asks nothing of someone who was not there', async () => {
    const h = await setup();
    const over = START + 8 * DAY + 8 * HOUR;
    expect(h.ask('d1', over, 'sam').opinion).toBe('end');
    await h.run(c.mark('tom', 'acme', 'd1', { learner: 'sam', status: 'absent' }));
    expect(h.ask('d1', over, 'sam')).toEqual({});
  });

  it('shows averages from three answers', async () => {
    const h = await setup();
    await h.run(groupDrafts.addMember('tom', 'acme', 'blue', 'olga'));
    const say = (who: string, content: number, comment?: string) =>
      h.run(
        d.opinion(who, 'acme', 'd1', {
          when: 'end',
          scores: { content },
          ...(comment ? { comment } : {}),
        }),
      );
    await say('sara', 5, 'More labs');
    await say('sam', 4);
    const summary = () => opinionsOf(h.s(), 'acme', ['d0', 'd1'], 'end');
    expect(summary().averages).toBeUndefined();
    expect(summary().answers).toMatchObject([{ learner: 'sara', comment: 'More labs' }, {}]);
    await say('olga', 3);
    expect(summary().averages).toEqual({ content: 4 });
    await expect(say('tom', 5)).rejects.toThrow(/cannot emit/);
  });

  it('refuses malformed answers', () => {
    expect(placementErrors({ moment: 'before', ratings: { a: 4 } })).toEqual([]);
    expect(placementErrors({ moment: 'now', ratings: { a: 5 } })).toEqual(['moment', 'ratings']);
    expect(placementErrors(undefined)).toEqual(['moment', 'ratings']);
    expect(opinionErrors({ when: 'end', scores: { content: 5 }, comment: 'ok' })).toEqual([]);
    expect(opinionErrors({ when: 'end', scores: { used: 5 } })).toEqual(['scores']);
    expect(opinionErrors({ when: 'toString', scores: {} })).toEqual(['when']);
    expect(opinionErrors({ when: 'later', scores: { used: 1 }, comment: 3 })).toHaveLength(1);
  });
});
