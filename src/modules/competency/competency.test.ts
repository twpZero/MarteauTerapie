import type { EventDraft, RequirementExpr } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { catalogDrafts as c, catalogModule, flagSpec } from '../catalog';
import { classroomDrafts, classroomModule } from '../classroom';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  alignmentsFor,
  competencyDrafts as d,
  competencyModule,
  aptitudeId,
  defaultThresholds,
  ecsfFramework,
  ecsfProfileId,
  ecsfSkills,
  ecsfNiceMapping,
  emptyTenant,
  importBundle,
  foundationsOf,
  saveCompetency,
  integrityErrors,
  levelInfo,
  levelOf,
  aptitudeGroups,
  contentCoverage,
  localized,
  niceFramework,
  profilesOf,
  SEED_FRAMEWORKS,
  standingOf,
  starterSkills,
  tenantOf,
} from '.';

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    classroomModule,
    competencyModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const s = () => h.runtime.state;
  const t = () => tenantOf(s(), 'acme');
  const derived = (type: string) =>
    h.runtime
      .log()
      .filter((e) => e.event.type === type && e.status === 'applied' && e.derived)
      .map((e) => e.event);
  return { ...h, run, s, t, derived };
}
type H = Awaited<ReturnType<typeof setup>>;

async function seeded() {
  const h = await setup();
  for (const f of SEED_FRAMEWORKS) await h.run(d.importFramework('olga', 'acme', f));
  return h;
}

/** tom's course "web-101": one lesson "l1" with a flag exercise "x1", shared with sara. */
async function withCourse(h: H) {
  await h.run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await h.run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await h.run(
    c.createCourse('tom', 'acme', 'web-101', { title: 'Web', classification: 'internal' }),
  );
  await h.run(c.createLesson('tom', 'acme', 'web-101', 'l1', 'Recon'));
  await h.run(
    c.createExercise('tom', 'acme', 'l1', 'x1', {
      title: 'Flag',
      kind: 'flag',
      spec: flagSpec('Find it', 'FLAG{x}', 'salt-salt'),
    }),
  );
  await h.run(c.publishCourse('tom', 'acme', 'web-101'));
  await h.run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'web-101' },
      { to: { kind: 'group', id: 'blue' }, permission: 'view' },
    ),
  );
}

const course = { kind: 'course', id: 'web-101' };
const exercise = { kind: 'exercise', id: 'x1' };
const lesson = { kind: 'lesson', id: 'l1' };

