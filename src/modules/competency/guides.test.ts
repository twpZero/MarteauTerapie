import type { EventDraft } from '@/core';
import { acme } from '../testing/org';
import {
  competencyDrafts as d,
  competencyModule,
  ecsfItemId,
  ecsfSkills,
  levelGuide,
  localizedStep,
  SEED_FRAMEWORKS,
  stepOf,
  tenantOf,
  type FrameworkBundle,
  type LevelGuide,
} from '.';
import { ECSF_GUIDES, FIELD, parseGuide, POINT, STARTER_GUIDES } from './seed/guides';
import { APTITUDES } from './seed/ecsfSkills';
import { starterSkills } from './seed/starter';

async function setup() {
  const h = await acme([competencyModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const t = () => tenantOf(h.runtime.state, 'acme');
  for (const f of SEED_FRAMEWORKS.filter((f) => f.id !== 'starter' && f.id !== 'ecsf-skills'))
    await run(d.importFramework('olga', 'acme', f));
  return { ...h, run, t };
}

const exploit = ecsfItemId('know-how', 'Identify and exploit vulnerabilities');

const sheet = (can: string): LevelGuide => ({
  can,
  step: 'Do the thing',
  keyPoints: ['first', 'second'],
  why: 'Because',
  evidence: 'A record',
});

describe('competency: level guides', () => {
  it('gives every ECSF item and starter skill five complete levels in English and French', () => {
    const all: (readonly [boolean, string, (typeof STARTER_GUIDES)[string]])[] = [];
    for (const aptitude of APTITUDES) {
      const items = ecsfSkills.competencies?.filter((c) =>
        c.tags?.includes(`aptitude.${aptitude}`),
      );
      const names = new Set(items?.map((c) => c.name));
      expect(names.size, aptitude).toBeGreaterThan(0);
      const ecsf = ECSF_GUIDES[aptitude];
      for (const name of names) expect(ecsf[name], `${aptitude}: ${name}`).toBeDefined();
      for (const [name, rows] of Object.entries(ecsf)) all.push([names.has(name), name, rows]);
    }

    const ids = new Set(starterSkills.competencies?.map((c) => c.id));
    for (const id of ids) expect(STARTER_GUIDES[id], id).toBeDefined();
    for (const [id, rows] of Object.entries(STARTER_GUIDES)) all.push([ids.has(id), id, rows]);
    for (const [known, name, rows] of all) {
      expect(known, name).toBe(true);
      expect(rows, name).toHaveLength(5);
      for (const line of rows.flat()) {
        expect(line.split(FIELD), line).toHaveLength(5);
        const g = parseGuide(line);
        for (const text of [g.can, g.step, g.why, g.evidence])
          expect(text.trim(), line).not.toBe('');
        expect(g.keyPoints.length, line).toBeGreaterThanOrEqual(1);
        expect(g.keyPoints.length, line).toBeLessThanOrEqual(6);
        for (const p of g.keyPoints) expect(p.trim(), line).not.toBe('');
        // The sentence says what the person can do, then how it shows
        expect(g.can, line).toMatch(/^(Can|Sait) .+:/);
      }
    }
    expect(parseGuide(`a${FIELD}b${FIELD}c${POINT}d${FIELD}e${FIELD}f`)).toEqual({
      can: 'a',
      step: 'b',
      keyPoints: ['c', 'd'],
      why: 'e',
      evidence: 'f',
    });
  });

  it('shows the guide of a level in place of the general sentence, with hours of practice', async () => {
    const h = await setup();
    await h.run(d.importFramework('olga', 'acme', ecsfSkills));
    const c = h.t().competencies[exploit]!;
    // Guides of built-in skills ship with the app, not in the import event
    expect(c.guides).toBeUndefined();
    expect(JSON.stringify(ecsfSkills).length).toBeLessThan(200 * 1024);

    const first = localizedStep(stepOf(h.t(), c, 1)!, c, 'fr', 1);
    expect(first.sentence).toMatch(/^Sait exploiter une faille connue/);
    expect(first.guide).toMatchObject({
      step: 'Lancer un exploit public contre une cible de labo',
    });
    expect(first.hours).toBe(20);
    expect(first.orMore).toBeFalsy();

    const last = localizedStep(stepOf(h.t(), c, 5)!, c, 'en', 5);
    expect(last.sentence).toMatch(/^Can advance exploitation research/);
    expect(last).toMatchObject({ hours: 10000, orMore: true });
    // Without a level, the scale sentence
    expect(localizedStep(stepOf(h.t(), c, 1)!, c, 'en').guide).toBeUndefined();

    expect(levelGuide(c, 2, 'en')?.can).toMatch(/^Can find and exploit/);
    expect(levelGuide(c, 9, 'en')).toBeUndefined();

    // Knowledge items have their own guides
    const ttp =
      h.t().competencies[
        ecsfItemId('knowledge', 'Threat actors Tactics, Techniques and Procedures (TTPs)')
      ]!;
    expect(levelGuide(ttp, 1, 'en')?.can).toMatch(/^Can explain what TTPs are/);
    expect(levelGuide(ttp, 4, 'fr')?.step).toBe('Rédiger des plans d’émulation d’adversaire');
    // So do soft skills
    const pressure = h.t().competencies[ecsfItemId('soft', 'Work under pressure')]!;
    expect(levelGuide(pressure, 3, 'en')?.can).toMatch(/^Can work through real incidents/);
  });

  it('uses an organisation’s own guide first, and built-in guides only for their framework', async () => {
    const h = await setup();
    await h.run(d.importFramework('olga', 'acme', starterSkills));
    const networking = h.t().competencies.networking!;
    expect(levelGuide(networking, 1, 'en')?.can).toMatch(/^Can read a simple packet capture/);
    expect(levelGuide(networking, 1, 'fr')?.can).toMatch(/^Sait lire une capture réseau/);
    expect(levelGuide(networking, 6, 'en')).toBeUndefined();

    const own = (id: string, extra: Record<string, unknown> = {}): FrameworkBundle => ({
      id: `own-${id}`,
      name: 'Our skills',
      version: '1',
      competencies: [{ id, name: 'Ours', levels: 5, ...extra }],
    });
    await h.run(d.importFramework('olga', 'acme', own('networking-ours')));
    expect(levelGuide(h.t().competencies['networking-ours']!, 1, 'en')).toBeUndefined();
    const guides = [1, 2, 3, 4, 5].map((n) => sheet(`Can do it at level ${n}: shown`));
    await h.run(d.importFramework('olga', 'acme', own('networking', { guides })));
    expect(levelGuide(h.t().competencies.networking!, 2, 'fr')?.can).toBe(
      'Can do it at level 2: shown',
    );
  });

  it('keeps guides across updates that leave them out, and clears them on request', async () => {
    const h = await setup();
    const bundle = (over: Record<string, unknown>, version: string): FrameworkBundle => ({
      id: 'own',
      name: 'Our skills',
      version,
      competencies: [{ id: 'triage', name: 'Triage', levels: 2, ...over }],
    });
    const guides = [sheet('Can triage with help: one alert'), sheet('Can triage alone: many')];
    await h.run(
      d.importFramework(
        'olga',
        'acme',
        bundle({ guides, guideTranslations: { fr: [sheet('Sait'), sheet('Sait seul')] } }, '1'),
      ),
    );
    expect(h.t().competencies.triage?.guides).toEqual(guides);
    expect(levelGuide(h.t().competencies.triage!, 2, 'fr')?.can).toBe('Sait seul');

    await h.run(d.importFramework('olga', 'acme', bundle({}, '2')));
    expect(h.t().competencies.triage?.guides).toEqual(guides);
    expect(h.t().competencies.triage?.guideTranslations?.fr).toHaveLength(2);

    // A level more: the guides no longer fit and are dropped
    await h.run(d.importFramework('olga', 'acme', bundle({ levels: 3 }, '3')));
    expect(h.t().competencies.triage?.guides).toBeUndefined();

    await h.run(d.importFramework('olga', 'acme', bundle({ guides }, '4')));
    expect(h.t().competencies.triage?.guides).toHaveLength(2);
    await h.run(
      d.importFramework('olga', 'acme', bundle({ guides: null, guideTranslations: null }, '5')),
    );
    expect(h.t().competencies.triage?.guides).toBeUndefined();
    expect(h.t().competencies.triage?.guideTranslations).toBeUndefined();
  });

  it('refuses guides that do not fit', async () => {
    const h = await setup();
    const tryImport = (over: Record<string, unknown>, scales?: FrameworkBundle['scales']) =>
      h.run(
        d.importFramework('olga', 'acme', {
          id: 'own',
          name: 'Our skills',
          version: String(Math.random()),
          scales,
          competencies: [{ id: 'triage', name: 'Triage', levels: 2, ...over }],
        }),
      );
    await expect(tryImport({ guides: [sheet('Can')] })).rejects.toThrow('one guide per level');
    await expect(tryImport({ guides: 'many' })).rejects.toThrow('list of 1 to 10');
    await expect(
      tryImport({ guides: [sheet('Can'), { ...sheet('x'), keyPoints: [] }] }),
    ).rejects.toThrow('keyPoints');
    await expect(tryImport({ guides: [sheet('Can'), { ...sheet('x'), why: 5 }] })).rejects.toThrow(
      'why',
    );
    await expect(tryImport({ guides: [sheet('Can'), 'x'] })).rejects.toThrow('guides[1]');
    await expect(tryImport({ guideTranslations: 'fr' })).rejects.toThrow('must be an object');
    await expect(
      tryImport({
        guides: [sheet('a'), sheet('b')],
        guideTranslations: { xx: [sheet('a'), sheet('b')] },
      }),
    ).rejects.toThrow('not a language');
    await expect(
      tryImport({ guides: [sheet('a'), sheet('b')], guideTranslations: { fr: [sheet('a')] } }),
    ).rejects.toThrow('guideTranslations.fr');
    const step = (over: Record<string, unknown>) => ({ name: 'One', sentences: {}, ...over });
    await expect(
      tryImport({}, [{ id: 'own-scale', name: 'Own', steps: [step({ hours: -3 })] }]),
    ).rejects.toThrow('hours');
    await expect(
      tryImport({}, [{ id: 'own-scale', name: 'Own', steps: [step({ orMore: 'yes' })] }]),
    ).rejects.toThrow('orMore');
  });
});
