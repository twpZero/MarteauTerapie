import { generateSymmetricKey, open, seal, type EventDraft, type PayloadVault } from '@/core';
import { tenancyDrafts } from '../tenancy';
import { acme } from '../testing/org';
import {
  badgeTally,
  coachedBy,
  coachingReaders,
  currentGrade,
  cyberTrainers,
  eligibleGrade,
  ghost,
  gradeChecks,
  gradeOf,
  gradeTitle,
  hoursOf,
  inProgramme,
  levelsOf,
  mayValidate,
  personalRecords,
  streakOf,
  pick,
  planTemplate,
  rankOf,
  recentWins,
  starProfile,
  trainerOf,
  trainersDrafts as d,
  trainersModule,
  trainersOf,
  type ObservationPayload,
  type TrainerFramework,
} from '.';

async function vault(): Promise<PayloadVault & { refs: string[] }> {
  const key = await generateSymmetricKey('k');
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

/** Olga runs the programme; Tom and Tina are trainers; Adam coaches Tom. */
async function setup() {
  const h = await acme([trainersModule]);
  const v = await vault();
  h.runtime.useVault(v);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(d.importFramework('olga', 'acme', cyberTrainers));
  await run(d.enrol('olga', 'acme', 'tom', ['adam']));
  await run(d.enrol('olga', 'acme', 'tina', []));
  const s = () => h.runtime.state;
  const tom = () => trainerOf(s(), 'acme', 'tom')!;
  return { ...h, run, s, tom, vault: v };
}

const seen = (
  skill: string,
  level: number,
  audience: string,
  date: string,
): ObservationPayload => ({
  skill,
  level,
  audience,
  date,
});

describe('trainers: framework', () => {
  it('ships a complete, valid framework in both languages', () => {
    const f = cyberTrainers;
    expect(f.skills).toHaveLength(16);
    expect(f.badges).toHaveLength(80);
    expect(f.grades.map((g) => g.level)).toEqual([1, 2, 3, 4, 5]);
    expect(f.themes.map((t) => t.id)).toEqual(['privilege', 'belts', 'army', 'aviation']);
    for (const s of f.skills) {
      // One micro-badge for each star, in order.
      expect(f.badges.filter((b) => b.skill === s.id).map((b) => b.target)).toEqual([
        1, 2, 3, 4, 5,
      ]);
      for (const l of s.levels) expect(l.en && l.fr).toBeTruthy();
    }
    for (const b of f.badges) {
      for (const k of ['title', 'step', 'keyPoints', 'why', 'evidence'] as const) {
        expect(b[k].en && b[k].fr).toBeTruthy();
      }
    }
    expect(pick(f.skills[0]!.title, 'fr')).toBe('Analyser le besoin et fixer des objectifs');
    expect(pick({ fr: 'seulement' }, 'en')).toBe('seulement');
    expect(pick(undefined, 'en')).toBe('');
  });

  it('is imported by the managers of the programme, and checked', async () => {
    const h = await acme([trainersModule]);
    await expect(
      h.runtime.dispatch(d.importFramework('tom', 'acme', cyberTrainers)),
    ).rejects.toThrow('Not allowed');
    const broken = {
      ...cyberTrainers,
      skills: cyberTrainers.skills.slice(1),
      grades: cyberTrainers.grades.slice(0, 4),
      themes: [{ ...cyberTrainers.themes[0]!, ranks: [] }],
    } as TrainerFramework;
    await expect(h.runtime.dispatch(d.importFramework('olga', 'acme', broken))).rejects.toThrow(
      /badge 1: skill.*5 grades.*theme 1/,
    );
    await expect(
      h.runtime.dispatch(d.importFramework('olga', 'acme', { id: 'x' } as never)),
    ).rejects.toThrow('version');
    await h.runtime.dispatch(d.importFramework('adam', 'acme', cyberTrainers));
    expect(trainersOf(h.runtime.state, 'acme').framework?.version).toBe('2027.2');

    // The rank theme must be one of the framework's
    await expect(
      h.runtime.dispatch(d.settings('adam', 'acme', { theme: 'pirates' })),
    ).rejects.toThrow('Not allowed');
    await h.runtime.dispatch(d.settings('adam', 'acme', { theme: 'belts' }));
    expect(trainersOf(h.runtime.state, 'acme').settings.theme).toBe('belts');
  });
});

describe('trainers: enrolment', () => {
  it('enrols members with coaches, who read their private records', async () => {
    const h = await setup();
    expect(coachingReaders(h.s(), 'acme', 'tom')).toEqual(['adam', 'olga', 'tom']);
    expect(coachingReaders(h.s(), 'acme', 'sara')).toEqual([]);
    expect(coachedBy(h.s(), 'acme', 'adam')).toEqual(['tina', 'tom']); // admins manage
    expect(coachedBy(h.s(), 'acme', 'tina')).toEqual(['tina']);
    expect(inProgramme(h.s(), 'acme', 'tina')).toBe(true);
    expect(inProgramme(h.s(), 'acme', 'sara')).toBe(false);
    expect(inProgramme(h.s(), 'acme', 'eve')).toBe(false);

    // Only managers enrol; coaches are other members; no double enrolment
    await expect(h.run(d.enrol('tom', 'acme', 'sara', []))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('olga', 'acme', 'sara', ['sara']))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('olga', 'acme', 'sara', ['eve']))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('olga', 'acme', 'tom', []))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('olga', 'acme', 'eve', []))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('olga', 'acme', 'sam', ['tom', 'tom']))).rejects.toThrow(
      'listed once',
    );

    // In the second year a peer coaches: Tina becomes Tom's coach
    await h.run(d.setCoaches('olga', 'acme', 'tom', ['tina']));
    expect(coachingReaders(h.s(), 'acme', 'tom')).toEqual(['adam', 'olga', 'tina', 'tom']);
    expect(coachedBy(h.s(), 'acme', 'tina')).toEqual(['tina', 'tom']);

    // Withdrawn trainers keep their history and can come back
    await h.run(d.awardBadge('tom', 'acme', 'tom', 'H1.1'));
    await h.run(d.withdraw('olga', 'acme', 'tom'));
    expect(h.tom().withdrawn).toBe(true);
    await expect(h.run(d.withdraw('olga', 'acme', 'tom'))).rejects.toThrow('Not allowed');
    await expect(h.run(d.setCoaches('olga', 'acme', 'tom', []))).rejects.toThrow('Not allowed');
    await h.run(d.enrol('olga', 'acme', 'tom', ['adam']));
    expect(h.tom()).toMatchObject({ withdrawn: false, coaches: ['adam'] });
    expect(h.tom().badges['H1.1']).toBeDefined();
  });

  it('lets trainers choose to show their rank and the feminine titles', async () => {
    const h = await setup();
    expect(h.tom().showRank).toBe(false);
    await h.run(d.profile('tom', 'acme', { showRank: true, feminine: false }));
    await h.run(d.profile('tina', 'acme', { showRank: true, feminine: true }));
    expect(h.tom().showRank).toBe(true);
    expect(trainerOf(h.s(), 'acme', 'tina')!.feminine).toBe(true);
    await expect(
      h.run(d.profile('sara', 'acme', { showRank: true, feminine: false })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run({ ...d.profile('tom', 'acme', { showRank: true, feminine: false }), payload: {} }),
    ).rejects.toThrow('showRank');
  });
});

