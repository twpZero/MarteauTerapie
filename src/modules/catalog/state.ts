import {
  defineProjection,
  meets,
  type DomainEvent,
  type Locale,
  type RequirementExpr,
  type StateView,
} from '@/core';
import { canAccess } from '../access';
import type {
  Attachment,
  Block,
  CatalogState,
  Course,
  Exercise,
  ExerciseKind,
  Grade,
  LearningPath,
  Lesson,
  PathContent,
  PathOrder,
  PathSection,
  PathStep,
  Progress,
} from './types';
import type { TranslationPayload } from './translation';

export const CATALOG = 'catalog';
export const catalogOf = (state: StateView) => state.get<CatalogState>(CATALOG);
export const progressKey = (tenant: string, user: string) => `${tenant}|${user}`;
const EMPTY: Progress = { lessons: {}, courses: {}, paths: {}, exercises: {} };

export function progressOf(state: StateView, tenant: string, user: string): Progress {
  return catalogOf(state).progress[progressKey(tenant, user)] ?? EMPTY;
}

// ---- paths ------------------------------------------------------------------

/**
 * Sections, order and courses of a path from what was authored. A path that only lists
 * courses becomes one untitled section of required course steps, open in any order.
 */
export function pathContent(p: PathContent): {
  sections: PathSection[];
  order: PathOrder;
  courses: string[];
} {
  const sections: PathSection[] = p.sections
    ? p.sections.map((x) => ({
        id: x.id,
        title: x.title.trim(),
        steps: x.steps.map((st): PathStep => ({
          kind: st.kind,
          ref: st.ref,
          ...(st.optional || st.kind === 'session' ? { optional: true } : {}),
        })),
      }))
    : [{ id: 'main', title: '', steps: (p.courses ?? []).map((ref) => ({ kind: 'course', ref })) }];
  const courses = [
    ...new Set(
      sections.flatMap((x) => x.steps.filter((st) => st.kind === 'course').map((st) => st.ref)),
    ),
  ];
  return { sections, order: p.order ?? 'free', courses };
}

/** Every step of a path, in order. */
export const stepsOf = (path: LearningPath): PathStep[] => path.sections.flatMap((x) => x.steps);

/** Steps that complete the path: required courses and labs. */
export const requiredSteps = (path: LearningPath): PathStep[] =>
  stepsOf(path).filter((st) => !st.optional && st.kind !== 'session');

/** Done from shared progress alone: courses completed, labs passed. Not sessions. */
export function stepDone(progress: Progress, step: PathStep): boolean {
  if (step.kind === 'course') return !!progress.courses[step.ref];
  if (step.kind === 'lab') return !!progress.exercises[step.ref]?.passed;
  return false;
}

/** Every required step done (a path with none is never done). */
export function pathDone(path: LearningPath, progress: Progress): boolean {
  const required = requiredSteps(path);
  return required.length > 0 && required.every((st) => stepDone(progress, st));
}

// ---- payloads ---------------------------------------------------------------

export interface AttachmentPayload {
  lesson: string;
  name: string;
  size: number;
  data: string;
}

export interface CourseInfo {
  title: string;
  summary: string;
  /** Language it is written in. */
  language?: Locale;
}
export interface CourseSettings extends CourseInfo {
  sequential?: boolean;
  requires?: RequirementExpr | null;
}
export interface LessonContent {
  title: string;
  blocks: Block[];
  requires?: RequirementExpr | null;
  /** Standard duration in minutes: the time the lesson is expected to take. */
  minutes?: number;
}
export interface ExerciseContent {
  title: string;
  kind: string;
  spec: unknown;
}

// ---- projection -------------------------------------------------------------

type Entities = 'courses' | 'lessons' | 'exercises' | 'paths';

