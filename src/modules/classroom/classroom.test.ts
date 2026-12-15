import { generateSymmetricKey, open, seal, type PayloadVault, type SymmetricKey } from '@/core';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  attendanceSummary,
  classroomDrafts as c,
  classroomModule,
  classroomOf,
  evaluationsOf,
  learnersOf,
  rubricScore,
  sessionOf,
  sessionsFor,
  type RubricInput,
  type SessionInput,
} from '.';

/** A device that holds every key: the keyring itself is tested in adapters/keyring. */
function allKeys(key: SymmetricKey): PayloadVault & { refs: string[] } {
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

const lecture: SessionInput = {
  title: 'Network scanning',
  groups: ['blue'],
  start: '2026-03-02T09:00:00.000Z',
  end: '2026-03-02T11:00:00.000Z',
  location: 'Room B12',
  meeting: { kind: 'jitsi', room: 'net-scan-x7k2' },
};

const rubric: RubricInput = {
  title: 'Lab report',
  criteria: [
    {
      id: 'method',
      title: 'Method',
      weight: 2,
      levels: [
        { id: 'weak', label: 'Weak', points: 0 },
        { id: 'ok', label: 'Sound', points: 2 },
        { id: 'great', label: 'Rigorous', points: 4 },
      ],
    },
    {
      id: 'report',
      title: 'Report',
      weight: 1,
      levels: [
        { id: 'no', label: 'Missing', points: 0 },
        { id: 'yes', label: 'Clear', points: 1 },
      ],
    },
  ],
};

async function setup() {
  const h = await acme([groupsModule, classroomModule]);
  const vault = allKeys(await generateSymmetricKey('k'));
  h.runtime.useVault(vault);
  const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
  const s = () => h.runtime.state;
  return { ...h, run, s, vault };
}

describe('classroom: sessions', () => {
  it('schedules sessions for groups, run by their teachers', async () => {
    const h = await setup();
    await h.run(c.schedule('tom', 'acme', 's1', { ...lecture, teachers: ['tina'] }));
    const session = sessionOf(h.s(), 'acme', 's1')!;
    expect(session).toMatchObject({ teachers: ['tom', 'tina'], location: 'Room B12' });
    expect(learnersOf(h.s(), session)).toEqual(['sam', 'sara']);
    expect(sessionsFor(h.s(), 'acme', 'sara').map((x) => x.id)).toEqual(['s1']);
    expect(sessionsFor(h.s(), 'acme', 'tina').map((x) => x.id)).toEqual(['s1']);
    expect(sessionsFor(h.s(), 'acme', 'xena')).toEqual([]);

    await h.run(c.update('tina', 'acme', 's1', { ...lecture, title: 'Scanning, part 1' }));
    expect(sessionOf(h.s(), 'acme', 's1')).toMatchObject({
      title: 'Scanning, part 1',
      teachers: ['tom'], // the update left Tina out
    });
    await h.run(c.cancel('tom', 'acme', 's1', 'Strike'));
    expect(sessionOf(h.s(), 'acme', 's1')).toMatchObject({
      cancelled: true,
      cancelReason: 'Strike',
    });
    await expect(h.run(c.update('tom', 'acme', 's1', lecture))).rejects.toThrow('Not allowed');
  });

  it('refuses what does not fit', async () => {
    const h = await setup();
    await expect(h.run(c.schedule('sara', 'acme', 's1', lecture))).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.schedule('tom', 'acme', 's1', { ...lecture, groups: ['red'] })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.schedule('tom', 'acme', 's1', { ...lecture, teachers: ['sara'] })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.schedule('tom', 'acme', 's1', { ...lecture, rubric: 'nope' })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.schedule('tom', 'acme', 's1', { ...lecture, end: lecture.start })),
    ).rejects.toThrow('ends after it starts');
    await expect(
      h.run(
        c.schedule('tom', 'acme', 's1', {
          ...lecture,
          meeting: { kind: 'link', url: 'http://zoom.example/j/1' },
        }),
      ),
    ).rejects.toThrow('https');
    await expect(
      h.run(
        c.schedule('tom', 'acme', 's1', {
          ...lecture,
          title: ' ',
          meeting: { kind: 'x' } as never,
        }),
      ),
    ).rejects.toThrow('title is required');
    await h.run(c.schedule('tom', 'acme', 's1', lecture));
    await expect(h.run(c.schedule('tom', 'acme', 's1', lecture))).rejects.toThrow('Not allowed');
    await expect(h.run(c.cancel('tina', 'acme', 's1'))).rejects.toThrow('Not allowed');
    await h.run(c.update('adam', 'acme', 's1', { ...lecture, meeting: { kind: 'none' } }));
  });

  it('keeps the organisation video server', async () => {
    const h = await setup();
    await expect(
      h.run(c.settings('tom', 'acme', { jitsiServer: 'https://visio.example.edu' })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.settings('olga', 'acme', { jitsiServer: 'ftp://visio.example.edu' })),
    ).rejects.toThrow('https');
    await h.run(c.settings('olga', 'acme', { jitsiServer: 'https://visio.example.edu' }));
    expect(classroomOf(h.s(), 'acme').settings).toEqual({
      jitsiServer: 'https://visio.example.edu',
    });
    await h.run(c.settings('olga', 'acme', {}));
    expect(classroomOf(h.s(), 'acme').settings).toEqual({});
  });
});