describe('competency: seed frameworks', () => {
  it('ships consistent ECSF, NICE, crosswalk and starter bundles', () => {
    let t = emptyTenant();
    for (const f of SEED_FRAMEWORKS) t = importBundle(t, f, { actor: 'x', time: 't' });
    expect(integrityErrors(t)).toEqual([]);
    expect(ecsfFramework.values).toHaveLength(12);
    const nice = niceFramework.values ?? [];
    expect(nice.filter((v) => !v.parent)).toHaveLength(5);
    expect(nice.filter((v) => v.parent)).toHaveLength(42);
    expect(new Set(nice.map((v) => v.id)).size).toBe(nice.length);
    expect(ecsfNiceMapping.mappings?.length).toBeGreaterThan(12);
    expect(starterSkills.competencies?.length).toBeGreaterThan(15);
    expect(Object.values(t.values).every((v) => v.source)).toBe(true);
  });

  it('ships the ECSF key knowledge and skills once each, by aptitude, in both languages', () => {
    const items = ecsfSkills.competencies ?? [];
    expect(items).toHaveLength(149);
    expect(new Set(items.map((c) => c.id)).size).toBe(items.length);
    expect(new Set(items.map((c) => c.name)).size).toBe(items.length);
    const of = (a: 'knowledge' | 'know-how' | 'soft') =>
      items.filter((c) => c.tags?.includes(aptitudeId(a))).length;
    expect([of('knowledge'), of('know-how'), of('soft')]).toEqual([67, 66, 16]);
    for (const c of items) {
      expect(c.id.length).toBeLessThanOrEqual(80);
      expect(c.translations?.fr?.name).toBeTruthy();
      expect(c.tags?.filter((t) => t.startsWith('ecsf.')).length).toBeGreaterThan(0);
    }
    // An item shared by profiles is tagged with each of them.
    const report = items.find(
      (c) => c.name === 'Communicate, present and report to relevant stakeholders',
    );
    expect(report?.tags).toHaveLength(9);
    expect(report?.tags).toContain(ecsfProfileId('pentester'));
    expect(items.some((c) => c.name.includes('risk- informed'))).toBe(false);
    expect(ecsfSkills.license).toContain('CC BY 4.0');
  });

  it('arranges the ECSF items in a tree whose links only recommend an order', () => {
    let t = emptyTenant();
    for (const f of SEED_FRAMEWORKS) t = importBundle(t, f, { actor: 'x', time: 't' });
    const items = Object.values(t.competencies).filter((c) => c.source === 'ecsf-skills');
    expect(items.filter((c) => !c.parent)).toHaveLength(13);
    expect(items.every((c) => !c.requires)).toBe(true);
    const byName = (name: string) => items.find((c) => c.name.startsWith(name))!;
    const hacking = byName('Conduct ethical hacking');
    expect(t.competencies[hacking.parent!]?.name).toBe('Identify and exploit vulnerabilities');
    expect(hacking.buildsOn?.map((id) => t.competencies[id]?.name)).toEqual([
      'Understand, practice and adhere to ethical requirements and standards',
    ]);
    // Every item reaches a root through its foundations, without loops.
    const depth = (id: string, seen = new Set<string>()): number => {
      const c = t.competencies[id]!;
      expect(seen.has(id)).toBe(false);
      const next = foundationsOf(c);
      return next.length ? 1 + Math.max(...next.map((n) => depth(n, new Set([...seen, id])))) : 0;
    };
    expect(Math.max(...items.map((c) => depth(c.id)))).toBeGreaterThanOrEqual(6);
  });

  it('links the starter skills to what they build on, and locks none of them', () => {
    const skills = starterSkills.competencies ?? [];
    const of = (id: string) => skills.find((c) => c.id === id)!;
    expect(of('threat-intel').buildsOn).toEqual(['osint', 'log-analysis']);
    expect(of('architecture')).toMatchObject({ parent: 'threat-modelling' });
    // Foundations stay foundations: they build on nothing
    const roots = skills.filter((c) => !c.parent && !c.buildsOn).map((c) => c.id);
    expect(roots.sort()).toEqual([
      'compliance',
      'cryptography',
      'linux',
      'networking',
      'osint',
      'risk-management',
      'teaching',
      'threat-modelling',
    ]);
    expect(of('exploitation')).toMatchObject({ parent: 'recon', buildsOn: ['linux', 'windows'] });
    // The former locks are cleared on update; the others keep an organisation's own
    expect(skills.filter((c) => c.requires === null).map((c) => c.id)).toEqual([
      'recon',
      'exploitation',
      'incident-handling',
      'architecture',
      'leadership',
    ]);
    expect(skills.filter((c) => c.requires)).toEqual([]);
  });

  it('refuses unknown or circular recommended orders', () => {
    let t = emptyTenant();
    t = saveCompetency(t, { id: 'a', name: 'A' });
    t = saveCompetency(t, { id: 'b', name: 'B', buildsOn: ['a', 'a'] });
    expect(t.competencies.b?.buildsOn).toEqual(['a']);
    expect(integrityErrors(t)).toEqual([]);
    expect(integrityErrors(saveCompetency(t, { id: 'a', name: 'A', parent: 'b' }))).toContain(
      'b: recommended order cycle',
    );
    expect(integrityErrors(saveCompetency(t, { id: 'c', name: 'C', buildsOn: ['x'] }))).toEqual([
      'c: builds on unknown x',
    ]);
    // null clears the links
    expect(
      saveCompetency(t, { id: 'b', name: 'B', buildsOn: null }).competencies.b,
    ).not.toHaveProperty('buildsOn');
  });

  it('lists job profiles and splits their competencies by aptitude type', async () => {
    const h = await seeded();
    const profiles = profilesOf(h.t());
    expect(profiles.map((g) => g.dimension.id)).toContain('ecsf');
    expect(profiles.find((g) => g.dimension.id === 'ecsf')?.values).toHaveLength(12);
    expect(profiles.some((g) => g.dimension.id === 'aptitude')).toBe(false);
    const groups = aptitudeGroups(h.t(), ecsfProfileId('pentester'));
    expect(groups.map((g) => [g.aptitude?.id, g.competencies.length])).toEqual([
      [aptitudeId('knowledge'), 12],
      [aptitudeId('know-how'), 9],
      [aptitudeId('soft'), 2],
      // Starter skills tagged with the profile have no aptitude type.
      [undefined, 4],
    ]);
    await h.run(
      d.save('olga', 'acme', { id: 'local', name: 'Local', tags: [ecsfProfileId('pentester')] }),
    );
    expect(
      aptitudeGroups(h.t(), ecsfProfileId('pentester'))
        .at(-1)
        ?.competencies.map((c) => c.id),
    ).toContain('local');
    expect(aptitudeGroups(h.t(), 'ghost')).toEqual([]);
  });

  it('keeps translations and falls back to the written text', async () => {
    const h = await seeded();
    const ciso = h.t().values[ecsfProfileId('ciso')]!;
    expect(localized(ciso, 'label', 'fr')).toBe(
      'Responsable de la sécurité des systèmes d’information (RSSI)',
    );
    expect(localized(ciso, 'label', 'en')).toBe('Chief Information Security Officer (CISO)');
    expect(localized(h.t().dimensions.aptitude!, 'name', 'fr')).toBe('Type d’aptitude');
    await h.run(
      d.save('olga', 'acme', {
        id: 'local',
        name: 'Local skill',
        translations: { fr: { name: '  Compétence locale ', description: ' ' } },
      }),
    );
    expect(h.t().competencies.local?.translations).toEqual({ fr: { name: 'Compétence locale' } });
    expect(localized(h.t().competencies.local!, 'description', 'fr')).toBe('');
    // Editing without translations keeps them.
    await h.run(d.save('olga', 'acme', { id: 'local', name: 'Local' }));
    expect(localized(h.t().competencies.local!, 'name', 'fr')).toBe('Compétence locale');
    for (const translations of [{ de: { name: 'x' } }, { fr: { title: 'x' } }, { fr: 'x' }, 'x']) {
      await expect(
        h.run(d.save('olga', 'acme', { id: 'bad', name: 'Bad', translations } as never)),
      ).rejects.toThrow();
    }
  });

  it('imports in dependency order, for managers only, and re-imports idempotently', async () => {
    const h = await setup();
    await expect(h.run(d.importFramework('olga', 'acme', starterSkills))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.run(d.importFramework('sara', 'acme', ecsfFramework))).rejects.toThrow(
      'Not allowed',
    );
    for (const f of SEED_FRAMEWORKS) await h.run(d.importFramework('tom', 'acme', f));
    const before = h.t();
    await h.run(d.importFramework('tom', 'acme', starterSkills));
    expect(Object.keys(h.t().competencies)).toEqual(Object.keys(before.competencies));
    expect(Object.keys(h.t().frameworks)).toEqual([
      'ecsf',
      'ecsf-skills',
      'nice',
      'ecsf-nice',
      'starter',
    ]);
    expect(h.t().frameworks.starter).toMatchObject({ importedBy: 'tom', version: '2026.4' });
    // Another organisation starts empty.
    expect(tenantOf(h.s(), 'other').competencies).toEqual({});
  });

  it('rejects malformed or inconsistent bundles', async () => {
    const h = await setup();
    await expect(
      h.run(
        d.importFramework('olga', 'acme', { ...ecsfFramework, values: [{ id: 'v' }] } as never),
      ),
    ).rejects.toThrow('values[0]: dimension is required');
    await expect(
      h.run(
        d.importFramework('olga', 'acme', {
          id: 'bad',
          name: 'Bad',
          version: '1',
          values: [{ id: 'v', dimension: 'ghost', label: 'V' }],
        }),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        d.importFramework('olga', 'acme', {
          id: 'bad',
          name: 'Bad',
          version: '1',
          mappings: 3,
        } as never),
      ),
    ).rejects.toThrow('mappings must be a list');
  });
});

