import type { StateView } from '@/core';
import { resourceOf } from '../access';
import { canEditCourse, canSeeCourse, catalogOf, progressOf } from '../catalog';
import { classroomOf } from '../classroom';
import { groupsState, groupsWithRole, learnersOfGroup } from '../groups';
import { can, memberOf, tenancyOf } from '../tenancy';
import { activityOf } from './activity';

/**
 * What a user may see statistics of. Stats viewers of the organisation (and its owners and
 * admins) see everything. Teachers see the groups they manage or teach and the courses they
 * edit. A group's stats viewers see that group.
 */
export interface StatsScope {
  all: boolean;
  groups: string[];
  /** Courses whose every learner counts, not only those of the scope's groups. */
  courses: string[];
  /** People a teacher invited by name to a session, outside any group. */
  learners?: string[];
}

export function statsScope(state: StateView, tenant: string, user: string): StatsScope {
  const live = Object.values(groupsState(state).groups).filter(
    (g) => g.tenant === tenant && !g.archived,
  );
  const courses = Object.values(catalogOf(state).courses).filter(
    (c) => c.tenant === tenant && !c.archived,
  );
  if (can(state, tenant, user, 'stats.view')) {
    return { all: true, groups: live.map((g) => g.id), courses: courses.map((c) => c.id) };
  }
  const groups = new Set(
    groupsWithRole(state, tenant, user, ['manager', 'viewer']).map((g) => g.id),
  );
  const teaches = can(state, tenant, user, 'sessions.manage');
  const invited = new Set<string>();
  if (teaches) {
    for (const s of Object.values(classroomOf(state, tenant).sessions)) {
      if (!s.teachers.includes(user)) continue;
      s.groups.forEach((g) => groups.add(g));
      s.learners?.forEach((u) => invited.add(u));
    }
  }
  return {
    all: false,
    groups: live.filter((g) => groups.has(g.id)).map((g) => g.id),
    courses: teaches
      ? courses.filter((c) => canEditCourse(state, tenant, user, c.id)).map((c) => c.id)
      : [],
    ...(invited.size ? { learners: [...invited].sort() } : {}),
  };
}

export const hasStats = (scope: StatsScope) =>
  scope.all || scope.groups.length > 0 || scope.courses.length > 0 || !!scope.learners?.length;

/**
 * Learners of the organisation: members with the student role, except those who only
 * follow groups as stats viewers (a tutor from a partner company, for example).
 */
export function learnersOfTenant(state: StateView, tenant: string): string[] {
  const groups = Object.values(groupsState(state).groups).filter(
    (g) => g.tenant === tenant && !g.archived,
  );
  const onlyViews = (u: string) =>
    groups.some((g) => g.members[u] === 'viewer') && !groups.some((g) => g.members[u] === 'member');
  return Object.values(tenancyOf(state).tenants[tenant]?.members ?? {})
    .filter((m) => m.roles.includes('student') && !onlyViews(m.userId))
    .map((m) => m.userId)
    .sort();
}

/** Learners whose statistics the scope shows, course by course aside. */
export function learnersInScope(state: StateView, tenant: string, scope: StatsScope): string[] {
  if (scope.all) return learnersOfTenant(state, tenant);
  const { groups } = groupsState(state);
  const learners = new Set(scope.learners?.filter((u) => memberOf(state, tenant, u)) ?? []);
  for (const id of scope.groups) {
    const g = groups[id];
    if (g) learnersOfGroup(g).forEach((u) => learners.add(u));
  }
  return [...learners].sort();
}

/** Learners of a course: students who may take it, or who started it. */
export function learnersOfCourse(state: StateView, tenant: string, course: string): string[] {
  const lessons = new Set(catalogOf(state).courses[course]?.lessons ?? []);
  return learnersOfTenant(state, tenant).filter((u) => {
    if (canSeeCourse(state, tenant, u, course)) return true;
    const p = progressOf(state, tenant, u);
    if (p.courses[course] || Object.keys(p.lessons).some((l) => lessons.has(l))) return true;
    const touched = activityOf(state, tenant, u).touched;
    return Object.keys(touched).some((id) => lessons.has(lessonOfSubject(state, id)));
  });
}

/** A course's learners this scope shows. */
export function courseLearnersInScope(
  state: StateView,
  tenant: string,
  course: string,
  scope: StatsScope,
): string[] {
  const all = learnersOfCourse(state, tenant, course);
  if (scope.all || scope.courses.includes(course)) return all;
  const mine = new Set(learnersInScope(state, tenant, scope));
  return all.filter((u) => mine.has(u));
}

/** Courses the scope shows: its own, and those its groups take. */
export function coursesInScope(state: StateView, tenant: string, scope: StatsScope): string[] {
  if (scope.all) return scope.courses;
  const ids = new Set(scope.courses);
  scope.groups.forEach((g) => coursesOfGroup(state, tenant, g).forEach((c) => ids.add(c)));
  return [...ids];
}

/** The lesson an exercise belongs to, or the id itself. */
export function lessonOfSubject(state: StateView, id: string): string {
  return catalogOf(state).exercises[id]?.lesson ?? id;
}

/**
 * Courses a group takes: published courses shared with the group or the whole
 * organisation, directly or through a learning path, and the courses of its sessions.
 */
export function coursesOfGroup(state: StateView, tenant: string, group: string): string[] {
  const catalog = catalogOf(state);
  const ids = new Set<string>();
  for (const c of Object.values(catalog.courses)) {
    if (c.tenant === tenant && sharedWith(state, tenant, 'course', c.id, group)) ids.add(c.id);
  }
  for (const p of Object.values(catalog.paths)) {
    if (p.tenant !== tenant || p.archived || !p.published) continue;
    if (sharedWith(state, tenant, 'path', p.id, group)) p.courses.forEach((c) => ids.add(c));
  }
  for (const s of Object.values(classroomOf(state, tenant).sessions)) {
    if (s.course && !s.cancelled && s.groups.includes(group)) ids.add(s.course);
  }
  return [...ids]
    .filter((id) => {
      const c = catalog.courses[id];
      return c && c.tenant === tenant && c.published && !c.archived;
    })
    .sort((a, b) => catalog.courses[a]!.title.localeCompare(catalog.courses[b]!.title));
}

function sharedWith(
  state: StateView,
  tenant: string,
  kind: string,
  id: string,
  group: string,
): boolean {
  return !!resourceOf(state, tenant, { kind, id })?.grants.some(
    (g) => g.to.kind === 'tenant' || (g.to.kind === 'group' && g.to.id === group),
  );
}
