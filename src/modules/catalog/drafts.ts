import type { EventDraft, Locale, RequirementExpr } from '@/core';
import type { TranslationPayload } from './translation';
import type { Block, PathContent } from './types';

const ctx = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });
const course = (id: string) => ({ kind: 'course', id });
const lesson = (id: string) => ({ kind: 'lesson', id });
const exercise = (id: string) => ({ kind: 'exercise', id });
const path = (id: string) => ({ kind: 'path', id });

const draft = (
  type: string,
  actor: string,
  tenant: string,
  object: { kind: string; id: string },
  payload?: unknown,
): EventDraft => ({
  type,
  actor,
  object,
  context: ctx(tenant),
  ...(payload !== undefined ? { payload } : {}),
});

export const catalogDrafts = {
  createCourse: (
    actor: string,
    tenant: string,
    id: string,
    info: { title: string; summary?: string; language?: Locale },
  ) => draft('catalog.course.created', actor, tenant, course(id), { summary: '', ...info }),
  updateCourse: (
    actor: string,
    tenant: string,
    id: string,
    settings: {
      title: string;
      summary?: string;
      sequential?: boolean;
      language?: Locale;
      requires?: RequirementExpr | null;
    },
  ) => draft('catalog.course.updated', actor, tenant, course(id), settings),
  publishCourse: (actor: string, tenant: string, id: string) =>
    draft('catalog.course.published', actor, tenant, course(id)),
  unpublishCourse: (actor: string, tenant: string, id: string) =>
    draft('catalog.course.unpublished', actor, tenant, course(id)),
  archiveCourse: (actor: string, tenant: string, id: string) =>
    draft('catalog.course.archived', actor, tenant, course(id)),
  reorderLessons: (actor: string, tenant: string, id: string, lessons: string[]) =>
    draft('catalog.course.lessonsReordered', actor, tenant, course(id), { lessons }),

  createLesson: (actor: string, tenant: string, courseId: string, id: string, title: string) =>
    draft('catalog.lesson.created', actor, tenant, lesson(id), { course: courseId, title }),
  updateLesson: (
    actor: string,
    tenant: string,
    id: string,
    content: {
      title: string;
      blocks: Block[];
      requires?: RequirementExpr | null;
      minutes?: number;
    },
  ) => draft('catalog.lesson.updated', actor, tenant, lesson(id), content),
  removeLesson: (actor: string, tenant: string, id: string) =>
    draft('catalog.lesson.removed', actor, tenant, lesson(id)),

  createExercise: (
    actor: string,
    tenant: string,
    lessonId: string,
    id: string,
    content: { title: string; kind: string; spec: unknown },
  ) =>
    draft('catalog.exercise.created', actor, tenant, exercise(id), {
      lesson: lessonId,
      ...content,
    }),
  updateExercise: (
    actor: string,
    tenant: string,
    id: string,
    content: { title: string; kind: string; spec: unknown },
  ) => draft('catalog.exercise.updated', actor, tenant, exercise(id), content),
  removeExercise: (actor: string, tenant: string, id: string) =>
    draft('catalog.exercise.removed', actor, tenant, exercise(id)),

  createPath: (
    actor: string,
    tenant: string,
    id: string,
    info: { title: string; summary?: string; language?: Locale } & PathContent,
  ) => draft('catalog.path.created', actor, tenant, path(id), { summary: '', ...info }),
  updatePath: (
    actor: string,
    tenant: string,
    id: string,
    info: { title: string; summary?: string; language?: Locale } & PathContent,
  ) => draft('catalog.path.updated', actor, tenant, path(id), info),
  publishPath: (actor: string, tenant: string, id: string) =>
    draft('catalog.path.published', actor, tenant, path(id)),
  unpublishPath: (actor: string, tenant: string, id: string) =>
    draft('catalog.path.unpublished', actor, tenant, path(id)),
  archivePath: (actor: string, tenant: string, id: string) =>
    draft('catalog.path.archived', actor, tenant, path(id)),

  /** A PDF for a lesson; `data` is its base64. */
  addAttachment: (
    actor: string,
    tenant: string,
    id: string,
    file: { lesson: string; name: string; size: number; data: string },
  ) => draft('catalog.attachment.added', actor, tenant, { kind: 'attachment', id }, file),

  /** `item` is the course, lesson, exercise or path the texts belong to. */
  saveTranslation: (
    actor: string,
    tenant: string,
    item: { kind: 'course' | 'lesson' | 'exercise' | 'path'; id: string },
    payload: TranslationPayload,
  ) => draft('catalog.translation.saved', actor, tenant, item, payload),
  publishTranslation: (
    actor: string,
    tenant: string,
    item: { kind: 'course' | 'path'; id: string },
    locale: Locale,
  ) => draft('catalog.translation.published', actor, tenant, item, { locale }),
  unpublishTranslation: (
    actor: string,
    tenant: string,
    item: { kind: 'course' | 'path'; id: string },
    locale: Locale,
  ) => draft('catalog.translation.unpublished', actor, tenant, item, { locale }),

  attempt: (actor: string, tenant: string, exerciseId: string, answer: unknown) =>
    draft('catalog.exercise.attempted', actor, tenant, exercise(exerciseId), answer),
  completeLesson: (actor: string, tenant: string, courseId: string, lessonId: string) =>
    draft('catalog.lesson.completed', actor, tenant, lesson(lessonId), { course: courseId }),
};
