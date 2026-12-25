import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { game } from './games';
import type { ExerciseKind, Grade, Passage } from './types';

const FAIL: Grade = { score: 0, success: false };

// ---- Multiple choice quiz -------------------------------------------------

export interface QuizSpec {
  questions: {
    id: string;
    prompt: string;
    choices: { id: string; text: string }[];
    /** ids of correct choices (several = multiple answers) */
    correct: string[];
  }[];
  /** Share of fully correct questions needed to pass, 0..1 */
  passScore: number;
}
export interface QuizAnswer {
  answers: Record<string, string[]>;
}

export const quiz: ExerciseKind = {
  validate(spec) {
    const s = spec as Partial<QuizSpec>;
    const errors: string[] = [];
    if (!Array.isArray(s.questions) || s.questions.length === 0) return ['a quiz needs questions'];
    if (typeof s.passScore !== 'number' || s.passScore < 0 || s.passScore > 1) {
      errors.push('passScore must be between 0 and 1');
    }
    s.questions.forEach((q, i) => {
      const ids = new Set(q.choices?.map((c) => c.id));
      if (!q.prompt?.trim()) errors.push(`question ${i + 1} needs a prompt`);
      if (!q.choices || q.choices.length < 2)
        errors.push(`question ${i + 1} needs at least 2 choices`);
      if (!q.correct?.length || !q.correct.every((c) => ids.has(c))) {
        errors.push(`question ${i + 1} needs valid correct choices`);
      }
    });
    return errors;
  },
  grade(spec, answer) {
    const s = spec as QuizSpec;
    const given = (answer as Partial<QuizAnswer>)?.answers;
    if (!given || typeof given !== 'object') return FAIL;
    const right = s.questions.filter((q) => {
      const a = new Set(given[q.id] ?? []);
      return a.size === q.correct.length && q.correct.every((c) => a.has(c));
    }).length;
    const score = right / s.questions.length;
    return { score, success: score >= s.passScore };
  },
  texts: (spec) =>
    (spec as QuizSpec).questions.flatMap((q): Passage[] => {
      const at = `questions/${encodeURIComponent(q.id)}`;
      return [
        { key: `${at}/prompt`, kind: 'text', text: q.prompt, max: 2000 },
        ...q.choices.map((c): Passage => ({
          key: `${at}/choices/${encodeURIComponent(c.id)}/text`,
          kind: 'line',
          text: c.text,
          max: 1000,
        })),
      ];
    }),
};

// ---- Capture the flag ------------------------------------------------------

export interface FlagSpec {
  prompt: string;
  salt: string;
  /** hex sha256(salt + flag) — the flag itself is never stored */
  hash: string;
  caseSensitive: boolean;
}
export interface FlagAnswer {
  flag: string;
}

const normalize = (flag: string, caseSensitive: boolean) =>
  caseSensitive ? flag.trim() : flag.trim().toLowerCase();

export function hashFlag(flag: string, salt: string, caseSensitive: boolean): string {
  return bytesToHex(sha256(utf8ToBytes(salt + normalize(flag, caseSensitive))));
}

/** Build a flag spec from the clear flag (authoring side). */
export function flagSpec(
  prompt: string,
  flag: string,
  salt: string,
  caseSensitive = false,
): FlagSpec {
  return { prompt, salt, hash: hashFlag(flag, salt, caseSensitive), caseSensitive };
}

export const flag: ExerciseKind = {
  validate(spec) {
    const s = spec as Partial<FlagSpec>;
    const errors: string[] = [];
    if (!s.prompt?.trim()) errors.push('a flag exercise needs a prompt');
    if (typeof s.salt !== 'string' || s.salt.length < 8)
      errors.push('salt must be at least 8 characters');
    if (typeof s.hash !== 'string' || !/^[0-9a-f]{64}$/.test(s.hash))
      errors.push('hash must be a sha256 hex digest');
    return errors;
  },
  grade(spec, answer) {
    const s = spec as FlagSpec;
    const given = (answer as Partial<FlagAnswer>)?.flag;
    if (typeof given !== 'string') return FAIL;
    const ok = hashFlag(given, s.salt, s.caseSensitive) === s.hash;
    return { score: ok ? 1 : 0, success: ok };
  },
  texts: (spec) => [{ key: 'prompt', kind: 'text', text: (spec as FlagSpec).prompt, max: 5000 }],
};

export const defaultExerciseKinds: Record<string, ExerciseKind> = { quiz, flag, game };
