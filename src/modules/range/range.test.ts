import type { EventDraft } from '@/core';
import { accessDrafts, accessModule } from '../access';
import {
  catalogDrafts as c,
  createCatalogModule,
  defaultExerciseKinds,
  flagSpec,
  progressOf,
} from '../catalog';
import { competencyModule } from '../competency';
import { gamificationModule, playerOf } from '../gamification';
import { groupsModule } from '../groups';
import { recognitionModule } from '../recognition';
import { acme } from '../testing/org';
import {
  labExercise,
  labOf,
  labProgressOf,
  labScore,
  labSpecErrors,
  labSpecFrom,
  openLab,
  rangeDrafts as r,
  rangeModule,
  rangesOf,
  type LabSpec,
  type Scenario,
} from '.';

const MINUTE = 60_000;

const flag = (id: string, title: string, value: string, points: number, hint?: string) => {
  const { salt, hash, caseSensitive } = flagSpec('', value, `salt-${id}-0000`, false);
  return {
    id,
    title,
    points,
    check: { kind: 'flag' as const, salt, hash, caseSensitive },
    ...(hint ? { hint } : {}),
  };
};

const scenario: Scenario = {
  id: 'web-recon',
  title: 'Web recon',
  summary: 'Find what the web server hides',
  difficulty: 'easy',
  minutes: 30,
  tags: ['web'],
  briefing: 'Explore web01.',
  objectives: [
    flag('robots', 'Read robots.txt', 'FLAG{robots}', 10, 'Look at /robots.txt'),
    flag('port', 'Find the database port', '5432', 20),
    { id: 'patch', title: 'Stop the service', points: 10, check: { kind: 'range' } },
  ],
};

