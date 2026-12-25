import type { Locale, LevelGuide } from '../../types';
import { ecsfItemId, type Aptitude } from '../ecsfSkills';
import { KNOW_HOW_1 } from './knowHow1';
import { KNOW_HOW_2 } from './knowHow2';
import { KNOW_HOW_3 } from './knowHow3';
import { KNOWLEDGE_1 } from './knowledge1';
import { KNOWLEDGE_2 } from './knowledge2';
import { KNOWLEDGE_3 } from './knowledge3';
import { SOFT_SKILLS } from './softSkills';
import { STARTER_GUIDES } from './starter';

/**
 * One level of a skill in one language, as one line:
 * "Can …: criteria | Important step | key point // key point | Why | What shows it".
 */
export type GuideLine = string;
/** A level in English, then in French (our text). */
export type GuideRow = [en: GuideLine, fr: GuideLine];

export const FIELD = ' | ';
export const POINT = ' // ';

export function parseGuide(line: GuideLine): LevelGuide {
  const [can = '', step = '', points = '', why = '', evidence = ''] = line.split(FIELD);
  return { can, step, keyPoints: points.split(POINT), why, evidence };
}

/** Level guides of every ECSF key skill, knowledge item and soft skill, by aptitude, then item name. */
export const ECSF_GUIDES: Record<Aptitude, Record<string, GuideRow[]>> = {
  'know-how': { ...KNOW_HOW_1, ...KNOW_HOW_2, ...KNOW_HOW_3 },
  knowledge: { ...KNOWLEDGE_1, ...KNOWLEDGE_2, ...KNOWLEDGE_3 },
  soft: SOFT_SKILLS,
};

export { STARTER_GUIDES };

let rows: Map<string, GuideRow[]> | undefined;
const key = (source: string, id: string) => `${source}\n${id}`;

/** Every built-in guide, by framework and competency id, built on first use. */
function builtIn(): Map<string, GuideRow[]> {
  if (rows) return rows;
  rows = new Map();
  for (const [aptitude, items] of Object.entries(ECSF_GUIDES) as [
    Aptitude,
    typeof STARTER_GUIDES,
  ][]) {
    for (const [name, levels] of Object.entries(items)) {
      rows.set(key('ecsf-skills', ecsfItemId(aptitude, name)), levels);
    }
  }
  for (const [id, levels] of Object.entries(STARTER_GUIDES)) rows.set(key('starter', id), levels);
  return rows;
}

/**
 * The guide we wrote for a level of a built-in competency. Guides are reference text that
 * ships with the app, like its messages: they stay out of the import events, which stay
 * small enough to sync, and improve with each version without a new import.
 */
export function builtInGuide(
  source: string | undefined,
  id: string,
  level: number,
  locale: Locale,
): LevelGuide | undefined {
  const row = source ? builtIn().get(key(source, id))?.[level - 1] : undefined;
  return row && parseGuide(locale === 'fr' ? row[1] : row[0]);
}