describe('competency: editing the framework', () => {
  it('keeps tags, parents and requirements consistent', async () => {
    const h = await seeded();
    await h.run(d.saveDimension('tom', 'acme', { id: 'tooling', name: 'Tooling' }));
    await h.run(
      d.saveValue('tom', 'acme', { id: 'tool.burp', dimension: 'tooling', label: 'Burp' }),
    );
    await h.run(
      d.save('tom', 'acme', {
        id: 'burp-mastery',
        name: 'Burp mastery',
        parent: 'web-testing',
        tags: ['tool.burp'],
        levels: 2,
        thresholds: [5, 20],
        requires: { kind: 'competency', ref: 'web-testing' },
      }),
    );
    expect(h.t().competencies['burp-mastery']).toMatchObject({
      parent: 'web-testing',
      tags: ['tool.burp'],
      thresholds: [5, 20],
      archived: false,
    });
    // Updates keep what they do not mention.
    await h.run(d.save('tom', 'acme', { id: 'burp-mastery', name: 'Burp Suite mastery' }));
    expect(h.t().competencies['burp-mastery']).toMatchObject({
      name: 'Burp Suite mastery',
      thresholds: [5, 20],
      parent: 'web-testing',
    });

    const refused = [
      d.save('tom', 'acme', { id: 'x', name: 'X', tags: ['ghost'] }),
      d.save('tom', 'acme', { id: 'web-testing', name: 'Web', parent: 'burp-mastery' }),
      d.save('tom', 'acme', {
        id: 'web-testing',
        name: 'Web',
        requires: { kind: 'competency', ref: 'burp-mastery' },
      }),
      d.save('sara', 'acme', { id: 'x', name: 'X' }),
      d.saveValue('tom', 'acme', { id: 'v', dimension: 'ghost', label: 'V' }),
      d.saveValue('tom', 'acme', {
        id: 'v',
        dimension: 'tooling',
        label: 'V',
        parent: 'domain.web',
      }),
      d.saveMapping('tom', 'acme', {
        id: 'm',
        from: { kind: 'competency', id: 'linux' },
        to: { kind: 'competency', id: 'linux' },
        relation: 'related',
      }),
      d.removeValue('tom', 'acme', 'ghost'),
    ];
    for (const draft of refused) await expect(h.run(draft)).rejects.toThrow('Not allowed');
    await expect(
      h.run(d.save('tom', 'acme', { id: 'x', name: 'X', levels: 2, thresholds: [5] })),
    ).rejects.toThrow('thresholds must be ascending');
    await expect(
      h.run(
        d.saveMapping('tom', 'acme', {
          id: 'm',
          from: { kind: 'competency', id: 'linux' },
          to: { kind: 'competency', id: 'windows' },
          relation: 'cousin' as never,
        }),
      ),
    ).rejects.toThrow('unknown relation');

    await h.run(
      d.saveMapping('tom', 'acme', {
        id: 'm1',
        from: { kind: 'value', id: 'tool.burp' },
        to: { kind: 'competency', id: 'web-testing' },
        relation: 'narrower',
        note: 'Tool used for it',
      }),
    );
    expect(h.t().mappings.m1).toMatchObject({ relation: 'narrower', note: 'Tool used for it' });
    await h.run(d.removeMapping('tom', 'acme', 'm1'));
    expect(h.t().mappings.m1).toBeUndefined();
  });

  it('cascades removals and moves children up', async () => {
    const h = await seeded();
    expect(h.t().values['nice.incident-response']?.parent).toBe('nice.pd');
    await h.run(d.removeValue('olga', 'acme', 'nice.pd'));
    expect(h.t().values['nice.incident-response']?.parent).toBeUndefined();
    await h.run(d.removeValue('olga', 'acme', 'nice.incident-response'));
    expect(h.t().competencies['incident-handling']?.tags).not.toContain('nice.incident-response');
    expect(Object.values(h.t().mappings).some((m) => m.to.id === 'nice.incident-response')).toBe(
      false,
    );

    await h.run(d.removeDimension('olga', 'acme', 'ecsf'));
    expect(Object.values(h.t().values).some((v) => v.dimension === 'ecsf')).toBe(false);
    expect(h.t().dimensions.ecsf).toBeUndefined();
    expect(Object.values(h.t().mappings).some((m) => m.from.id.startsWith('ecsf.'))).toBe(false);
    expect(integrityErrors(h.t())).toEqual([]);
  });

  it('archives and restores competencies', async () => {
    const h = await seeded();
    await h.run(d.archive('tom', 'acme', 'osint'));
    expect(h.t().competencies.osint?.archived).toBe(true);
    await expect(h.run(d.archive('tom', 'acme', 'osint'))).rejects.toThrow('Not allowed');
    await expect(h.run(d.grant('tom', 'acme', 'osint', 'sara', { level: 1 }))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(d.restore('tom', 'acme', 'osint'));
    expect(h.t().competencies.osint?.archived).toBe(false);
    await expect(h.run(d.restore('tom', 'acme', 'osint'))).rejects.toThrow('Not allowed');
  });
});

describe('competency: levels', () => {
  it('derives levels from grants and aptitude points', async () => {
    const h = await seeded();
    expect(defaultThresholds(3)).toEqual([10, 30, 60]);
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { points: 15, note: 'Lab 1' }));
    expect(levelInfo(h.s(), 'acme', 'sara', 'networking')).toMatchObject({
      level: 1,
      points: 15,
      nextAt: 30,
      locked: false,
    });
    await h.run(d.grant('tina', 'acme', 'networking', 'sara', { level: 3 }));
    expect(levelOf(h.s(), 'acme', 'sara', 'networking')).toBe(3);
    expect(standingOf(h.s(), 'acme', 'sara', 'networking').evidence).toMatchObject([
      { kind: 'grant', by: 'tom', points: 15, note: 'Lab 1', source: 'user' },
      { kind: 'grant', by: 'tina', level: 3 },
    ]);

    const refused = [
      d.grant('sara', 'acme', 'networking', 'sam', { level: 1 }), // students do not review
      d.grant('tom', 'acme', 'networking', 'tom', { level: 1 }), // not to oneself
      d.grant('tom', 'acme', 'networking', 'eve', { level: 1 }), // not a member
      d.grant('tom', 'acme', 'networking', 'sara', { level: 6 }), // above max level
      d.grant('tom', 'acme', 'ghost', 'sara', { level: 1 }),
      d.revoke('sara', 'acme', 'networking', 'sam'),
    ];
    for (const draft of refused) await expect(h.run(draft)).rejects.toThrow('Not allowed');
    await expect(h.run(d.grant('tom', 'acme', 'networking', 'sara', {}))).rejects.toThrow(
      'a grant gives a level or points',
    );
    await expect(
      h.run({
        ...d.grant('tom', 'acme', 'networking', 'sara', { points: 1 }),
        type: 'competency.points.adjusted',
      }),
    ).rejects.toThrow('Not allowed');

    await h.run(d.revoke('olga', 'acme', 'networking', 'sara', 'Cheated on the lab'));
    expect(levelInfo(h.s(), 'acme', 'sara', 'networking')).toMatchObject({ level: 0, points: 0 });
    expect(standingOf(h.s(), 'acme', 'sara', 'networking').evidence).toHaveLength(3);
    expect(levelInfo(h.s(), 'acme', 'sara', 'ghost')).toMatchObject({ level: 0, levels: 0 });
  });

  it('drops the old starter locks on update, keeping an organisation’s own', async () => {
    const h = await seeded();
    const networking = { kind: 'competency' as const, ref: 'networking', min: 1 };
    // A lock version 2026.3 set, and one the organisation added
    await h.run(
      d.save('olga', 'acme', { id: 'recon', name: 'Reconnaissance', requires: networking }),
    );
    await h.run(
      d.save('olga', 'acme', { id: 'web-testing', name: 'Web testing', requires: networking }),
    );
    await h.run(d.importFramework('olga', 'acme', starterSkills));
    expect(h.t().competencies.recon?.requires).toBeUndefined();
    expect(h.t().competencies.recon?.buildsOn).toBeUndefined();
    expect(h.t().competencies['web-testing']?.requires).toEqual(networking);
  });

  it('locks a competency until its prerequisites are met', async () => {
    const h = await seeded();
    // The starter skills lock nothing; an organisation adds its own locks
    const lock = (id: string, name: string, requires: RequirementExpr) =>
      h.run(d.save('olga', 'acme', { id, name, requires }));
    await lock('recon', 'Reconnaissance', { kind: 'competency', ref: 'networking', min: 1 });
    await lock('exploitation', 'Exploitation and privilege escalation', {
      all: [
        { kind: 'competency', ref: 'recon', min: 1 },
        { kind: 'competency', ref: 'linux', min: 1 },
      ],
    });
    await h.run(d.grant('tom', 'acme', 'exploitation', 'sara', { level: 2 }));
    expect(levelInfo(h.s(), 'acme', 'sara', 'exploitation')).toMatchObject({
      level: 0,
      earned: 2,
      locked: true,
      missing: [
        { kind: 'competency', ref: 'recon', min: 1 },
        { kind: 'competency', ref: 'linux', min: 1 },
      ],
    });
    await h.run(d.grant('tom', 'acme', 'linux', 'sara', { level: 1 }));
    await h.run(d.grant('tom', 'acme', 'recon', 'sara', { level: 1 }));
    // recon is itself locked behind networking
    expect(levelOf(h.s(), 'acme', 'sara', 'exploitation')).toBe(0);
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { level: 1 }));
    expect(levelOf(h.s(), 'acme', 'sara', 'exploitation')).toBe(2);
    expect(
      h
        .s()
        .progress(
          { kind: 'competency', ref: 'exploitation', min: 2 },
          { tenant: 'acme', user: 'sara' },
        ),
    ).toBe(2);
  });
});

