import type { StateView } from '@/core';
import {
  canSeeCourse,
  catalogOf,
  courseProgress,
  lessonStatus,
  progressOf,
  type Course,
  type LearningPath,
  type Lesson,
} from '@/modules/catalog';
import { classroomOf, learnersOf, type LiveSession } from '@/modules/classroom';
import {
  levelInfo,
  profileProgress,
  targetOf,
  tenantOf,
  type Competency,
} from '@/modules/competency';
import { dayOf, playerOf, streakFor, tenantGame } from '@/modules/gamification';
import { pathToContinue, type StepView } from '../catalog/pathProgress';

/** The one thing worth doing now, by a simple rule anyone can predict. */
export type NextStep =
  | { kind: 'session'; session: LiveSession; now: boolean }
  | { kind: 'path'; path: LearningPath; step: StepView; done: number; total: number }
  | { kind: 'resume'; course: Course; lesson: Lesson }
  | {
      kind: 'skill';
      competency: Competency;
      points: number;
      needed: number;
      course?: { id: string; title: string };
    }
  | { kind: 'streak'; days: number }
  | { kind: 'explore' };

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

function sessions(state: StateView, tenant: string, user: string, now: number) {
  return Object.values(classroomOf(state, tenant).sessions)
    .filter((s) => !s.cancelled && learnersOf(state, s).includes(user))
    .filter((s) => Date.parse(s.end) >= now && sameDay(Date.parse(s.start), now))
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** The course last worked on that isn't finished, and its first open lesson. */
function resume(state: StateView, tenant: string, user: string) {
  const cat = catalogOf(state);
  const p = progressOf(state, tenant, user);
  const latest = new Map<string, string>();
  for (const [lesson, at] of Object.entries(p.lessons)) {
    const course = cat.lessons[lesson]?.course;
    if (course && (latest.get(course) ?? '') < at) latest.set(course, at);
  }
  const courses = [...latest.entries()]
    .sort((a, b) => b[1].localeCompare(a[1]))
    .map(([id]) => cat.courses[id])
    .filter((c): c is Course => !!c && c.tenant === tenant && !c.archived)
    .filter((c) => canSeeCourse(state, tenant, user, c.id))
    .filter((c) => !courseProgress(state, tenant, user, c.id).completed);
  for (const course of courses) {
    const lesson = course.lessons
      .filter((l) => !p.lessons[l])
      .find((l) => lessonStatus(state, tenant, user, l).unlocked);
    if (lesson && cat.lessons[lesson]) return { course, lesson: cat.lessons[lesson] };
  }
  return undefined;
}

/** A published course aligned with the competency that the user hasn't completed yet. */
function courseFor(state: StateView, tenant: string, user: string, competency: string) {
  const cat = catalogOf(state);
  const p = progressOf(state, tenant, user);
  const course = Object.values(tenantOf(state, tenant).alignments)
    .filter((a) => a.competency === competency && a.target.kind === 'course')
    .map((a) => cat.courses[a.target.id])
    .find((c) => !!c && c.published && !p.courses[c.id] && canSeeCourse(state, tenant, user, c.id));
  return course ? { id: course.id, title: course.title } : undefined;
}

/** The skill closest to its next level: in the target job first, else any started one. */
function closestSkill(state: StateView, tenant: string, user: string) {
  const t = tenantOf(state, tenant);
  const target = targetOf(state, tenant, user);
  const candidates = target
    ? profileProgress(state, tenant, user, target).missing.map((m) => m.competency)
    : Object.keys(t.learners[user] ?? {})
        .map((id) => t.competencies[id])
        .filter((c): c is Competency => !!c && !c.archived);
  const best = candidates
    .map((competency) => ({ competency, info: levelInfo(state, tenant, user, competency.id) }))
    .filter(({ info }) => info.nextAt !== undefined && !info.locked)
    .map(({ competency, info }) => ({
      competency,
      points: info.points,
      needed: info.nextAt!,
    }))
    .sort((a, b) => a.needed - a.points - (b.needed - b.points))[0];
  if (!best || (!target && best.points === 0)) return undefined;
  const course = courseFor(state, tenant, user, best.competency.id);
  return { ...best, ...(course ? { course } : {}) };
}

/**
 * What to do next: a session going on now, else the next step of the path worked on last,
 * else the lesson to resume, else a session later today, else the skill closest to its next
 * level, else keeping the streak, else exploring.
 */
export function nextStepOf(state: StateView, tenant: string, user: string, now: number): NextStep {
  const today = sessions(state, tenant, user, now);
  const live = today.find((s) => Date.parse(s.start) <= now);
  if (live) return { kind: 'session', session: live, now: true };
  const path = pathToContinue(state, tenant, user, now);
  if (path) {
    const { done, total, next } = path.progress;
    return { kind: 'path', path: path.path, step: next!, done, total };
  }
  const lesson = resume(state, tenant, user);
  if (lesson) return { kind: 'resume', ...lesson };
  if (today[0]) return { kind: 'session', session: today[0], now: false };
  const skill = closestSkill(state, tenant, user);
  if (skill) return { kind: 'skill', ...skill };
  const game = tenantGame(state, tenant);
  if (game.settings.enabled) {
    const iso = new Date(now).toISOString();
    const streak = streakFor(state, tenant, user, iso);
    const active = playerOf(state, tenant, user).days.includes(dayOf(iso, game.settings.timezone));
    if (streak.current > 0 && !active) return { kind: 'streak', days: streak.current };
  }
  return { kind: 'explore' };
}