describe('trainers: micro-badges and achievements', () => {
  it('updates an organisation from three badges per skill to one per star, keeping awards', async () => {
    const h = await acme([trainersModule]);
    h.runtime.useVault(await vault());
    const run = (draft: EventDraft) => h.runtime.dispatch(draft);
    const older = {
      ...cyberTrainers,
      version: '2027.1',
      badges: cyberTrainers.badges.filter((b) => Number(b.id.split('.')[1]) <= 3),
    };
    expect(older.badges).toHaveLength(48);
    await run(d.importFramework('olga', 'acme', older));
    await run(d.enrol('olga', 'acme', 'tom', []));
    await run(d.awardBadge('tom', 'acme', 'tom', 'H1.1'));
    await expect(run(d.awardBadge('tom', 'acme', 'tom', 'H3.4'))).rejects.toThrow('Not allowed');

    await run(d.importFramework('olga', 'acme', cyberTrainers));
    const tom = trainerOf(h.runtime.state, 'acme', 'tom')!;
    expect(tom.badges['H1.1']).toBeDefined();
    expect(badgeTally(cyberTrainers, tom)).toMatchObject({ earned: 1, total: 80 });
    await run(d.awardBadge('tom', 'acme', 'tom', 'H3.4'));
    expect(trainerOf(h.runtime.state, 'acme', 'tom')!.badges['H3.4']).toBeDefined();
  });

  it('follows who confirms each kind of badge', async () => {
    const h = await setup();
    // H1.1 is checked on the work: the trainer claims it with the evidence
    await h.run(d.awardBadge('tom', 'acme', 'tom', 'H1.1', 'Module sheet v2'));
    expect(h.tom().badges['H1.1']).toMatchObject({ by: 'tom', note: 'Module sheet v2' });
    await expect(h.run(d.awardBadge('tom', 'acme', 'tom', 'H1.1'))).rejects.toThrow('Not allowed');

    // H2.1 is confirmed by a peer: not by Tom, by Tina (another trainer) or a coach
    await expect(h.run(d.awardBadge('tom', 'acme', 'tom', 'H2.1'))).rejects.toThrow('Not allowed');
    await expect(h.run(d.awardBadge('sara', 'acme', 'tom', 'H2.1'))).rejects.toThrow('Not allowed');
    await h.run(d.awardBadge('tina', 'acme', 'tom', 'H2.1'));

    // H1.2 needs the coach or a manager, not a peer
    await expect(h.run(d.awardBadge('tina', 'acme', 'tom', 'H1.2'))).rejects.toThrow('Not allowed');
    await h.run(d.awardBadge('adam', 'acme', 'tom', 'H1.2'));
    await expect(h.run(d.awardBadge('adam', 'acme', 'tom', 'H9.9'))).rejects.toThrow('Not allowed');
    expect(mayValidate(h.s(), 'acme', 'olga', 'tom', 'coach')).toBe(true);
    expect(mayValidate(h.s(), 'acme', 'tom', 'sara', 'auto')).toBe(false);

    const tally = badgeTally(cyberTrainers, h.tom());
    expect(tally).toMatchObject({ earned: 3, total: 80 });
    expect(tally.bySkill.H1).toEqual({ earned: 2, total: 5 });

    // A coach can take a badge back; a peer cannot
    await expect(h.run(d.revoke('tina', 'acme', 'tom', 'badge', 'H2.1'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(d.revoke('adam', 'acme', 'tom', 'badge', 'H2.1', 'Wrong module'));
    expect(h.tom().badges['H2.1']).toBeUndefined();
    await expect(h.run(d.revoke('adam', 'acme', 'tom', 'badge', 'H2.1'))).rejects.toThrow(
      'Not allowed',
    );
  });

  it('awards achievements from the coach, announced with the other wins', async () => {
    const h = await setup();
    await expect(h.run(d.awardAchievement('tom', 'acme', 'tom', 'failover'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.run(d.awardAchievement('adam', 'acme', 'tom', 'nope'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(d.awardAchievement('adam', 'acme', 'tom', 'failover', 'Lab down, plan B held'));
    await expect(h.run(d.awardAchievement('adam', 'acme', 'tom', 'failover'))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(d.awardBadge('tina', 'acme', 'tina', 'H1.1'));
    await h.run(d.awardGrade('adam', 'acme', 'tom', 1));
    const wins = recentWins(Object.values(trainersOf(h.s(), 'acme').trainers), '2000-01-01');
    expect(wins.map((w) => w.kind).sort()).toEqual(['achievement', 'badge', 'grade']);
    expect(recentWins(Object.values(trainersOf(h.s(), 'acme').trainers), '2999-01-01')).toEqual([]);
    await h.run(d.revoke('olga', 'acme', 'tom', 'achievement', 'failover'));
    expect(h.tom().achievements).toEqual({});
  });
});

describe('trainers: stars and grades', () => {
  it('counts a star after three observed sessions, two audiences from three stars', async () => {
    const h = await setup();
    const observe = (o: ObservationPayload, by = 'adam') => h.run(d.observe(by, 'acme', 'tom', o));
    await observe(seen('H3', 2, 'dev', '2027-01-10'));
    await observe(seen('H3', 3, 'dev', '2027-01-17'));
    // Tom's own review is kept but does not count
    await observe(seen('H3', 3, 'dev', '2027-01-18'), 'tom');
    expect(starProfile(cyberTrainers, h.tom()).H3).toMatchObject({
      level: 0,
      next: { level: 1, sessions: 2, audiences: 1, needAudiences: 1 },
    });
    await observe(seen('H3', 3, 'dev', '2027-01-24'));
    let h3 = starProfile(cyberTrainers, h.tom()).H3!;
    expect(h3.level).toBe(2);
    expect(h3.reached.slice(0, 2)).toEqual(['2027-01-24', '2027-01-24']);
    expect(h3.next).toEqual({ level: 3, sessions: 2, audiences: 1, needAudiences: 2 });

    // A third star needs a second audience
    await observe(seen('H3', 3, 'dev', '2027-02-01'));
    expect(starProfile(cyberTrainers, h.tom()).H3!.level).toBe(2);
    await observe(seen('H3', 4, 'PO', '2027-02-08'));
    h3 = starProfile(cyberTrainers, h.tom()).H3!;
    expect(h3.level).toBe(3);
    expect(h3.reached[2]).toBe('2027-02-08');
    expect(h3.assessed).toBe(false);

    // Peers and learners cannot rate; levels stay within five stars
    await expect(observe(seen('H3', 3, 'dev', '2027-02-09'), 'tina')).rejects.toThrow(
      'Not allowed',
    );
    await expect(observe(seen('H3', 6, 'dev', '2027-02-09'))).rejects.toThrow('level');
    await expect(observe({ ...seen('H3', 1, '', '2027-02-09') })).rejects.toThrow('audience');
    expect(h.vault.refs).toContain('coaching:tom');
  });

  it('starts from an assessment, and tells which grade the stars reach', async () => {
    const h = await setup();
    const skills = cyberTrainers.skills.map((s) => s.id);
    const all = (n: number) => Object.fromEntries(skills.map((s) => [s, n]));
    await expect(h.run(d.assess('tom', 'acme', 'tom', { stars: all(5) }))).rejects.toThrow(
      'Not allowed',
    );
    await h.run(
      d.assess('adam', 'acme', 'tom', {
        stars: { ...all(2), H2: 3, H3: 3, S1: 3, S4: 3 },
        priorTeaching: 400,
        priorDeliberate: 10,
      }),
    );
    const profile = starProfile(cyberTrainers, h.tom());
    expect(profile.H2).toMatchObject({ level: 3, assessed: true });
    const levels = levelsOf(profile);
    expect(eligibleGrade(cyberTrainers, levels)).toBe(2);
    expect(eligibleGrade(cyberTrainers, all(0))).toBe(0);
    expect(eligibleGrade(cyberTrainers, { ...all(1), H2: 2, H3: 2 })).toBe(0);
    expect(eligibleGrade(cyberTrainers, { ...all(1), H2: 2, H3: 2, S1: 2 })).toBe(1);
    expect(
      eligibleGrade(cyberTrainers, {
        ...all(4),
        ...Object.fromEntries(skills.slice(0, 9).map((s) => [s, 5])),
      }),
    ).toBe(5);

    const grade4 = gradeOf(cyberTrainers, 4)!;
    expect(gradeChecks(grade4.rule, levels, skills)).toEqual([
      { kind: 'floor', level: 3, have: 4, need: 16, ok: false },
      { kind: 'atLeast', level: 4, have: 0, need: 8, ok: false },
      { kind: 'atLeast', level: 5, have: 0, need: 2, ok: false },
    ]);
    expect(gradeChecks(gradeOf(cyberTrainers, 1)!.rule, all(1), skills).at(-1)).toEqual({
      kind: 'skills',
      level: 2,
      missing: ['H2', 'H3', 'S1'],
      ok: false,
    });
    expect(hoursOf(h.tom())).toMatchObject({ teaching: 400, deliberate: 10, weeks: 0 });
  });

  it('awards grades after the exam, shown as a rank of the theme', async () => {
    const h = await setup();
    expect(currentGrade(h.tom())).toBe(0);
    expect(rankOf(cyberTrainers, undefined, 0)).toBeUndefined();
    await expect(h.run(d.awardGrade('tom', 'acme', 'tom', 2))).rejects.toThrow('Not allowed');
    await expect(h.run(d.awardGrade('adam', 'acme', 'tom', 6))).rejects.toThrow('grade');
    await h.run(d.awardGrade('adam', 'acme', 'tom', 2, 'Two sessions observed'));
    expect(currentGrade(h.tom())).toBe(2);
    expect(pick(rankOf(cyberTrainers, undefined, 2)!.name, 'en')).toBe('Power User');
    expect(pick(rankOf(cyberTrainers, 'belts', 2)!.name, 'fr')).toBe('Ceinture verte');
    expect(rankOf(cyberTrainers, 'privilege', 5)).toMatchObject({ accent: '#c9a227' });
    const grade = gradeOf(cyberTrainers, 3);
    expect(gradeTitle(grade, true, 'fr')).toBe('Formatrice confirmée');
    expect(gradeTitle(grade, false, 'fr')).toBe('Formateur confirmé');
    expect(gradeTitle(grade, true, 'en')).toBe('Experienced trainer');
    expect(gradeTitle(undefined, false, 'en')).toBe('');
  });
});

describe('trainers: logbook, plan and seasons', () => {
  it('keeps the weeks logged before flight records, with personal records', async () => {
    const h = await setup();
    await h.run(
      d.log('tom', 'acme', {
        week: '2027-01-04',
        teaching: 12,
        deliberate: 2,
        skill: 'S1',
        actionPoint: 'Pause before key ideas',
        evidence: ['https://video.example/clip-1'],
        measures: { talkShare: 55, checks: 2 },
      }),
    );
    await h.run(
      d.log('tom', 'acme', {
        week: '2027-01-11',
        teaching: 10,
        deliberate: 2.5,
        measures: { talkShare: 42, checks: 3, retention: 70 },
      }),
    );
    // Writing the same week again replaced it
    await h.run(
      d.log('tom', 'acme', {
        week: '2027-01-11',
        teaching: 11,
        deliberate: 2,
        measures: { talkShare: 60, checks: 3, retention: 70 },
      }),
    );
    expect(Object.keys(h.tom().log)).toEqual(['2027-01-04', '2027-01-11']);
    expect(hoursOf(h.tom())).toEqual({
      teaching: 23,
      prior: 0,
      sessions: 0,
      elsewhere: 23,
      deliberate: 4,
      weeks: 2,
      recentDeliberate: 2,
    });
    // A whole week may already hold its platform sessions: it counts for the larger figure
    expect(hoursOf(h.tom(), { '2027-01-04': 5, '2027-01-11': 15 })).toMatchObject({
      teaching: 27,
      sessions: 20,
      elsewhere: 7,
    });
    expect(personalRecords(h.tom())).toEqual([
      {
        measure: 'talkShare',
        best: 55,
        bestOn: '2027-01-04',
        latest: 60,
        latestOn: '2027-01-11',
      },
      { measure: 'checks', best: 3, bestOn: '2027-01-11', latest: 3, latestOn: '2027-01-11' },
      {
        measure: 'retention',
        best: 70,
        bestOn: '2027-01-11',
        latest: 70,
        latestOn: '2027-01-11',
      },
    ]);

    // Only Tom writes his logbook, one Monday at a time, with https evidence
    await expect(
      h.run({
        ...d.log('adam', 'acme', { week: '2027-01-18', teaching: 1, deliberate: 0 }),
        object: { kind: 'trainer', id: 'tom' },
      }),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(d.log('tom', 'acme', { week: '2027-01-19', teaching: 1, deliberate: 0 })),
    ).rejects.toThrow('Monday');
    await expect(
      h.run(
        d.log('tom', 'acme', {
          week: '2027-01-18',
          teaching: 1,
          deliberate: 0,
          evidence: ['http://plain.example'],
          measures: { talkShare: 140 },
        }),
      ),
    ).rejects.toThrow(/evidence.*talkShare/);
    await expect(
      h.run(d.log('sara', 'acme', { week: '2027-01-18', teaching: 1, deliberate: 0 })),
    ).rejects.toThrow('Not allowed');
  });

  it('adds flight records to the logbook, and counts platform sessions on their own', async () => {
    const h = await setup();
    await h.run(
      d.log('tom', 'acme', { week: '2027-01-04', teaching: 6, deliberate: 1, skill: 'S1' }),
    );
    const first = await h.run(
      d.flight('tom', 'acme', {
        date: '2027-01-12',
        teaching: 3,
        deliberate: 1,
        actionPoint: 'Pause before key ideas',
        measures: { talkShare: 50 },
      }),
    );
    // A second record the same week adds to the first
    await h.run(
      d.flight('tom', 'acme', {
        date: '2027-01-14',
        teaching: 0,
        deliberate: 1.5,
        session: 's1',
        measures: { talkShare: 40 },
      }),
    );
    expect(h.tom().flights.map((f) => [f.date, f.week])).toEqual([
      ['2027-01-12', '2027-01-11'],
      ['2027-01-14', '2027-01-11'],
    ]);
    // Platform sessions: 4 h the week of 4 January (within the 6 h kept), 8 h the next
    const hours = hoursOf(h.tom(), { '2027-01-04': 4, '2027-01-11': 8 });
    expect(hours).toEqual({
      teaching: 12 + 2 + 3,
      prior: 0,
      sessions: 12,
      elsewhere: 5,
      deliberate: 3.5,
      weeks: 2,
      recentDeliberate: 1.75,
    });
    expect(streakOf(h.tom(), '2027-01-18')).toBe(2);
    expect(streakOf(h.tom(), '2027-01-25')).toBe(0);
    expect(personalRecords(h.tom())[0]).toMatchObject({ best: 40, latestOn: '2027-01-14' });

    // Tom takes a record back; nobody else can
    await expect(
      h.run({
        ...d.removeFlight('adam', 'acme', first.id),
        object: { kind: 'trainer', id: 'tom' },
      }),
    ).rejects.toThrow('Not allowed');
    await h.run(d.removeFlight('tom', 'acme', first.id));
    expect(h.tom().flights.map((f) => f.date)).toEqual(['2027-01-14']);
    await expect(
      h.run(d.flight('sara', 'acme', { date: '2027-01-14', teaching: 1, deliberate: 0 })),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        d.flight('tom', 'acme', {
          date: 'soon',
          teaching: 25,
          deliberate: -1,
          session: 'bad id!',
          evidence: ['http://plain.example'],
        }),
      ),
    ).rejects.toThrow(/date.*teaching.*deliberate.*session.*evidence/);
  });

  it('races against the plan’s ghost', async () => {
    const h = await setup();
    expect(planTemplate(2027, 1)).toEqual([
      { id: 'grade-2', kind: 'grade', grade: 2, due: '2027-12-15' },
      { id: 'grade-3', kind: 'grade', grade: 3, due: '2028-12-15' },
      { id: 'grade-4', kind: 'grade', grade: 4, due: '2029-12-15' },
    ]);
    expect(planTemplate(2027, 4).map((t) => t.id)).toEqual(['grade-5']);
    await h.run(
      d.plan('adam', 'acme', 'tom', {
        targets: [
          { id: 's1', kind: 'star', skill: 'S1', level: 1, due: '2027-03-31' },
          ...planTemplate(2027, 0),
        ],
      }),
    );
    await expect(h.run(d.plan('tina', 'acme', 'tom', { targets: [] }))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.run(d.plan('tom', 'acme', 'tom', { targets: [{ id: 'x', kind: 'nope' } as never] })),
    ).rejects.toThrow('kind');
    for (const date of ['2027-01-10', '2027-01-17', '2027-01-24']) {
      await h.run(d.observe('adam', 'acme', 'tom', seen('S1', 1, 'dev', date)));
    }
    const now = new Date('2028-01-10T12:00:00Z');
    const status = ghost(h.tom(), starProfile(cyberTrainers, h.tom()), now);
    expect(status.map((g) => g.state)).toEqual(['done', 'late', 'open', 'open']);
    expect(status[0]).toMatchObject({ on: '2027-01-24', lead: 66 });
    expect(status[1]).toMatchObject({ days: 26 });
    expect(status[2]).toMatchObject({ days: 340 });
  });

  it('runs team seasons: everyone wins or loses together', async () => {
    const h = await setup();
    const season = {
      title: 'Q1: three checks',
      start: '2027-01-01',
      end: '2027-03-31',
      goal: 'Sessions with three planned checks',
      target: 90,
      unit: '%',
    };
    await expect(h.run(d.season('tom', 'acme', 'q1', season))).rejects.toThrow('Not allowed');
    await expect(
      h.run(d.season('olga', 'acme', 'q1', { ...season, end: '2026-12-01' })),
    ).rejects.toThrow('ends after');
    await h.run(d.season('olga', 'acme', 'q1', season));
    await h.run(d.progress('adam', 'acme', 'q1', 40)); // a coach
    expect(trainersOf(h.s(), 'acme').seasons.q1).toMatchObject({ progress: 40, target: 90 });
    await h.run(d.season('olga', 'acme', 'q1', { ...season, target: 85 }));
    expect(trainersOf(h.s(), 'acme').seasons.q1).toMatchObject({ progress: 40, target: 85 });
    await expect(h.run(d.progress('tom', 'acme', 'q1', 50))).rejects.toThrow('Not allowed');
    await expect(h.run(d.progress('olga', 'acme', 'q9', 50))).rejects.toThrow('Not allowed');
    await expect(h.run(d.progress('olga', 'acme', 'q1', -1))).rejects.toThrow('value');
  });

  it('drops a trainer from the programme when they leave the organisation', async () => {
    const h = await setup();
    await h.run(tenancyDrafts.remove('olga', 'acme', 'adam'));
    expect(coachingReaders(h.s(), 'acme', 'tom')).toEqual(['olga', 'tom']);
    await expect(h.run(d.awardGrade('adam', 'acme', 'tom', 1))).rejects.toThrow('Not allowed');
  });

  it('refuses malformed records', async () => {
    const h = await setup();
    const fails = (draft: EventDraft, message: RegExp) =>
      expect(h.run(draft)).rejects.toThrow(message);
    await fails(
      d.observe('adam', 'acme', 'tom', {
        ...seen('H1', 1, 'dev', 'yesterday'),
        evidence: 'ftp://x',
        actionPoint: 'x'.repeat(501),
        note: 'x'.repeat(2001),
      }),
      /date.*evidence.*action point.*note/,
    );
    await fails(
      d.assess('adam', 'acme', 'tom', { stars: { H1: 9 }, priorTeaching: -1, priorDeliberate: -1 }),
      /stars.*priorTeaching.*priorDeliberate/,
    );
    await fails(d.assess('adam', 'acme', 'tom', { stars: null as never }), /stars/);
    await fails(
      d.log('tom', 'acme', {
        week: '2027-01-04',
        teaching: 100,
        deliberate: -1,
        skill: 'bad id!',
        actionPoint: 'x'.repeat(501),
        measures: { checks: 1.5, retention: 101, extra: 1 } as never,
        note: 'x'.repeat(2001),
      }),
      /teaching.*deliberate.*skill.*action point.*measures.*note/,
    );
    await fails(
      d.log('tom', 'acme', {
        week: '2027-01-04',
        teaching: 1,
        deliberate: 1,
        measures: { checks: 1.5, retention: 101 },
      }),
      /retention.*checks/,
    );
    await fails(
      d.plan('adam', 'acme', 'tom', {
        targets: [
          { id: 'a', kind: 'grade', grade: 9, due: 'soon' },
          { id: 'a', kind: 'star', skill: 'H1', level: 0, due: '2027-01-01' },
        ],
      }),
      /target 1: due date.*target 1: grade.*target 2: id.*target 2: skill and level/,
    );
    await fails(d.plan('adam', 'acme', 'tom', { targets: 'none' as never }), /targets/);
    await fails(
      d.season('olga', 'acme', 's', {
        title: '',
        goal: '',
        unit: 'x'.repeat(31),
        start: 'x',
        end: 'y',
        target: 0,
      }),
      /title.*goal.*unit.*start and end.*target/,
    );
    await fails(d.awardBadge('tina', 'acme', 'tom', 'bad id!', 'x'.repeat(1001)), /badge.*note/);
    await fails(d.awardAchievement('adam', 'acme', 'tom', ''), /achievement/);
    await fails(d.revoke('adam', 'acme', 'tom', 'x' as never, ''), /kind.*id/);
    await fails(d.enrol('olga', 'acme', 'sam', 'x' as never), /coaches/);
    await fails(d.settings('olga', 'acme', { theme: 'bad id!' }), /theme/);
  });
});