describe('classroom: attendance', () => {
  it('seals each record for its learner and keeps the latest one', async () => {
    const h = await setup();
    await h.run(c.schedule('tom', 'acme', 's1', lecture));
    await h.run(
      c.schedule('tom', 'acme', 's2', {
        ...lecture,
        start: '2026-03-09T09:00:00.000Z',
        end: '2026-03-09T11:00:00.000Z',
      }),
    );
    await h.run(
      c.schedule('tom', 'acme', 's3', {
        ...lecture,
        start: '2026-03-16T09:00:00.000Z',
        end: '2026-03-16T11:00:00.000Z',
      }),
    );
    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sara', status: 'absent' }));
    await h.run(
      c.mark('tom', 'acme', 's1', { learner: 'sara', status: 'excused', note: 'Doctor' }),
    );
    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sam', status: 'present' }));
    await h.run(c.mark('tom', 'acme', 's2', { learner: 'sara', status: 'late', minutesLate: 10 }));
    await h.run(c.mark('tom', 'acme', 's3', { learner: 'sara', status: 'absent' }));
    expect(h.vault.refs).toEqual([
      'member:sara',
      'member:sara',
      'member:sam',
      'member:sara',
      'member:sara',
    ]);
    const stored = (await h.store.all()).filter((e) => e.type === 'classroom.attendance.marked');
    expect(JSON.stringify(stored)).not.toContain('Doctor');

    expect(classroomOf(h.s(), 'acme').attendance.s1?.sara).toMatchObject({
      status: 'excused',
      note: 'Doctor',
      by: 'tom',
    });
    expect(attendanceSummary(h.s(), 'acme', 'sara')).toEqual({
      counts: { present: 0, late: 1, absent: 1, excused: 1 },
      recorded: 3,
      rate: 1 / 3,
    });
    expect(attendanceSummary(h.s(), 'acme', 'sara', ['s1', 's2']).rate).toBe(0.5);
    await h.run(c.cancel('tom', 'acme', 's3'));
    expect(attendanceSummary(h.s(), 'acme', 'sara').recorded).toBe(2);
    expect(attendanceSummary(h.s(), 'acme', 'xena')).toMatchObject({ recorded: 0, rate: 0 });

    await expect(
      h.run(c.mark('tina', 'acme', 's1', { learner: 'sara', status: 'present' })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(c.mark('tom', 'acme', 's1', { learner: 'sara', status: 'gone' as never })),
    ).rejects.toThrow('status');
    await expect(
      h.run(c.mark('tom', 'acme', 's9', { learner: 'sara', status: 'present' })),
    ).rejects.toThrow('Not allowed');
  });
});

describe('classroom: evaluation criteria', () => {
  it('scores rubrics by weighted levels', () => {
    expect(rubricScore(rubric, { method: 'great', report: 'yes' })).toBe(1);
    expect(rubricScore(rubric, { method: 'ok', report: 'no' })).toBeCloseTo(1 / 3);
    expect(rubricScore(rubric, { method: 'nope' })).toBe(0);
    expect(rubricScore({ title: 'x', criteria: [] }, {})).toBe(0);
  });

  it('stores criteria openly and evaluations privately', async () => {
    const h = await setup();
    await h.run(c.saveRubric('tom', 'acme', 'r1', rubric));
    await h.run(c.schedule('tom', 'acme', 's1', { ...lecture, rubric: 'r1' }));
    await h.run(
      c.evaluate('tom', 'acme', 'e1', {
        learner: 'sara',
        rubric: 'r1',
        session: 's1',
        scores: { method: 'ok', report: 'yes' },
        comment: 'Good start',
      }),
    );
    expect(evaluationsOf(h.s(), 'acme', 'sara')).toMatchObject([
      { id: 'e1', score: 2 / 3, comment: 'Good start', by: 'tom' },
    ]);
    const stored = (await h.store.all()).find((e) => e.type === 'classroom.evaluation.recorded');
    expect(JSON.stringify(stored)).not.toContain('Good start');
    const savedRubric = (await h.store.all()).find((e) => e.type === 'classroom.rubric.saved');
    expect(JSON.stringify(savedRubric)).toContain('Rigorous');

    // Only its author (or a manager) changes a rubric
    await expect(h.run(c.saveRubric('tina', 'acme', 'r1', rubric))).rejects.toThrow('Not allowed');
    await h.run(c.saveRubric('adam', 'acme', 'r1', { ...rubric, title: 'Lab report v2' }));
    expect(classroomOf(h.s(), 'acme').rubrics.r1).toMatchObject({
      title: 'Lab report v2',
      createdBy: 'tom',
    });
    await expect(h.run(c.archiveRubric('tina', 'acme', 'r1'))).rejects.toThrow('Not allowed');
    await h.run(c.archiveRubric('tom', 'acme', 'r1'));
    expect(classroomOf(h.s(), 'acme').rubrics.r1?.archived).toBe(true);
    await expect(h.run(c.archiveRubric('tom', 'acme', 'r1'))).rejects.toThrow('Not allowed');

    await expect(
      h.run(c.evaluate('sara', 'acme', 'e2', { learner: 'sam', rubric: 'r1', scores: {} })),
    ).rejects.toThrow('Not allowed');
  });

  it('checks criteria', async () => {
    const h = await setup();
    const bad = (criteria: unknown) =>
      h.run(c.saveRubric('tom', 'acme', 'r', { title: 'x', criteria } as RubricInput));
    await expect(bad([])).rejects.toThrow('1 to 30 criteria');
    await expect(bad([{ ...rubric.criteria[0], levels: [] }])).rejects.toThrow('2 to 10 levels');
    await expect(bad([{ ...rubric.criteria[0], weight: 0 }])).rejects.toThrow('weight');
    await expect(bad([rubric.criteria[0], rubric.criteria[0]])).rejects.toThrow('criterion 2: id');
    await expect(
      bad([
        {
          ...rubric.criteria[0],
          levels: [
            { id: 'a', label: '', points: 1 },
            { id: 'a', label: 'B', points: -1 },
          ],
        },
      ]),
    ).rejects.toThrow('level 1: label');
    await expect(
      h.run(
        c.evaluate('tom', 'acme', 'e', {
          learner: 'sara',
          rubric: 'r1',
          scores: { m: 3 },
        } as never),
      ),
    ).rejects.toThrow('scores');
  });
});
