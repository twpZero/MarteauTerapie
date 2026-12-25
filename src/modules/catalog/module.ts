import {
  defineModule,
  isLocale,
  requirementErrors,
  Verbs,
  type DomainEvent,
  type StateView,
} from '@/core';
import { canAccess } from '../access';
import { can } from '../tenancy';
import {
  canEditCourse,
  canLearn,
  catalogOf,
  completedProgress,
  courseOf,
  createCatalogProjection,
  exerciseOf,
  lessonExercisesPassed,
  lessonOf,
  pathContent,
  pathOf,
  pathsCompletedBy,
  progressOf,
  attachmentOf,
  type AttachmentPayload,
  type CourseSettings,
  type ExerciseContent,
  type LessonContent,
} from './state';
import { gameErrors, jsonBytes, MAX_CONTENT_BYTES } from './games';
import {
  itemOf,
  localeErrors,
  translationErrors,
  translationFits,
  type TranslationPayload,
} from './translation';
import {
  MAX_PDF_BYTES,
  MAX_SECTIONS,
  MAX_STEPS,
  PATH_ORDERS,
  STEP_KINDS,
  type Block,
  type ExerciseKind,
  type PathContent,
  type PathSection,
} from './types';

// ---- validation -----------------------------------------------------------------

/** A whole number of minutes, up to a day. */
const isMinutes = (v: unknown) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1440;

const text = (v: unknown, field: string, max: number, required = true): string[] => {
  if (v === undefined && !required) return [];
  if (typeof v !== 'string' || (required && !v.trim())) return [`${field} is required`];
  return v.length > max ? [`${field} must be at most ${max} characters`] : [];
};

const infoErrors = (p: unknown) => {
  const v = p as { title?: unknown; summary?: unknown; language?: unknown };
  return [
    ...text(v.title, 'title', 120),
    ...text(v.summary, 'summary', 1000, false),
    ...(v.language === undefined || isLocale(v.language) ? [] : ['unknown language']),
  ];
};

/** Content was once labelled internal or external: older events keep the label, ignored. */
const legacyClassificationErrors = (p: unknown) => {
  const c = (p as { classification?: unknown }).classification;
  return c === undefined || c === 'internal' || c === 'external'
    ? []
    : ['classification is no longer used'];
};

const isId = (v: unknown) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);

/** Either a list of courses (older paths) or sections of steps, with an order. */
function pathErrors(p: unknown): string[] {
  const v = p as { courses?: unknown; sections?: unknown; order?: unknown };
  const errors: string[] = [];
  if (v.order !== undefined && !PATH_ORDERS.includes(v.order as never)) {
    errors.push('order must be free or sequential');
  }
  if (v.sections === undefined) {
    return Array.isArray(v.courses) && v.courses.every((c) => typeof c === 'string')
      ? errors
      : [...errors, 'courses must be a list'];
  }
  if (!Array.isArray(v.sections)) return [...errors, 'sections must be a list'];
  if (v.sections.length > MAX_SECTIONS) errors.push(`a path has at most ${MAX_SECTIONS} sections`);
  const sections = v.sections as Partial<PathSection>[];
  if (
    sections.reduce((n, x) => n + (Array.isArray(x?.steps) ? x.steps.length : 0), 0) > MAX_STEPS
  ) {
    errors.push(`a path has at most ${MAX_STEPS} steps`);
  }
  const ids = new Set<string>();
  sections.forEach((x, i) => {
    if (!isId(x?.id) || ids.has(x.id!)) errors.push(`section ${i + 1} needs its own id`);
    else ids.add(x.id!);
    errors.push(...text(x?.title, `section ${i + 1} title`, 120, false));
    if (typeof x?.title !== 'string') errors.push(`section ${i + 1} title is required`);
    if (!Array.isArray(x?.steps)) return errors.push(`section ${i + 1} steps must be a list`);
    x.steps.forEach((st, j) => {
      const at = `step ${j + 1} of section ${i + 1}`;
      if (!STEP_KINDS.includes(st?.kind)) errors.push(`${at} must be a course, a lab or a session`);
      if (typeof st?.ref !== 'string' || !st.ref || st.ref.length > 200) {
        errors.push(`${at} needs a ref`);
      }
      if (st?.optional !== undefined && typeof st.optional !== 'boolean') {
        errors.push(`${at}: optional must be true or false`);
      }
    });
  });
  return errors;
}