function patch<K extends Entities>(
  s: CatalogState,
  kind: K,
  id: string,
  f: (x: CatalogState[K][string]) => CatalogState[K][string],
): CatalogState {
  const current = s[kind][id];
  return current
    ? { ...s, [kind]: { ...s[kind], [id]: f(current as CatalogState[K][string]) } }
    : s;
}

const written = (p: CourseInfo) => (p.language ? { language: p.language } : {});

const withRequires = <T extends { requires?: RequirementExpr }>(
  x: T,
  r: RequirementExpr | null | undefined,
): T => {
  if (r === undefined) return x;
  const { requires: _old, ...rest } = x;
  return (r === null ? rest : { ...rest, requires: r }) as T;
};

function updateProgress(
  s: CatalogState,
  e: DomainEvent,
  f: (p: Progress) => Progress,
): CatalogState {
  const key = progressKey(e.context.tenant, e.actor);
  return { ...s, progress: { ...s.progress, [key]: f(s.progress[key] ?? EMPTY) } };
}

export function createCatalogProjection(kinds: Record<string, ExerciseKind>) {
  const passages = (kind: string, spec: unknown) => ({
    passages: kinds[kind]?.texts?.(spec) ?? [],
  });
  return defineProjection<CatalogState>({
    name: CATALOG,
    initial: () => ({
      courses: {},
      lessons: {},
      exercises: {},
      paths: {},
      attachments: {},
      translations: {},
      progress: {},
      grades: {},
    }),
    apply: (s, e) => {
      const id = e.object.id;
      const tenant = e.context.tenant;
      switch (e.type) {
        case 'catalog.course.created': {
          const p = e.payload as CourseInfo;
          const course: Course = {
            id,
            tenant,
            title: p.title.trim(),
            summary: p.summary?.trim() ?? '',
            owner: e.actor,
            published: false,
            archived: false,
            lessons: [],
            sequential: false,
            ...written(p),
            updatedAt: e.time,
          };
          return { ...s, courses: { ...s.courses, [id]: course } };
        }
        case 'catalog.course.updated': {
          const p = e.payload as CourseSettings;
          return patch(s, 'courses', id, (c) =>
            withRequires(
              {
                ...c,
                title: p.title.trim(),
                summary: p.summary?.trim() ?? c.summary,
                sequential: p.sequential ?? c.sequential,
                ...written(p),
                updatedAt: e.time,
              },
              p.requires,
            ),
          );
        }
        case 'catalog.course.published':
          return patch(s, 'courses', id, (c) => ({ ...c, published: true }));
        case 'catalog.course.unpublished':
          return patch(s, 'courses', id, (c) => ({ ...c, published: false }));
        case 'catalog.course.archived':
          return patch(s, 'courses', id, (c) => ({ ...c, archived: true, published: false }));
        case 'catalog.course.lessonsReordered':
          return patch(s, 'courses', id, (c) => ({
            ...c,
            lessons: (e.payload as { lessons: string[] }).lessons,
          }));

        case 'catalog.lesson.created': {
          const p = e.payload as { course: string; title: string };
          const lesson: Lesson = {
            id,
            tenant,
            course: p.course,
            title: p.title.trim(),
            blocks: [],
            exercises: [],
          };
          const next = { ...s, lessons: { ...s.lessons, [id]: lesson } };
          return patch(next, 'courses', p.course, (c) => ({ ...c, lessons: [...c.lessons, id] }));
        }
        case 'catalog.lesson.updated': {
          const p = e.payload as LessonContent;
          return patch(s, 'lessons', id, ({ minutes: _old, ...l }) =>
            withRequires(
              {
                ...l,
                title: p.title.trim(),
                blocks: p.blocks,
                ...(p.minutes ? { minutes: p.minutes } : {}),
              },
              p.requires,
            ),
          );
        }
        case 'catalog.attachment.added': {
          const p = e.payload as AttachmentPayload;
          const attachment: Attachment = {
            id,
            tenant,
            lesson: p.lesson,
            name: p.name.trim(),
            size: p.size,
            data: p.data,
            by: e.actor,
            at: e.time,
          };
          return { ...s, attachments: { ...s.attachments, [id]: attachment } };
        }
        case 'catalog.lesson.removed': {
          const lesson = s.lessons[id];
          if (!lesson) return s;
          const { [id]: _gone, ...lessons } = s.lessons;
          return patch({ ...s, lessons }, 'courses', lesson.course, (c) => ({
            ...c,
            lessons: c.lessons.filter((l) => l !== id),
          }));
        }

        case 'catalog.exercise.created': {
          const p = e.payload as ExerciseContent & { lesson: string };
          const exercise: Exercise = {
            id,
            tenant,
            lesson: p.lesson,
            title: p.title.trim(),
            kind: p.kind,
            spec: p.spec,
            ...passages(p.kind, p.spec),
          };
          const next = { ...s, exercises: { ...s.exercises, [id]: exercise } };
          return patch(next, 'lessons', p.lesson, (l) => ({
            ...l,
            exercises: [...l.exercises, id],
          }));
        }
        case 'catalog.exercise.updated': {
          const p = e.payload as Omit<ExerciseContent, 'kind'>;
          return patch(s, 'exercises', id, (x) => ({
            ...x,
            title: p.title.trim(),
            spec: p.spec,
            ...passages(x.kind, p.spec),
          }));
        }
        case 'catalog.exercise.removed': {
          const exercise = s.exercises[id];
          if (!exercise) return s;
          const { [id]: _gone, ...exercises } = s.exercises;
          return patch({ ...s, exercises }, 'lessons', exercise.lesson, (l) => ({
            ...l,
            exercises: l.exercises.filter((x) => x !== id),
          }));
        }

        case 'catalog.path.created': {
          const p = e.payload as CourseInfo & PathContent;
          const path: LearningPath = {
            id,
            tenant,
            title: p.title.trim(),
            summary: p.summary?.trim() ?? '',
            owner: e.actor,
            ...pathContent(p),
            ...written(p),
            published: false,
            archived: false,
          };
          return { ...s, paths: { ...s.paths, [id]: path } };
        }
        case 'catalog.path.updated': {
          const p = e.payload as CourseInfo & PathContent;
          return patch(s, 'paths', id, (x) => ({
            ...x,
            title: p.title.trim(),
            summary: p.summary?.trim() ?? x.summary,
            ...pathContent(p),
            ...written(p),
          }));
        }
        case 'catalog.path.published':
          return patch(s, 'paths', id, (x) => ({ ...x, published: true }));
        case 'catalog.path.unpublished':
          return patch(s, 'paths', id, (x) => ({ ...x, published: false }));
        case 'catalog.path.archived':
          return patch(s, 'paths', id, (x) => ({ ...x, archived: true, published: false }));

        // ---- translations ----
        case 'catalog.translation.saved': {
          const p = e.payload as TranslationPayload;
          const item = s.translations?.[id] ?? {};
          const texts = { ...item[p.locale] };
          for (const [key, v] of Object.entries(p.texts)) {
            if (!v.text.trim()) delete texts[key];
            else {
              texts[key] = {
                text: v.text.trim(),
                from: v.from,
                ...(v.suggested ? { suggested: true } : {}),
                by: e.actor,
                at: e.time,
              };
            }
          }
          return {
            ...s,
            translations: { ...s.translations, [id]: { ...item, [p.locale]: texts } },
          };
        }
        case 'catalog.translation.published':
        case 'catalog.translation.unpublished': {
          const { locale } = e.payload as { locale: Locale };
          const set = <T extends { languages?: Locale[] }>(x: T): T => ({
            ...x,
            languages: [
              ...(x.languages ?? []).filter((l) => l !== locale),
              ...(e.type === 'catalog.translation.published' ? [locale] : []),
            ],
          });
          return patch(patch(s, 'courses', id, set), 'paths', id, set);
        }

        // ---- learners ----
        case 'catalog.exercise.attempted': {
          const exercise = s.exercises[id];
          const kind = exercise && kinds[exercise.kind];
          const grade: Grade = kind
            ? kind.grade(exercise.spec, e.payload)
            : { score: 0, success: false };
          const next = { ...s, grades: { ...s.grades, [e.id]: grade } };
          return updateProgress(next, e, (p) => {
            const before = p.exercises[id] ?? { attempts: 0, best: 0, passed: false };
            return {
              ...p,
              exercises: {
                ...p.exercises,
                [id]: {
                  attempts: before.attempts + 1,
                  best: Math.max(before.best, grade.score),
                  passed: before.passed || grade.success,
                },
              },
            };
          });
        }
        case 'catalog.exercise.passed': {
          // Exercises passed outside attempts (labs) carry their score.
          const score = typeof e.result?.score === 'number' ? e.result.score : 0;
          return updateProgress(s, e, (p) => {
            const before = p.exercises[id] ?? { attempts: 0, best: 0, passed: false };
            if (before.passed) return p;
            const after = { ...before, passed: true, best: Math.max(before.best, score) };
            return { ...p, exercises: { ...p.exercises, [id]: after } };
          });
        }
        case 'catalog.lesson.completed':
          return updateProgress(s, e, (p) => ({ ...p, lessons: { ...p.lessons, [id]: e.time } }));
        case 'catalog.course.completed':
          return updateProgress(s, e, (p) => ({ ...p, courses: { ...p.courses, [id]: e.time } }));
        case 'catalog.path.completed':
          return updateProgress(s, e, (p) => ({
            ...p,
            paths: { ...(p.paths ?? {}), [id]: e.time },
          }));
        default:
          return s;
      }
    },
  });
}

