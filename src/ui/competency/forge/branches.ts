import type { Competency, TenantCompetencies } from '@/modules/competency';

/** A value and every value nested under it (a NICE category and its work roles). */
export function valuesUnder(f: TenantCompetencies, id: string): Set<string> {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const v of Object.values(f.values)) {
      if (v.parent && out.has(v.parent) && !out.has(v.id)) {
        out.add(v.id);
        grew = true;
      }
    }
  }
  return out;
}

/**
 * Competencies of a branch: tagged with one of its values or, through the framework's
 * crosswalk, with a value mapped to one of them (an ECSF profile related to a NICE work
 * role brings that profile's items).
 */
export function itemsOf(
  f: TenantCompetencies,
  values: Set<string>,
  { crosswalk = false } = {},
): Competency[] {
  const tags = new Set(values);
  if (crosswalk) {
    for (const m of Object.values(f.mappings)) {
      if (m.from.kind !== 'value' || m.to.kind !== 'value') continue;
      if (values.has(m.from.id)) tags.add(m.to.id);
      if (values.has(m.to.id)) tags.add(m.from.id);
    }
  }
  return Object.values(f.competencies).filter(
    (c) => !c.archived && c.tags.some((t) => tags.has(t)),
  );
}

/** How a tile stands for the person or the group the forge is drawn for. */
export interface TileInfo {
  /** Rivets lit: the level reached, or the share of the group in levels. */
  level: number;
  /** Lit and counted as done: earned, or started by at least half the group. */
  started: boolean;
  locked: boolean;
  /** For a group: how many of its learners started it. */
  count?: number;
}

/** A group's tile: lit once at least half its learners started the skill. */
export function groupTile(c: Competency, startedBy: number, learners: number): TileInfo {
  const share = learners ? startedBy / learners : 0;
  return {
    level: Math.round(share * c.levels),
    started: learners > 0 && share >= 0.5,
    locked: false,
    count: startedBy,
  };
}
