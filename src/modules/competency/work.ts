import { ECSF_PROFILES, ecsfProfileId, type EcsfProfile } from './seed/ecsf';
import { aptitudeId } from './seed/ecsfSkills';
import { ECSF_WORK, type Deliverable, type Text } from './seed/ecsfWork';
import type { Competency } from './types';

export { ECSF_WORK, type Deliverable, type ProfileWork, type Text } from './seed/ecsfWork';

/** The profiles with real work to draw exercises from, in ECSF order. */
export const WORK_PROFILES = Object.keys(ECSF_WORK) as EcsfProfile[];

/** The ECSF profile an area (a dimension value id) stands for, if it is one. */
export function profileOfArea(area: string): EcsfProfile | undefined {
  return WORK_PROFILES.find((p) => ecsfProfileId(p) === area);
}

export const profileTitle = (p: EcsfProfile): Text => [
  ECSF_PROFILES[p].title,
  ECSF_PROFILES[p].fr.title,
];

/** A piece of real work: a whole deliverable, one part of it, or a main task. */
export type WorkRef =
  | { kind: 'deliverable'; profile: EcsfProfile; index: number; part?: number }
  | { kind: 'task'; profile: EcsfProfile; index: number };

export interface WorkPiece {
  ref: WorkRef;
  /** What the learner produces or does */
  title: Text;
  /** The deliverable it belongs to, when it is one or a part of one */
  deliverable?: Deliverable;
}

/** The piece a reference points at, or undefined when the index is out of range. */
export function workPiece(ref: WorkRef): WorkPiece | undefined {
  const work = ECSF_WORK[ref.profile];
  if (!work) return undefined;
  if (ref.kind === 'task') {
    const task = work.tasks[ref.index];
    return task && { ref, title: task };
  }
  const deliverable = work.deliverables[ref.index];
  if (!deliverable) return undefined;
  if (ref.part === undefined) return { ref, title: deliverable.title, deliverable };
  const part = deliverable.parts[ref.part];
  return part && { ref, title: part, deliverable };
}

/** The English words of a piece of work: its own title, then its deliverable's. */
export function workText(piece: WorkPiece): { title: string; context: string } {
  const d = piece.deliverable;
  const context = d ? `${d.title[0]} ${d.description[0]}` : '';
  return { title: piece.title[0], context: context === piece.title[0] ? '' : context };
}

const STOP = new Set(
  'about after also among and any are based been being both but can cyber cybersecurity each for from have into its more most not one other ones such than that the their them then these they this those through upon use used using when where which while who with within without'.split(
    ' ',
  ),
);
const SUFFIXES = ['ations', 'ation', 'ings', 'ing', 'ment', 'ities', 'ity', 'ed', 'es', 's'];

/** Word stems: lower case, letters only, no small or common words, a light suffix cut. */
export function stems(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+/g) ?? [])
    .filter((w) => w.length > 3 && !STOP.has(w))
    .map((w) => {
      const suffix = SUFFIXES.find((x) => w.endsWith(x) && w.length - x.length >= 4);
      return (suffix ? w.slice(0, -suffix.length) : w).slice(0, 5);
    });
}

/**
 * The skills that share the most meaning with a piece of work: shared word stems, each
 * weighed by how rare it is among the candidates, so words every skill uses count
 * little; the work's own title counts twice its context. Best first; skills sharing
 * nothing are left out.
 */
export function rankSkills<T extends { id: string; name: string }>(
  candidates: T[],
  text: { title: string; context?: string },
): { skill: T; score: number }[] {
  const words = candidates.map((c) => new Set(stems(c.name)));
  const df = new Map<string, number>();
  for (const set of words) for (const w of set) df.set(w, (df.get(w) ?? 0) + 1);
  const title = new Set(stems(text.title));
  const context = new Set(stems(text.context ?? ''));
  return candidates
    .map((skill, i) => {
      let score = 0;
      for (const w of words[i]!) {
        const weight = (title.has(w) ? 2 : 0) + (context.has(w) ? 1 : 0);
        score += weight * Math.log(1 + candidates.length / df.get(w)!);
      }
      return { skill, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name));
}

/** A profile's know-how skills in a framework: what a learner does, not what they know. */
export function knowHowOf(competencies: Competency[], profile: EcsfProfile): Competency[] {
  const tag = ecsfProfileId(profile);
  const knowHow = aptitudeId('know-how');
  return competencies.filter(
    (c) => !c.archived && c.tags.includes(tag) && c.tags.includes(knowHow),
  );
}

/** How many skills a suggestion offers at most. */
export const MAX_WORK_SKILLS = 3;

/** The know-how skills a piece of work practises, best match first. */
export function skillsForWork(competencies: Competency[], piece: WorkPiece): Competency[] {
  return rankSkills(knowHowOf(competencies, piece.ref.profile), workText(piece))
    .slice(0, MAX_WORK_SKILLS)
    .map((x) => x.skill);
}
