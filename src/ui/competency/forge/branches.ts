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