/** Bytes of a base64 string, or -1 when it isn't base64. */
export function base64Bytes(data: string): number {
  if (data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) return -1;
  return (data.length / 4) * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
}

function attachmentErrors(p: unknown): string[] {
  const v = p as Partial<AttachmentPayload>;
  const errors = [...text(v.lesson, 'lesson', 200), ...text(v.name, 'name', 200)];
  if (typeof v.data !== 'string') return [...errors, 'data is required'];
  const bytes = base64Bytes(v.data);
  if (bytes < 0) return [...errors, 'data must be base64'];
  if (bytes > MAX_PDF_BYTES) errors.push(`a document is at most ${MAX_PDF_BYTES / 1_000_000} MB`);
  // "%PDF-" in base64
  if (!v.data.startsWith('JVBERi0')) errors.push('only PDF documents can be added');
  if (v.size !== bytes) errors.push('size must match the data');
  return errors;
}

function blocksErrors(blocks: unknown): string[] {
  if (!Array.isArray(blocks)) return ['blocks must be a list'];
  if (blocks.length > 100) return ['a lesson has at most 100 blocks'];
  if (jsonBytes(blocks) > MAX_CONTENT_BYTES) {
    return [`a lesson is at most ${MAX_CONTENT_BYTES / 1000} KB, games included`];
  }
  return (blocks as Partial<Block>[]).flatMap((b, i) => {
    if (typeof b?.id !== 'string') return [`block ${i + 1} needs an id`];
    if (b.type === 'text') return text(b.markdown, `block ${i + 1} text`, 20000);
    if (b.type === 'video') {
      return typeof b.url === 'string' && /^https:\/\/\S{1,500}$/.test(b.url)
        ? []
        : [`block ${i + 1} video must be an https URL`];
    }
    if (b.type === 'pdf') {
      return [
        ...text(b.title, `block ${i + 1} document title`, 120),
        ...(typeof b.attachment === 'string' ? [] : [`block ${i + 1} needs a document`]),
      ];
    }
    if (b.type === 'game') {
      return [
        ...text(b.title, `block ${i + 1} game title`, 120),
        ...gameErrors(b.html, b.height, `block ${i + 1} game`),
      ];
    }
    return [`block ${i + 1} has an unknown type`];
  });
}

// ---- authorization helpers --------------------------------------------------------

const tenantOf = (e: DomainEvent) => e.context.tenant;
const editsCourse = (e: DomainEvent, state: StateView, courseId = e.object.id) =>
  canEditCourse(state, tenantOf(e), e.actor, courseId);
const editsLesson = (e: DomainEvent, state: StateView) => {
  const l = lessonOf(state, tenantOf(e), e.object.id);
  return !!l && editsCourse(e, state, l.course);
};
const editsExercise = (e: DomainEvent, state: StateView) => {
  const x = exerciseOf(state, tenantOf(e), e.object.id);
  const l = x && lessonOf(state, tenantOf(e), x.lesson);
  return !!l && editsCourse(e, state, l.course);
};
const editsPath = (e: DomainEvent, state: StateView) =>
  !!pathOf(state, tenantOf(e), e.object.id) &&
  canAccess(state, tenantOf(e), e.actor, { kind: 'path', id: e.object.id }, 'edit');
/** What a translation is about: a course or one of its parts, or a path. */
const editsItem = (e: DomainEvent, state: StateView) =>
  editsCourse(e, state) || editsLesson(e, state) || editsExercise(e, state) || editsPath(e, state);
/** Every step points at a course, or a lab, of the same organisation. */
const stepsExist = (e: DomainEvent, state: StateView) =>
  pathContent(e.payload as PathContent)
    .sections.flatMap((x) => x.steps)
    .every((st) =>
      st.kind === 'lab'
        ? exerciseOf(state, tenantOf(e), st.ref)?.kind === 'lab'
        : !!courseOf(state, tenantOf(e), st.ref),
    );