// ---- selectors used by authorization, rules and the UI ---------------------

export function courseOf(state: StateView, tenant: string, id: string): Course | undefined {
  const c = catalogOf(state).courses[id];
  return c && c.tenant === tenant ? c : undefined;
}
export function lessonOf(state: StateView, tenant: string, id: string): Lesson | undefined {
  const l = catalogOf(state).lessons[id];
  return l && l.tenant === tenant ? l : undefined;
}
export function exerciseOf(state: StateView, tenant: string, id: string): Exercise | undefined {
  const x = catalogOf(state).exercises[id];
  return x && x.tenant === tenant ? x : undefined;
}
export function attachmentOf(state: StateView, tenant: string, id: string): Attachment | undefined {
  const a = catalogOf(state).attachments?.[id];
  return a && a.tenant === tenant ? a : undefined;
}
export function pathOf(state: StateView, tenant: string, id: string): LearningPath | undefined {
  const p = catalogOf(state).paths[id];
  return p && p.tenant === tenant ? p : undefined;
}

const courseRef = (id: string) => ({ kind: 'course', id });

export function canEditCourse(
  state: StateView,
  tenant: string,
  user: string,
  courseId: string,
): boolean {
  const c = courseOf(state, tenant, courseId);
  return !!c && !c.archived && canAccess(state, tenant, user, courseRef(courseId), 'edit');
}

