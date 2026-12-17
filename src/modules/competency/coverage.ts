import type { StateView } from '@/core';
import { catalogOf } from '../catalog';
import { classroomOf } from '../classroom';
import { tenantOf } from './state';

/** What already teaches a skill in an organisation. */
export interface SkillContent {
  /** Courses aligned with it, directly or through one of their lessons or exercises */
  courses: { id: string; title: string; published: boolean }[];
  paths: { id: string; title: string }[];
  /** Sessions working on it, cancelled ones aside */
  sessions: number;
}

const empty = (): SkillContent => ({ courses: [], paths: [], sessions: 0 });

/**
 * Courses, paths and sessions that teach each skill, archived ones aside. A skill missing
 * from the map is taught nowhere yet: a gap to fill.
 */
export function contentCoverage(state: StateView, tenant: string): Map<string, SkillContent> {
  const catalog = catalogOf(state);
  const out = new Map<string, SkillContent>();
  const entry = (id: string) => {
    let e = out.get(id);
    if (!e) out.set(id, (e = empty()));
    return e;
  };
  const courseOf = (kind: string, id: string) => {
    if (kind === 'course') return catalog.courses[id];
    if (kind === 'lesson') return catalog.courses[catalog.lessons[id]?.course ?? ''];
    if (kind === 'exercise') {
      const lesson = catalog.lessons[catalog.exercises[id]?.lesson ?? ''];
      return catalog.courses[lesson?.course ?? ''];
    }
    return undefined;
  };
  for (const a of Object.values(tenantOf(state, tenant).alignments)) {
    if (a.target.kind === 'path') {
      const path = catalog.paths[a.target.id];
      if (!path || path.tenant !== tenant || path.archived) continue;
      const e = entry(a.competency);
      if (!e.paths.some((p) => p.id === path.id)) e.paths.push({ id: path.id, title: path.title });
      continue;
    }
    const course = courseOf(a.target.kind, a.target.id);
    if (!course || course.tenant !== tenant || course.archived) continue;
    const e = entry(a.competency);
    if (!e.courses.some((c) => c.id === course.id)) {
      e.courses.push({ id: course.id, title: course.title, published: course.published });
    }
  }
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.cancelled) continue;
    for (const id of new Set(s.focus ?? [])) entry(id).sessions += 1;
  }
  for (const e of out.values()) e.courses.sort((a, b) => a.title.localeCompare(b.title));
  return out;
}
