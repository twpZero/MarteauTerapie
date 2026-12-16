import type { StateView } from '@/core';
import {
  canSeeCourse,
  canSeePath,
  catalogOf,
  lessonStatus,
  pathDone,
  progressOf,
  stepDone,
  type LearningPath,
  type PathStep,
} from '@/modules/catalog';
import { classroomOf, learnersOf, type LiveSession } from '@/modules/classroom';

export interface StepView {
  step: PathStep;
  /** Its place in the path, from 0. */
  index: number;
  section: string;
  title: string;
  /** Where the step starts: the lesson to resume, the lab, the next session, or the course. */
  to: string;
  done: boolean;
  /** Waiting for required steps before it, when the path is followed in order. */
  locked: boolean;
  /** The learner may open what the step points at. */
  visible: boolean;
  /** Standard minutes of what is left in the step, when its lessons have one. */
  minutesLeft: number;
  /** The next live session of the course, for session steps. */
  session?: LiveSession;
}

export interface PathProgress {
  steps: StepView[];
  /** Required steps done, and their number. */
  done: number;
  total: number;
  completed: boolean;
  /** The step to continue with: the first open required one, else the first open optional one. */
  next?: StepView;
  minutesLeft: number;
  /** When the learner last finished a lesson of the path, if ever. */
  lastActivity?: string;
}

const ATTENDED = new Set(['present', 'late']);

/** Where a learner stands in a path, on this device: sessions count where attendance can be read. */
export function pathProgressOf(
  state: StateView,
  tenant: string,
  user: string,
  path: LearningPath,
  now: number,
): PathProgress {
  const cat = catalogOf(state);
  const p = progressOf(state, tenant, user);
  const classroom = classroomOf(state, tenant);
  let lastActivity: string | undefined;
  const seen = (lessons: string[]) => {
    for (const l of lessons) {
      const at = p.lessons[l];
      if (at && (!lastActivity || at > lastActivity)) lastActivity = at;
    }
  };
  const minutesOf = (lessons: string[]) =>
    lessons.filter((l) => !p.lessons[l]).reduce((n, l) => n + (cat.lessons[l]?.minutes ?? 0), 0);

  const describe = (step: PathStep): Omit<StepView, 'index' | 'section' | 'locked' | 'step'> => {
    if (step.kind === 'lab') {
      const x = cat.exercises[step.ref];
      const lesson = x && cat.lessons[x.lesson];
      if (lesson) seen([lesson.id]);
      const done = stepDone(p, step);
      return {
        title: x?.title ?? step.ref,
        to: lesson ? `/courses/${lesson.course}/lessons/${lesson.id}` : '/catalog',
        done,
        visible: !!lesson && canSeeCourse(state, tenant, user, lesson.course),
        minutesLeft: done ? 0 : (lesson?.minutes ?? 0),
      };
    }
    const course = cat.courses[step.ref];
    const visible = !!course && canSeeCourse(state, tenant, user, course.id);
    if (step.kind === 'session') {
      const sessions = Object.values(classroom.sessions).filter(
        (s) => s.course === step.ref && !s.cancelled && learnersOf(state, s).includes(user),
      );
      const done = sessions.some((s) => {
        const status = classroom.attendance[s.id]?.[user]?.status;
        return !!status && ATTENDED.has(status);
      });
      const session = sessions
        .filter((s) => Date.parse(s.end) >= now)
        .sort((a, b) => a.start.localeCompare(b.start))[0];
      return {
        title: course?.title ?? step.ref,
        to: session ? `/sessions/${session.id}` : `/courses/${step.ref}`,
        done,
        visible,
        minutesLeft: 0,
        ...(session ? { session } : {}),
      };
    }
    const lessons = course?.lessons ?? [];
    seen(lessons);
    const done = stepDone(p, step);
    const open = lessons
      .filter((l) => !p.lessons[l])
      .find((l) => lessonStatus(state, tenant, user, l).unlocked);
    return {
      title: course?.title ?? step.ref,
      to: open && !done ? `/courses/${step.ref}/lessons/${open}` : `/courses/${step.ref}`,
      done,
      visible,
      minutesLeft: done ? 0 : minutesOf(lessons),
    };
  };

  const steps: StepView[] = [];
  let blocked = false;
  let index = 0;
  for (const section of path.sections) {
    for (const step of section.steps) {
      const view = describe(step);
      steps.push({
        ...view,
        step,
        index: index++,
        section: section.id,
        locked: path.order === 'sequential' && blocked,
      });
      if (!step.optional && step.kind !== 'session' && !view.done) blocked = true;
    }
  }
  const required = steps.filter((s) => !s.step.optional && s.step.kind !== 'session');
  const open = steps.filter((s) => !s.done && !s.locked && s.visible);
  const next = open.find((s) => required.includes(s)) ?? open[0];
  return {
    steps,
    done: required.filter((s) => s.done).length,
    total: required.length,
    completed: !!p.paths?.[path.id] || pathDone(path, p),
    ...(next ? { next } : {}),
    minutesLeft: steps.filter((s) => !s.step.optional).reduce((n, s) => n + s.minutesLeft, 0),
    ...(lastActivity ? { lastActivity } : {}),
  };
}

/** The started, unfinished path worked on last, with its next step. */
export function pathToContinue(state: StateView, tenant: string, user: string, now: number) {
  return Object.values(catalogOf(state).paths)
    .filter((x) => x.tenant === tenant && canSeePath(state, tenant, user, x.id))
    .map((path) => ({ path, progress: pathProgressOf(state, tenant, user, path, now) }))
    .filter(({ progress }) => !progress.completed && progress.next && progress.lastActivity)
    .sort((a, b) => b.progress.lastActivity!.localeCompare(a.progress.lastActivity!))[0];
}