describe('competency: content coverage', () => {
  it('counts the courses, paths and sessions that teach each skill', async () => {
    const h = await seeded();
    await withCourse(h);
    await h.run(d.align('tom', 'acme', course, 'web-testing', { level: 1, points: 0 }));
    // An exercise counts for its course, once
    await h.run(d.align('tom', 'acme', exercise, 'web-testing', { level: 0, points: 5 }));
    await h.run(d.align('tom', 'acme', exercise, 'recon', { level: 0, points: 12 }));
    await h.run(
      c.createPath('tom', 'acme', 'p1', {
        title: 'Pentest',
        classification: 'internal',
        courses: ['web-101'],
      }),
    );
    await h.run(
      d.align('tom', 'acme', { kind: 'path', id: 'p1' }, 'recon', { level: 1, points: 0 }),
    );
    const session = {
      title: 'Recon lab',
      groups: ['blue'],
      start: '2026-03-02T09:00:00.000Z',
      end: '2026-03-02T11:00:00.000Z',
      meeting: { kind: 'none' as const },
      focus: ['recon'],
    };
    await h.run(classroomDrafts.schedule('tom', 'acme', 's1', session));
    await h.run(classroomDrafts.schedule('tom', 'acme', 's2', session));
    await h.run(classroomDrafts.cancel('tom', 'acme', 's2'));

    const map = contentCoverage(h.s(), 'acme');
    expect(map.get('web-testing')).toEqual({
      courses: [{ id: 'web-101', title: 'Web', published: true }],
      paths: [],
      sessions: 0,
      reach: 1,
    });
    expect(map.get('recon')).toEqual({
      courses: [{ id: 'web-101', title: 'Web', published: true }],
      paths: [{ id: 'p1', title: 'Pentest' }],
      sessions: 1,
      reach: 1,
    });
    // Points from every aligned course add up to the level they reach
    const tops = tenantOf(h.s(), 'acme').competencies['web-testing']!.thresholds;
    await h.run(d.align('tom', 'acme', lesson, 'web-testing', { level: 0, points: tops[2]! }));
    expect(contentCoverage(h.s(), 'acme').get('web-testing')?.reach).toBe(3);
    expect(map.has('ghost')).toBe(false);

    // Archived content teaches nothing any more
    await h.run(c.archiveCourse('tom', 'acme', 'web-101'));
    await h.run(c.archivePath('tom', 'acme', 'p1'));
    expect(contentCoverage(h.s(), 'acme').get('recon')).toEqual({
      courses: [],
      paths: [],
      sessions: 1,
      reach: 0,
    });
  });
});

