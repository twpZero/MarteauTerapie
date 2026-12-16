import type { EventDraft } from '@/core';
import { acme } from '../testing/org';
import {
  ANY_SORT,
  competencyDrafts as d,
  competencyModule,
  ecsfItemId,
  ecsfSkills,
  INDUSTRY_SCALE,
  levelInfo,
  localizedStep,
  SEED_FRAMEWORKS,
  starterSkills,
  stepOf,
  tenantOf,
  type FrameworkBundle,
} from '.';

async function setup() {
  const h = await acme([competencyModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const t = () => tenantOf(h.runtime.state, 'acme');
  // What the starter skills need first
  for (const f of SEED_FRAMEWORKS.filter((f) => f.id !== 'starter' && f.id !== 'ecsf-skills'))
    await run(d.importFramework('olga', 'acme', f));
  return { ...h, run, t };
}

const pressure = ecsfItemId('soft', 'Work under pressure');
const threats = ecsfItemId('knowledge', 'Cyber threats');

describe('competency: level scales', () => {
  it('describes the five levels of every item, by item type, in each language', async () => {
    const h = await setup();
    await h.run(d.importFramework('olga', 'acme', ecsfSkills));
    await h.run(d.importFramework('olga', 'acme', starterSkills));
    const t = h.t();
    expect(t.scales?.['industry-5']).toMatchObject({ name: 'Industry levels', source: 'starter' });

    const soft = t.competencies[pressure]!;
    expect(soft).toMatchObject({ levels: 5, scale: 'industry-5' });
    expect(soft.thresholds).toEqual([10, 30, 60, 100, 150]);
    const steps = [1, 2, 3, 4, 5].map((l) => stepOf(t, soft, l)!);
    expect(steps.map((s) => s.stage)).toEqual([
      'Novice',
      'Advanced beginner',
      'Competent',
      'Proficient',
      'Expert',
    ]);
    expect(steps.map((s) => s.reference)).toEqual([
      'e-CF e-1',
      'e-CF e-2',
      'e-CF e-3',
      'e-CF e-4',
      'e-CF e-5',
    ]);
    expect(localizedStep(steps[2]!, soft, 'en').sentence).toMatch(/under pressure/);
    expect(localizedStep(steps[2]!, t.competencies[threats]!, 'en').sentence).toMatch(
      /understand a real situation/,
    );
    expect(localizedStep(steps[0]!, soft, 'fr')).toMatchObject({
      name: 'Découverte',
      stage: 'Novice',
      sentence: expect.stringMatching(/^Le fait quand/),
    });
    // Starter skills have no item type: the general sentence
    const networking = t.competencies.networking!;
    expect(localizedStep(stepOf(t, networking, 1)!, networking, 'en').sentence).toBe(
      INDUSTRY_SCALE.steps[0]!.sentences[ANY_SORT],
    );
    // Every step has a sentence for every type, in both languages
    for (const step of INDUSTRY_SCALE.steps) {
      expect(Object.keys(step.sentences)).toHaveLength(4);
      expect(Object.keys(step.translations?.fr?.sentences ?? {})).toHaveLength(4);
    }
  });

  it('moves organisations on 3 levels to 5 without changing anyone’s level', async () => {
    const h = await setup();
    const threeLevels = (b: FrameworkBundle): FrameworkBundle => ({
      ...b,
      version: 'old',
      scales: [],
      competencies: b.competencies?.map(({ scale: _scale, ...c }) => ({ ...c, levels: 3 })),
    });
    await h.run(d.importFramework('olga', 'acme', threeLevels(starterSkills)));
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { points: 35 }));
    await h.run(d.grant('tom', 'acme', 'linux', 'sara', { level: 3 }));
    expect(levelInfo(h.runtime.state, 'acme', 'sara', 'networking')).toMatchObject({
      level: 2,
      levels: 3,
    });
    expect(stepOf(h.t(), h.t().competencies.networking!, 2)).toBeUndefined();

    await h.run(d.importFramework('olga', 'acme', starterSkills));
    expect(levelInfo(h.runtime.state, 'acme', 'sara', 'networking')).toMatchObject({
      level: 2,
      levels: 5,
      nextAt: 60,
    });
    expect(levelInfo(h.runtime.state, 'acme', 'sara', 'linux')).toMatchObject({
      level: 3,
      levels: 5,
    });
    await h.run(d.grant('tom', 'acme', 'linux', 'sara', { level: 5 }));
    expect(levelInfo(h.runtime.state, 'acme', 'sara', 'linux').level).toBe(5);
  });

  it('refuses a scale that is missing or does not fit the levels', async () => {
    const h = await setup();
    await h.run(d.importFramework('olga', 'acme', starterSkills));
    const bundle = (over: Partial<FrameworkBundle>): FrameworkBundle => ({
      id: 'own',
      name: 'Our skills',
      version: '1',
      competencies: [{ id: 'phishing', name: 'Phishing triage', levels: 5, scale: 'industry-5' }],
      ...over,
    });
    await h.run(d.importFramework('olga', 'acme', bundle({})));
    expect(h.t().competencies.phishing?.scale).toBe('industry-5');
    await expect(
      h.run(
        d.importFramework(
          'olga',
          'acme',
          bundle({
            id: 'own2',
            competencies: [{ id: 'triage', name: 'Triage', levels: 3, scale: 'industry-5' }],
          }),
        ),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        d.importFramework(
          'olga',
          'acme',
          bundle({
            id: 'own3',
            competencies: [{ id: 'triage', name: 'Triage', levels: 5, scale: 'ghost' }],
          }),
        ),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        d.importFramework(
          'olga',
          'acme',
          bundle({
            id: 'own4',
            scales: [{ id: 'bad', name: 'Bad', steps: [{ name: '', sentences: {} }] }],
          }),
        ),
      ),
    ).rejects.toThrow('steps[0] name is required');
  });
});