const unused = (e: DomainEvent, state: StateView) => {
  const s = catalogOf(state);
  const id = e.object.id;
  return (
    !s.courses[id] && !s.lessons[id] && !s.exercises[id] && !s.paths[id] && !s.attachments?.[id]
  );
};
/** PDF blocks point at documents added to this very lesson. */
const documentsOfLesson = (e: DomainEvent, state: StateView) =>
  ((e.payload as { blocks?: Block[] }).blocks ?? []).every(
    (b) =>
      b.type !== 'pdf' || attachmentOf(state, tenantOf(e), b.attachment)?.lesson === e.object.id,
  );
const onlyRules = () => false;

const ctx = '{{event.context.tenant}}';

export function createCatalogModule(kinds: Record<string, ExerciseKind>) {
  const exerciseErrors = (p: unknown): string[] => {
    const v = p as Partial<ExerciseContent>;
    const kind = typeof v.kind === 'string' ? kinds[v.kind] : undefined;
    if (!kind) return [`unknown exercise kind: ${String(v.kind)}`];
    if (jsonBytes(v.spec) > MAX_CONTENT_BYTES) {
      return [`an exercise is at most ${MAX_CONTENT_BYTES / 1000} KB`];
    }
    return [...text(v.title, 'title', 120), ...kind.validate(v.spec)];
  };

  return defineModule({
    id: 'catalog',
    eventTypes: {
      // ---- authoring: courses ----
      'catalog.course.created': {
        verb: Verbs.created,
        validate: (p) => [...infoErrors(p), ...legacyClassificationErrors(p)],
        authorize: (e, state) =>
          unused(e, state) && can(state, tenantOf(e), e.actor, 'content.author'),
      },
      'catalog.course.updated': {
        verb: Verbs.updated,
        validate: (p) => [...infoErrors(p), ...requirementErrors((p as CourseSettings).requires)],
        authorize: (e, state) => editsCourse(e, state),
      },
      'catalog.course.published': {
        verb: Verbs.updated,
        authorize: (e, state) => editsCourse(e, state),
      },
      'catalog.course.unpublished': {
        verb: Verbs.updated,
        authorize: (e, state) => editsCourse(e, state),
      },
      'catalog.course.archived': {
        verb: Verbs.deleted,
        authorize: (e, state) => editsCourse(e, state),
      },
      'catalog.course.lessonsReordered': {
        verb: Verbs.updated,
        validate: (p) =>
          Array.isArray((p as { lessons?: unknown }).lessons) ? [] : ['lessons must be a list'],
        authorize: (e, state) => {
          const c = courseOf(state, tenantOf(e), e.object.id);
          const next = (e.payload as { lessons: string[] }).lessons;
          const same =
            !!c && next.length === c.lessons.length && c.lessons.every((l) => next.includes(l));
          return same && editsCourse(e, state);
        },
      },

      // ---- authoring: lessons and exercises ----
      'catalog.lesson.created': {
        verb: Verbs.created,
        validate: (p) => [
          ...text((p as { title?: unknown }).title, 'title', 120),
          ...text((p as { course?: unknown }).course, 'course', 200),
        ],
        authorize: (e, state) =>
          unused(e, state) && editsCourse(e, state, (e.payload as { course: string }).course),
      },
      'catalog.lesson.updated': {
        verb: Verbs.updated,
        validate: (p) => {
          const v = p as Partial<LessonContent>;
          return [
            ...text(v.title, 'title', 120),
            ...blocksErrors(v.blocks),
            ...requirementErrors(v.requires),
            ...(v.minutes === undefined || isMinutes(v.minutes) ? [] : ['minutes']),
          ];
        },
        authorize: (e, state) => editsLesson(e, state) && documentsOfLesson(e, state),
      },
      'catalog.attachment.added': {
        verb: Verbs.created,
        validate: attachmentErrors,
        authorize: (e, state) => {
          const l = lessonOf(state, tenantOf(e), (e.payload as AttachmentPayload).lesson);
          return unused(e, state) && !!l && editsCourse(e, state, l.course);
        },
      },
      'catalog.lesson.removed': { verb: Verbs.deleted, authorize: editsLesson },
      'catalog.exercise.created': {
        verb: Verbs.created,
        validate: (p) => [
          ...exerciseErrors(p),
          ...text((p as { lesson?: unknown }).lesson, 'lesson', 200),
        ],
        authorize: (e, state) => {
          const l = lessonOf(state, tenantOf(e), (e.payload as { lesson: string }).lesson);
          return unused(e, state) && !!l && editsCourse(e, state, l.course);
        },
      },
      'catalog.exercise.updated': {
        verb: Verbs.updated,
        validate: exerciseErrors,
        authorize: (e, state) =>
          editsExercise(e, state) &&
          exerciseOf(state, tenantOf(e), e.object.id)?.kind === (e.payload as ExerciseContent).kind,
      },
      'catalog.exercise.removed': { verb: Verbs.deleted, authorize: editsExercise },

      // ---- authoring: learning paths ----
      'catalog.path.created': {
        verb: Verbs.created,
        validate: (p) => [...infoErrors(p), ...legacyClassificationErrors(p), ...pathErrors(p)],
        authorize: (e, state) =>
          unused(e, state) &&
          can(state, tenantOf(e), e.actor, 'content.author') &&
          stepsExist(e, state),
      },
      'catalog.path.updated': {
        verb: Verbs.updated,
        validate: (p) => [...infoErrors(p), ...pathErrors(p)],
        authorize: (e, state) => editsPath(e, state) && stepsExist(e, state),
      },
      'catalog.path.published': { verb: Verbs.updated, authorize: editsPath },
      'catalog.path.unpublished': { verb: Verbs.updated, authorize: editsPath },
      'catalog.path.archived': { verb: Verbs.deleted, authorize: editsPath },

      // ---- authoring: translations ----
      'catalog.translation.saved': {
        verb: Verbs.updated,
        validate: translationErrors,
        authorize: (e, state) => {
          const item = itemOf(catalogOf(state), e.object.id);
          const { texts } = e.payload as TranslationPayload;
          return !!item && editsItem(e, state) && translationFits(state, tenantOf(e), item, texts);
        },
      },
      'catalog.translation.published': {
        verb: Verbs.updated,
        validate: localeErrors,
        authorize: (e, state) => {
          const s = catalogOf(state);
          const { language } = s.courses[e.object.id] ?? s.paths[e.object.id] ?? {};
          return (
            !!language &&
            language !== (e.payload as { locale: string }).locale &&
            (editsCourse(e, state) || editsPath(e, state))
          );
        },
      },
      'catalog.translation.unpublished': {
        verb: Verbs.updated,
        validate: localeErrors,
        authorize: (e, state) => editsCourse(e, state) || editsPath(e, state),
      },

      // ---- learning ----
      'catalog.exercise.attempted': {
        verb: Verbs.answered,
        authorize: (e, state) => {
          const x = exerciseOf(state, tenantOf(e), e.object.id);
          return !!x && canLearn(state, tenantOf(e), e.actor, x.lesson);
        },
      },
      'catalog.lesson.completed': {
        verb: Verbs.completed,
        authorize: (e, state) => {
          const t = tenantOf(e);
          const l = lessonOf(state, t, e.object.id);
          return (
            !!l &&
            (e.payload as { course?: string }).course === l.course &&
            !progressOf(state, t, e.actor).lessons[l.id] &&
            canLearn(state, t, e.actor, l.id) &&
            lessonExercisesPassed(state, t, e.actor, l.id)
          );
        },
      },
      // Derived only: produced by the rules below, never authored.
      'catalog.exercise.passed': { verb: Verbs.passed, authorize: onlyRules },
      'catalog.course.completed': { verb: Verbs.completed, authorize: onlyRules },
      'catalog.path.completed': { verb: Verbs.completed, authorize: onlyRules },
    },
    projections: [createCatalogProjection(kinds)],
    queries: {
      'catalog.attemptPassed': (state, args) =>
        catalogOf(state).grades[String(args.attempt)]?.success ?? false,
      'catalog.courseDone': (state, args) => {
        const tenant = String(args.tenant);
        const c = courseOf(state, tenant, String(args.course));
        const p = progressOf(state, tenant, String(args.user));
        return !!c && c.lessons.length > 0 && c.lessons.every((l) => p.lessons[l]);
      },
      'catalog.lessonsCompleted': (state, args) =>
        Object.keys(progressOf(state, String(args.tenant), String(args.user)).lessons).length,
      'catalog.coursesCompleted': (state, args) =>
        Object.keys(progressOf(state, String(args.tenant), String(args.user)).courses).length,
      'catalog.pathsCompletedBy': (state, args) =>
        pathsCompletedBy(state, String(args.tenant), String(args.user), String(args.ref)),
    },
    progress: {
      completed: (state, subject, req) =>
        completedProgress(state, subject.tenant, subject.user, req.ref),
      // Counters for criteria such as "any 3 courses": the ref is not used.
      lessons: (state, subject) =>
        Object.keys(progressOf(state, subject.tenant, subject.user).lessons).length,
      courses: (state, subject) =>
        Object.keys(progressOf(state, subject.tenant, subject.user).courses).length,
      paths: (state, subject) =>
        Object.keys(progressOf(state, subject.tenant, subject.user).paths).length,
    },
    rules: [
      {
        id: 'catalog.register-course-access',
        description: 'A new course is registered for access control, owned by its author.',
        when: { type: 'catalog.course.created' },
        then: [
          {
            type: 'access.resource.registered',
            object: { kind: 'course', id: '{{event.object.id}}' },
            payload: {},
          },
        ],
      },
      {
        id: 'catalog.register-path-access',
        description: 'A new learning path is registered for access control, owned by its author.',
        when: { type: 'catalog.path.created' },
        then: [
          {
            type: 'access.resource.registered',
            object: { kind: 'path', id: '{{event.object.id}}' },
            payload: {},
          },
        ],
      },
      {
        id: 'catalog.exercise-passed',
        description: 'A successful attempt passes the exercise (once per learner).',
        when: { type: 'catalog.exercise.attempted' },
        if: { query: 'catalog.attemptPassed', args: { attempt: '{{event.id}}' }, eq: true },
        onceKey: `{{event.actor}}|${ctx}|{{event.object.id}}`,
        then: [
          {
            type: 'catalog.exercise.passed',
            object: { kind: 'exercise', id: '{{event.object.id}}' },
          },
        ],
      },
      {
        id: 'catalog.course-completed',
        description: 'Completing the last lesson of a course completes the course.',
        when: { type: 'catalog.lesson.completed' },
        if: {
          query: 'catalog.courseDone',
          args: { tenant: ctx, user: '{{event.actor}}', course: '{{event.payload.course}}' },
          eq: true,
        },
        onceKey: `{{event.actor}}|${ctx}|{{event.payload.course}}`,
        then: [
          {
            type: 'catalog.course.completed',
            object: { kind: 'course', id: '{{event.payload.course}}' },
          },
        ],
      },
      {
        id: 'catalog.path-completed',
        description: 'Completing the last required course of a learning path completes the path.',
        when: { type: 'catalog.course.completed' },
        forEach: {
          query: 'catalog.pathsCompletedBy',
          args: { tenant: ctx, user: '{{event.actor}}', ref: '{{event.object.id}}' },
        },
        onceKey: `{{event.actor}}|${ctx}|{{item}}`,
        then: [{ type: 'catalog.path.completed', object: { kind: 'path', id: '{{item}}' } }],
      },
      {
        id: 'catalog.path-completed-by-lab',
        description: 'Passing the last required lab of a learning path completes the path.',
        when: { type: 'catalog.exercise.passed' },
        forEach: {
          query: 'catalog.pathsCompletedBy',
          args: { tenant: ctx, user: '{{event.actor}}', ref: '{{event.object.id}}' },
        },
        onceKey: `{{event.actor}}|${ctx}|{{item}}`,
        then: [{ type: 'catalog.path.completed', object: { kind: 'path', id: '{{item}}' } }],
      },
    ],
  });
}