describe('competency: alignments', () => {
  it('grants competencies when aligned content is finished, once per learner', async () => {
    const h = await seeded();
    await withCourse(h);
    await h.run(d.align('tom', 'acme', course, 'web-testing', { level: 1, points: 0 }));
    await h.run(d.align('tom', 'acme', exercise, 'recon', { level: 0, points: 12 }));
    expect(alignmentsFor(h.s(), 'acme', course).map((a) => a.competency)).toEqual(['web-testing']);

    const refused = [
      d.align('tina', 'acme', course, 'recon', { level: 1, points: 0 }), // cannot edit the course
      d.align('tom', 'acme', course, 'recon', { level: 9, points: 0 }), // above max level
      d.align('tom', 'acme', course, 'ghost', { level: 1, points: 0 }),
      {
        ...d.align('tom', 'acme', course, 'recon', { level: 1, points: 0 }),
        object: { kind: 'alignment', id: 'x' },
      },
      d.unalign('tina', 'acme', course, 'web-testing'),
    ];
    for (const draft of refused) await expect(h.run(draft)).rejects.toThrow('Not allowed');
    await expect(
      h.run(d.align('tom', 'acme', course, 'recon', { level: 0, points: 0 })),
    ).rejects.toThrow('an alignment grants a level or points');

    await h.run(c.attempt('sara', 'acme', 'x1', { flag: 'FLAG{x}' }));
    await h.run(c.attempt('sara', 'acme', 'x1', { flag: 'FLAG{x}' }));
    expect(standingOf(h.s(), 'acme', 'sara', 'recon').points).toBe(12);
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    expect(levelOf(h.s(), 'acme', 'sara', 'web-testing')).toBe(1);

    const grants = h.derived('competency.granted');
    expect(grants.map((e) => [e.object.id, e.actor, e.payload])).toEqual([
      ['recon', 'sara', { user: 'sara', level: 0, points: 12, evidence: exercise }],
      ['web-testing', 'sara', { user: 'sara', level: 1, points: 0, evidence: course }],
    ]);
    expect(standingOf(h.s(), 'acme', 'sara', 'web-testing').evidence[0]).toMatchObject({
      source: 'rule',
      object: course,
    });
    expect(h.runtime.explain(grants[1]!.id).map((e) => e.type)).toContain(
      'catalog.course.completed',
    );

    // Archived competencies are skipped; removed alignments stop granting.
    await h.run(d.archive('tom', 'acme', 'web-testing'));
    expect(alignmentsFor(h.s(), 'acme', course)).toEqual([]);
    await h.run(d.unalign('olga', 'acme', exercise, 'recon'));
    expect(h.t().alignments).not.toHaveProperty('exercise:x1:recon');
  });

  it('lets content require a competency level', async () => {
    const h = await seeded();
    await withCourse(h);
    await h.run(
      c.updateCourse('tom', 'acme', 'web-101', {
        title: 'Web',
        requires: { kind: 'competency', ref: 'networking', min: 2 },
      }),
    );
    await expect(h.run(c.attempt('sara', 'acme', 'x1', { flag: 'FLAG{x}' }))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { points: 30 }));
    await h.run(c.attempt('sara', 'acme', 'x1', { flag: 'FLAG{x}' }));
    expect(h.runtime.log().at(-1)?.status).toBe('applied');
  });

  it('answers the rule queries', async () => {
    const h = await seeded();
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { level: 2 }));
    await h.run(d.grant('tom', 'acme', 'linux', 'sara', { level: 1 }));
    const q = (name: string, args: Record<string, unknown>) =>
      h.runtime.rules.query(name, h.s(), args);
    expect(q('competency.level', { tenant: 'acme', user: 'sara', competency: 'networking' })).toBe(
      2,
    );
    expect(q('competency.count', { tenant: 'acme', user: 'sara' })).toBe(2);
    expect(q('competency.count', { tenant: 'acme', user: 'sara', min: 2 })).toBe(1);
    expect(
      h.s().progress({ kind: 'competencies', ref: '', min: 2 }, { tenant: 'acme', user: 'sara' }),
    ).toBe(2);
  });
});