/** Visible to a learner: published and shared with them, or editable by them (preview). */
export function canSeeCourse(
  state: StateView,
  tenant: string,
  user: string,
  courseId: string,
): boolean {
  const c = courseOf(state, tenant, courseId);
  if (!c || c.archived) return false;
  if (canAccess(state, tenant, user, courseRef(courseId), 'edit')) return true;
  return c.published && canAccess(state, tenant, user, courseRef(courseId), 'view');
}

export function canSeePath(
  state: StateView,
  tenant: string,
  user: string,
  pathId: string,
): boolean {
  const p = pathOf(state, tenant, pathId);
  if (!p || p.archived) return false;
  const ref = { kind: 'path', id: pathId };
  if (canAccess(state, tenant, user, ref, 'edit')) return true;
  return p.published && canAccess(state, tenant, user, ref, 'view');
}

export interface LockStatus {
  unlocked: boolean;
  missing: { kind: string; ref: string; min?: number }[];
}

export function courseStatus(
  state: StateView,
  tenant: string,
  user: string,
  courseId: string,
): LockStatus {
  const c = courseOf(state, tenant, courseId);
  if (!c) return { unlocked: false, missing: [] };
  const { ok, missing } = meets(state, c.requires, { tenant, user });
  return { unlocked: ok, missing };
}

