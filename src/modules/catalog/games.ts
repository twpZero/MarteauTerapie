import type { ExerciseKind, Grade } from './types';

/**
 * Sync carries each event as one sealed entry of at most 256 KiB of base64, which is about
 * 196 KB of event JSON. Lesson blocks and exercise specs stay under this, with room for
 * the rest of the event, so every device can receive them.
 */
export const MAX_CONTENT_BYTES = 180_000;

export const jsonBytes = (value: unknown): number =>
  new TextEncoder().encode(JSON.stringify(value) ?? '').length;

export const GAME_HEIGHT = { min: 240, max: 1200, initial: 520 } as const;

/** Messages games send to the page that hosts them. */
export const GAME_RESULT = 'marteauterapie:result';

export function gameErrors(html: unknown, height: unknown, field: string): string[] {
  const errors: string[] = [];
  if (typeof html !== 'string' || !html.trim()) errors.push(`${field} needs its HTML`);
  else if (jsonBytes(html) > MAX_CONTENT_BYTES) {
    errors.push(`${field} is too large: at most ${MAX_CONTENT_BYTES / 1000} KB`);
  }
  if (
    typeof height !== 'number' ||
    !Number.isInteger(height) ||
    height < GAME_HEIGHT.min ||
    height > GAME_HEIGHT.max
  ) {
    errors.push(`${field} height must be ${GAME_HEIGHT.min} to ${GAME_HEIGHT.max} pixels`);
  }
  return errors;
}

// ---- Scored game -------------------------------------------------------------

export interface GameSpec {
  /** A self-contained HTML page, run in a sandbox. */
  html: string;
  height: number;
  /** Score out of 100 needed to pass, for games that report a score. */
  passScore: number;
}

/** What a game reports: a score out of 100, or simply whether the player won. */
export interface GameResult {
  score?: number;
  passed?: boolean;
}

export const game: ExerciseKind = {
  validate(spec) {
    const s = (spec ?? {}) as Partial<GameSpec>;
    const errors = gameErrors(s.html, s.height, 'the game');
    if (typeof s.passScore !== 'number' || s.passScore < 0 || s.passScore > 100) {
      errors.push('passScore must be between 0 and 100');
    }
    return errors;
  },
  grade(spec, answer): Grade {
    const s = spec as GameSpec;
    const r = (answer ?? {}) as GameResult;
    if (typeof r.score === 'number' && Number.isFinite(r.score)) {
      const score = Math.min(100, Math.max(0, r.score));
      return { score: score / 100, success: score >= s.passScore };
    }
    const passed = r.passed === true;
    return { score: passed ? 1 : 0, success: passed };
  },
  texts: (spec) => [
    { key: 'html', kind: 'html', text: (spec as GameSpec).html, max: MAX_CONTENT_BYTES },
  ],
};
