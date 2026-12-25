import { hashFlag, type ExerciseKind, type Passage } from '../catalog';
import type { LabObjective, LabSpec, ObjectiveCheck, Scenario } from './types';

const errorsOfObjective = (o: Partial<LabObjective>, i: number): string[] => {
  const at = `objective ${i + 1}`;
  const errors: string[] = [];
  if (typeof o.id !== 'string' || !o.id) errors.push(`${at} needs an id`);
  if (typeof o.title !== 'string' || !o.title.trim() || o.title.length > 200) {
    errors.push(`${at} needs a title of at most 200 characters`);
  }
  if (!Number.isInteger(o.points) || (o.points as number) < 1 || (o.points as number) > 100) {
    errors.push(`${at} points must be a whole number from 1 to 100`);
  }
  if (o.hint !== undefined && (typeof o.hint !== 'string' || o.hint.length > 1000)) {
    errors.push(`${at} hint must be at most 1000 characters`);
  }
  const c = o.check as Partial<ObjectiveCheck> | undefined;
  if (c?.kind === 'flag') {
    if (typeof c.salt !== 'string' || c.salt.length < 8) errors.push(`${at} salt is too short`);
    if (typeof c.hash !== 'string' || !/^[0-9a-f]{64}$/.test(c.hash)) {
      errors.push(`${at} hash must be a sha256 hex digest`);
    }
    if (typeof c.caseSensitive !== 'boolean') errors.push(`${at} caseSensitive must be set`);
  } else if (c?.kind !== 'range') {
    errors.push(`${at} check must be flag or range`);
  }
  return errors;
};

export function labSpecErrors(spec: unknown): string[] {
  const s = (spec ?? {}) as Partial<LabSpec>;
  const errors: string[] = [];
  if (typeof s.range !== 'string' || !s.range) errors.push('a lab needs a range');
  if (typeof s.scenario !== 'string' || !s.scenario) errors.push('a lab needs a scenario');
  if (typeof s.briefing !== 'string' || s.briefing.length > 5000) {
    errors.push('briefing must be at most 5000 characters');
  }
  if (typeof s.passScore !== 'number' || s.passScore <= 0 || s.passScore > 1) {
    errors.push('passScore must be more than 0 and at most 1');
  }
  if (
    !Number.isInteger(s.timeLimit) ||
    (s.timeLimit as number) < 5 ||
    (s.timeLimit as number) > 480
  ) {
    errors.push('timeLimit must be from 5 to 480 minutes');
  }
  if (!Array.isArray(s.objectives) || s.objectives.length === 0 || s.objectives.length > 20) {
    return [...errors, 'a lab needs 1 to 20 objectives'];
  }
  const ids = new Set(s.objectives.map((o) => o?.id));
  if (ids.size !== s.objectives.length) errors.push('objective ids must be unique');
  return [...errors, ...s.objectives.flatMap(errorsOfObjective)];
}

/**
 * The `lab` exercise kind. Labs are not answered in one attempt: they pass through
 * range events (objectives), so a catalog attempt never passes one.
 */
export const labExercise: ExerciseKind = {
  validate: labSpecErrors,
  grade: () => ({ score: 0, success: false }),
  texts: (spec) => {
    const s = spec as LabSpec;
    return [
      { key: 'briefing', kind: 'text', text: s.briefing, max: 5000 },
      ...s.objectives.flatMap((o): Passage[] => {
        const at = `objectives/${encodeURIComponent(o.id)}`;
        return [
          { key: `${at}/title`, kind: 'line', text: o.title, max: 200 },
          { key: `${at}/hint`, kind: 'text', text: o.hint ?? '', max: 1000 },
        ];
      }),
    ];
  },
};

/** Whether an answer meets a flag check. */
export function flagMatches(check: ObjectiveCheck, answer: unknown): boolean {
  return (
    check.kind === 'flag' &&
    typeof answer === 'string' &&
    hashFlag(answer, check.salt, check.caseSensitive) === check.hash
  );
}

/** Build a lab spec from a scenario offered by a range (authoring side). */
export function labSpecFrom(
  range: string,
  scenario: Scenario,
  options: { passScore?: number; timeLimit?: number } = {},
): LabSpec {
  return {
    range,
    scenario: scenario.id,
    briefing: scenario.briefing,
    objectives: scenario.objectives,
    passScore: options.passScore ?? 1,
    timeLimit: options.timeLimit ?? scenario.minutes,
  };
}

export const totalPoints = (spec: LabSpec) => spec.objectives.reduce((n, o) => n + o.points, 0);