async function setup(spec: Partial<LabSpec> = {}) {
  const h = await acme([
    groupsModule,
    accessModule,
    createCatalogModule({ ...defaultExerciseKinds, lab: labExercise }),
    competencyModule,
    recognitionModule,
    gamificationModule,
    rangeModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const s = () => h.runtime.state;
  await run(c.createCourse('tom', 'acme', 'c1', { title: 'Recon', classification: 'internal' }));
  await run(c.createLesson('tom', 'acme', 'c1', 'l1', 'Lab'));
  await run(
    c.createExercise('tom', 'acme', 'l1', 'x1', {
      title: 'Web recon lab',
      kind: 'lab',
      spec: { ...labSpecFrom('practice', scenario, { passScore: 0.75 }), ...spec },
    }),
  );
  await run(c.publishCourse('tom', 'acme', 'c1'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'c1' },
      { to: { kind: 'tenant' }, permission: 'view' },
    ),
  );
  const start = (id = 'lab1', user = 'sara', extra: Record<string, unknown> = {}) =>
    run(
      r.start(user, 'acme', id, {
        exercise: 'x1',
        range: 'practice',
        scenario: 'web-recon',
        session: `session-${id}`,
        minutes: 30,
        ...extra,
      }),
    );
  const ref = (id = 'lab1') => ({ id, exercise: 'x1' });
  const progress = (user = 'sara') => labProgressOf(s(), 'acme', user, 'x1');
  return { ...h, run, s, start, ref, progress };
}

describe('range module', () => {
  it('validates lab specs', () => {
    expect(labSpecErrors(labSpecFrom('practice', scenario))).toEqual([]);
    expect(labSpecErrors({})).toContain('a lab needs 1 to 20 objectives');
    const bad = { ...labSpecFrom('practice', scenario), passScore: 0, timeLimit: 1 };
    expect(labSpecErrors(bad)).toEqual([
      'passScore must be more than 0 and at most 1',
      'timeLimit must be from 5 to 480 minutes',
    ]);
    const twice = { ...labSpecFrom('practice', scenario) };
    twice.objectives = [scenario.objectives[0]!, scenario.objectives[0]!];
    expect(labSpecErrors(twice)).toContain('objective ids must be unique');
    expect(labExercise.grade(twice, {})).toEqual({ score: 0, success: false });
  });

  it('runs a lab: flags and range checks meet objectives and pass the exercise', async () => {
    const h = await setup();
    await h.start();
    const lab = labOf(h.s(), 'acme', 'lab1')!;
    expect(Date.parse(lab.expiresAt) - Date.parse(lab.startedAt)).toBe(30 * MINUTE);

    await h.run(r.submit('sara', 'acme', h.ref(), 'robots', 'flag{nope}'));
    expect(h.progress().passed).toEqual({});
    await h.run(r.submit('sara', 'acme', h.ref(), 'robots', ' flag{ROBOTS} '));
    await h.run(r.submit('sara', 'acme', h.ref(), 'port', '5432'));
    expect(h.progress().passed).toEqual({ robots: 10, port: 20 });
    // 30 of 40 points meets the 75% pass score
    const p = progressOf(h.s(), 'acme', 'sara').exercises.x1;
    expect(p).toMatchObject({ passed: true, best: 0.75 });
    expect(h.progress().passedAt).toBeDefined();

    // The range confirms the last one; the exercise passes only once
    await h.run(r.verdict('sara', 'acme', h.ref(), 'patch', false));
    await h.run(r.verdict('sara', 'acme', h.ref(), 'patch', true));
    expect(h.progress()).toMatchObject({ submissions: 5, labs: 1 });
    expect(labScore(labSpecFrom('practice', scenario), h.progress()).score).toBe(1);
    const passes = h.runtime.log().filter((x) => x.event.type === 'catalog.exercise.passed');
    expect(passes).toHaveLength(1);

    // Passed objectives and the lab earn XP, and the chain is explained
    const reasons = playerOf(h.s(), 'acme', 'sara').rewards.map((x) => x.reason);
    expect(reasons.filter((x) => x === 'range.objective.passed')).toHaveLength(3);
    expect(reasons).toContain('catalog.exercise.passed');
    const passed = passes[0]!.event;
    expect(h.runtime.explain(passed.id).map((e) => e.type)).toEqual([
      'range.objective.submitted',
      'range.objective.passed',
      'catalog.exercise.passed',
    ]);
  });

  it('halves the points of an objective once its hint is revealed', async () => {
    const h = await setup({ passScore: 1 });
    await h.start();
    await h.run(r.revealHint('sara', 'acme', h.ref(), 'robots'));
    await expect(h.run(r.revealHint('sara', 'acme', h.ref(), 'robots'))).rejects.toThrow();
    // No hint written for this objective
    await expect(h.run(r.revealHint('sara', 'acme', h.ref(), 'port'))).rejects.toThrow();
    await h.run(r.submit('sara', 'acme', h.ref(), 'robots', 'FLAG{robots}'));
    expect(h.progress().passed.robots).toBe(5);
    // Hints cost points but never the pass
    await h.run(r.submit('sara', 'acme', h.ref(), 'port', '5432'));
    await h.run(r.verdict('sara', 'acme', h.ref(), 'patch', true));
    const score = labScore(labSpecFrom('practice', scenario, { passScore: 1 }), h.progress());
    expect(score).toEqual({ earned: 35, total: 40, score: 35 / 40, passed: true });
    expect(progressOf(h.s(), 'acme', 'sara').exercises.x1?.passed).toBe(true);
  });

  it('keeps progress across lab sessions and refuses work on a stopped or expired lab', async () => {
    const h = await setup();
    await h.start();
    // One running lab per exercise
    await expect(h.start('lab2')).rejects.toThrow();
    await h.run(r.submit('sara', 'acme', h.ref(), 'robots', 'FLAG{robots}'));
    await h.run(r.stop('sara', 'acme', 'lab1'));
    await expect(h.run(r.stop('sara', 'acme', 'lab1'))).rejects.toThrow();
    await expect(h.run(r.submit('sara', 'acme', h.ref(), 'port', '5432'))).rejects.toThrow();
    expect(openLab(h.s(), 'acme', 'sara', 'x1')).toBeUndefined();

    await h.start('lab2');
    h.advance(31 * MINUTE);
    await expect(h.run(r.submit('sara', 'acme', h.ref('lab2'), 'port', '5432'))).rejects.toThrow();
    // An expired lab no longer blocks a new one, and earlier objectives still count
    await h.start('lab3');
    await h.run(r.submit('sara', 'acme', h.ref('lab3'), 'port', '5432'));
    expect(h.progress()).toMatchObject({ passed: { robots: 10, port: 20 }, labs: 3 });
    expect(h.progress().passedAt).toBeDefined();
  });

  it('only lets learners work on their own labs, as the exercise says', async () => {
    const h = await setup();
    // The payload must match the exercise
    await expect(h.start('a', 'sara', { minutes: 300 })).rejects.toThrow();
    await expect(h.start('b', 'sara', { scenario: 'other' })).rejects.toThrow();
    await expect(h.start('c', 'sara', { range: 'unknown' })).rejects.toThrow();
    // Members only
    await expect(h.start('d', 'eve')).rejects.toThrow();
    await h.start();
    await expect(h.start('lab1', 'sam')).rejects.toThrow();
    await expect(h.run(r.submit('sam', 'acme', h.ref(), 'port', '5432'))).rejects.toThrow();
    await expect(h.run(r.stop('sam', 'acme', 'lab1'))).rejects.toThrow();
    // Flags need an answer, range checks a verdict, and the object names the objective
    await expect(h.run(r.verdict('sara', 'acme', h.ref(), 'port', true))).rejects.toThrow();
    await expect(h.run(r.submit('sara', 'acme', h.ref(), 'patch', 'x'))).rejects.toThrow();
    await expect(h.run(r.submit('sara', 'acme', h.ref(), 'nope', 'x'))).rejects.toThrow();
    const forged = r.submit('sara', 'acme', h.ref(), 'port', '5432');
    await expect(
      h.run({ ...forged, object: { kind: 'objective', id: 'x9/port' } }),
    ).rejects.toThrow();
    // Objectives are only passed by the rule
    await expect(h.run({ ...forged, type: 'range.objective.passed' })).rejects.toThrow();
  });

  it('lets admins connect ranges, and labs only start on enabled ones', async () => {
    const h = await setup({ range: 'r1' });
    const url = 'https://range.acme.test/api';
    await expect(
      h.run(r.saveConnector('tom', 'acme', 'r1', { name: 'ACME', url })),
    ).rejects.toThrow();
    await expect(
      h.run(r.saveConnector('adam', 'acme', 'r1', { name: 'ACME', url: 'http://x' })),
    ).rejects.toThrow();
    await expect(
      h.run(r.saveConnector('adam', 'acme', 'practice', { name: 'Mine', url })),
    ).rejects.toThrow();
    await h.run(r.saveConnector('adam', 'acme', 'r1', { name: 'ACME', url, enabled: false }));
    await expect(h.start('lab1', 'sara', { range: 'r1' })).rejects.toThrow();
    await h.run(r.saveConnector('adam', 'acme', 'r1', { name: 'ACME range', url }));
    expect(rangesOf(h.s(), 'acme')).toEqual([{ id: 'r1', name: 'ACME range', url, enabled: true }]);
    await h.start('lab1', 'sara', { range: 'r1' });
  });

  it('counts objectives and labs for badge criteria, and survives a replay', async () => {
    const h = await setup({ passScore: 0.25 });
    await h.start();
    await h.run(r.submit('sara', 'acme', h.ref(), 'robots', 'FLAG{robots}'));
    await h.run(r.submit('sara', 'acme', h.ref(), 'port', '5432'));
    const subject = { tenant: 'acme', user: 'sara' };
    expect(h.s().progress({ kind: 'objectives', ref: '', min: 2 }, subject)).toBe(2);
    expect(h.s().progress({ kind: 'labs', ref: '', min: 1 }, subject)).toBe(1);
    const before = JSON.stringify(h.progress());
    await h.runtime.rebuild();
    expect(JSON.stringify(h.progress())).toBe(before);
  });
});
