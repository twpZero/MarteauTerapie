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
  /**
   * Highest level a learner reaches by finishing every course and path aligned with it: the
   * best level they grant, or what all their points add up to. 0 when only sessions work on it.
   */
  reach: number;
}

const empty = (): SkillContent => ({ courses: [], paths: [], sessions: 0, reach: 0 });

/**
 * Courses, paths and sessions that teach each skill, archived ones aside. A skill missing
 * from the map is taught nowhere yet: a gap to fill.
 */
export function contentCoverage(state: StateView, tenant: string): Map<string, SkillContent> {
  const catalog = catalogOf(state);
  const framework = tenantOf(state, tenant);
  const out = new Map<string, SkillContent>();
  const points = new Map<string, number>();
  const teach = (e: SkillContent, competency: string, a: { level: number; points: number }) => {
    e.reach = Math.max(e.reach, a.level);
    points.set(competency, (points.get(competency) ?? 0) + a.points);
  };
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
  for (const a of Object.values(framework.alignments)) {
    if (a.target.kind === 'path') {
      const path = catalog.paths[a.target.id];
      if (!path || path.tenant !== tenant || path.archived) continue;
      const e = entry(a.competency);
      if (!e.paths.some((p) => p.id === path.id)) e.paths.push({ id: path.id, title: path.title });
      teach(e, a.competency, a);
      continue;
    }
    const course = courseOf(a.target.kind, a.target.id);
    if (!course || course.tenant !== tenant || course.archived) continue;
    const e = entry(a.competency);
    if (!e.courses.some((c) => c.id === course.id)) {
      e.courses.push({ id: course.id, title: course.title, published: course.published });
    }
    teach(e, a.competency, a);
  }
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.cancelled) continue;
    for (const id of new Set(s.focus ?? [])) entry(id).sessions += 1;
  }
  for (const [id, e] of out) {
    e.courses.sort((a, b) => a.title.localeCompare(b.title));
    const c = framework.competencies[id];
    const earned = (c?.thresholds ?? []).filter((x) => (points.get(id) ?? 0) >= x).length;
    e.reach = Math.min(c?.levels ?? e.reach, Math.max(e.reach, earned));
  }
  return out;
}
