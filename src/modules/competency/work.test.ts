import { describe, expect, it } from 'vitest';
import {
  ECSF_PROFILES,
  ECSF_WORK,
  ecsfItemId,
  ecsfProfileId,
  ecsfSkills,
  knowHowOf,
  profileOfArea,
  profileTitle,
  rankSkills,
  skillsForWork,
  stems,
  WORK_PROFILES,
  workPiece,
  workText,
  type Competency,
} from '.';

/** The seeded key skills and knowledge, as a framework would hold them. */
const seeded: Competency[] = (ecsfSkills.competencies ?? []).map((c) => ({
  id: c.id,
  name: c.name,
  description: '',
  tags: c.tags ?? [],
  levels: c.levels ?? 5,
  thresholds: [],
  archived: false,
}));

describe('real work of the ECSF profiles', () => {
  it('has deliverables in parts and main tasks for every profile, in both languages', () => {
    expect(WORK_PROFILES).toEqual(Object.keys(ECSF_PROFILES));
    for (const p of WORK_PROFILES) {
      const work = ECSF_WORK[p];
      expect(work.deliverables.length).toBeGreaterThan(0);
      expect(work.tasks.length).toBeGreaterThanOrEqual(6);
      for (const d of work.deliverables) {
        expect(d.parts.length).toBeGreaterThanOrEqual(4);
        for (const [en, fr] of [d.title, d.description, ...d.parts]) {
          expect(en.trim()).not.toBe('');
          expect(fr.trim()).not.toBe('');
        }
      }
      for (const [en, fr] of work.tasks) expect(en && fr && en !== fr).toBeTruthy();
    }
    // 125 main tasks and 22 deliverables in ENISA's role profiles
    expect(WORK_PROFILES.flatMap((p) => ECSF_WORK[p].tasks)).toHaveLength(125);
    expect(WORK_PROFILES.flatMap((p) => ECSF_WORK[p].deliverables)).toHaveLength(22);
  });

  it('keeps the incident response phases ENISA lists as the plan’s parts', () => {
    const plan = ECSF_WORK.responder.deliverables[0]!;
    expect(plan.title[0]).toBe('Incident Response Plan');
    expect(plan.parts.map((p) => p[0])).toEqual([
      'Preparation',
      'Detection and Analysis',
      'Containment, Eradication and Recovery',
      'Post-Incident Activity',
    ]);
  });

  it('points at a deliverable, one of its parts or a task, and at nothing out of range', () => {
    const whole = workPiece({ kind: 'deliverable', profile: 'pentester', index: 1 })!;
    expect(whole.title[0]).toBe('Penetration Testing Report');
    expect(whole.deliverable).toBe(ECSF_WORK.pentester.deliverables[1]);
    const part = workPiece({ kind: 'deliverable', profile: 'pentester', index: 1, part: 1 })!;
    expect(part.title).toEqual([
      'Attack paths and exploitation',
      'Chemins d’attaque et exploitation',
    ]);
    expect(workText(part)).toEqual({
      title: 'Attack paths and exploitation',
      context: expect.stringContaining('Penetration Testing Report A report'),
    });
    // A whole deliverable is not its own context
    expect(workText(whole).context).toMatch(/^Penetration Testing Report A report/);
    const task = workPiece({ kind: 'task', profile: 'forensics', index: 1 })!;
    expect(task.title[0]).toBe('Identify, recover, extract, document and analyse digital evidence');
    expect(task.deliverable).toBeUndefined();
    expect(workText(task)).toEqual({ title: task.title[0], context: '' });

    expect(workPiece({ kind: 'task', profile: 'forensics', index: 99 })).toBeUndefined();
    expect(workPiece({ kind: 'deliverable', profile: 'ciso', index: 9 })).toBeUndefined();
    expect(workPiece({ kind: 'deliverable', profile: 'ciso', index: 0, part: 9 })).toBeUndefined();
    expect(workPiece({ kind: 'task', profile: 'nobody' as 'ciso', index: 0 })).toBeUndefined();
  });

  it('knows which areas are job profiles', () => {
    expect(profileOfArea(ecsfProfileId('risk'))).toBe('risk');
    expect(profileOfArea('aptitude.know-how')).toBeUndefined();
    expect(profileOfArea('')).toBeUndefined();
    expect(profileTitle('risk')).toEqual([
      'Cybersecurity Risk Manager',
      ECSF_PROFILES.risk.fr.title,
    ]);
  });
});

describe('matching work to know-how', () => {
  it('cuts words to light stems and drops small and common ones', () => {
    expect(stems('Auditing the audit, and complying with compliance')).toEqual([
      'audit',
      'audit',
      'compl',
      'compl',
    ]);
    expect(stems('Analyse; analysis! analysing')).toEqual(['analy', 'analy', 'analy']);
    expect(stems('')).toEqual([]);
  });

  it('weighs rare shared words more, and the work’s own title twice its context', () => {
    const skills = [
      { id: 'a', name: 'Report incidents to the team' },
      { id: 'b', name: 'Report vulnerabilities' },
      { id: 'c', name: 'Report on audits' },
      { id: 'd', name: 'Juggle' },
    ];
    // "report" is in three skills, "vulnerabilities" in one: b wins
    expect(
      rankSkills(skills, { title: 'Report vulnerabilities found' }).map((x) => x.skill.id),
    ).toEqual(['b', 'a', 'c']);
    // A title word beats a context word
    expect(
      rankSkills(skills, { title: 'Audits', context: 'incidents' }).map((x) => x.skill.id),
    ).toEqual(['c', 'a']);
    expect(rankSkills(skills, { title: 'Nothing alike' })).toEqual([]);
  });

  it('suggests a profile’s know-how only, best match first, three at most', () => {
    const pentest = knowHowOf(seeded, 'pentester');
    expect(pentest.length).toBeGreaterThan(3);
    expect(pentest.every((s) => s.tags.includes('aptitude.know-how'))).toBe(true);
    expect(knowHowOf([{ ...pentest[0]!, archived: true }], 'pentester')).toEqual([]);

    const exploit = workPiece({ kind: 'deliverable', profile: 'pentester', index: 1, part: 1 })!;
    const suggested = skillsForWork(seeded, exploit);
    expect(suggested).toHaveLength(3);
    expect(suggested[0]!.id).toBe(ecsfItemId('know-how', 'Identify and exploit vulnerabilities'));

    const tools = workPiece({ kind: 'task', profile: 'pentester', index: 7 })!;
    expect(skillsForWork(seeded, tools)[0]!.id).toBe(
      ecsfItemId('know-how', 'Use penetration testing tools effectively'),
    );
    // Work about people matches no know-how: the teacher picks
    const cooperate = workPiece({ kind: 'task', profile: 'architect', index: 8 })!;
    expect(skillsForWork(seeded, cooperate)).toEqual([]);
  });
});