export function lessonStatus(
  state: StateView,
  tenant: string,
  user: string,
  lessonId: string,
): LockStatus {
  const l = lessonOf(state, tenant, lessonId);
  const c = l && courseOf(state, tenant, l.course);
  if (!l || !c) return { unlocked: false, missing: [] };
  const course = courseStatus(state, tenant, user, c.id);
  if (!course.unlocked) return course;
  const index = c.lessons.indexOf(l.id);
  const previous = c.sequential && index > 0 ? c.lessons[index - 1] : undefined;
  const requires: RequirementExpr | undefined =
    previous && l.requires
      ? { all: [{ kind: 'completed', ref: previous }, l.requires] }
      : previous
        ? { kind: 'completed', ref: previous }
        : l.requires;
  const { ok, missing } = meets(state, requires, { tenant, user });
  return { unlocked: ok, missing };
}

/** May this user record learning activity in this lesson right now? */
export function canLearn(
  state: StateView,
  tenant: string,
  user: string,
  lessonId: string,
): boolean {
  const l = lessonOf(state, tenant, lessonId);
  return (
    !!l &&
    canSeeCourse(state, tenant, user, l.course) &&
    lessonStatus(state, tenant, user, lessonId).unlocked
  );
}

export function lessonExercisesPassed(
  state: StateView,
  tenant: string,
  user: string,
  lessonId: string,
): boolean {
  const l = lessonOf(state, tenant, lessonId);
  const p = progressOf(state, tenant, user);
  return !!l && l.exercises.every((x) => p.exercises[x]?.passed);
}

export function courseProgress(state: StateView, tenant: string, user: string, courseId: string) {
  const c = courseOf(state, tenant, courseId);
  const p = progressOf(state, tenant, user);
  const done = c ? c.lessons.filter((l) => p.lessons[l]).length : 0;
  const total = c?.lessons.length ?? 0;
  return { done, total, completed: !!(c && p.courses[c.id]) };
}

/** "completed" requirement kind: course, lesson, exercise or path. */
export function completedProgress(
  state: StateView,
  tenant: string,
  user: string,
  ref: string,
): boolean {
  const s = catalogOf(state);
  const p = progressOf(state, tenant, user);
  if (s.courses[ref]) return !!p.courses[ref];
  if (s.lessons[ref]) return !!p.lessons[ref];
  if (s.exercises[ref]) return !!p.exercises[ref]?.passed;
  if (p.paths?.[ref]) return true;
  // A path assembled after its steps were done counts as done for unlocking,
  // even before a step completion records the path.completed event.
  const path = s.paths[ref];
  return !!path && pathDone(path, p);
}

/**
 * Paths that have this course or lab as a required step and that the user has now done,
 * without having completed them before.
 */
export function pathsCompletedBy(
  state: StateView,
  tenant: string,
  user: string,
  ref: string,
): string[] {
  const p = progressOf(state, tenant, user);
  return Object.values(catalogOf(state).paths)
    .filter(
      (x) =>
        x.tenant === tenant &&
        !x.archived &&
        !p.paths?.[x.id] &&
        requiredSteps(x).some((st) => st.ref === ref) &&
        pathDone(x, p),
    )
    .map((x) => x.id)
    .sort();
}
