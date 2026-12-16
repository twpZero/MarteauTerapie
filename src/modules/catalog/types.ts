import type { RequirementExpr } from '@/core';

export type Block =
  | { id: string; type: 'text'; markdown: string }
  | { id: string; type: 'video'; url: string; title?: string }
  /** A self-contained HTML game or simulation, run in a sandbox. */
  | { id: string; type: 'game'; title: string; html: string; height: number }
  /** A PDF document, stored once as an attachment of the lesson. */
  | { id: string; type: 'pdf'; attachment: string; title: string };

/** Largest PDF a lesson can hold, in bytes. */
export const MAX_PDF_BYTES = 5_000_000;

/** A file added to a lesson, kept in the shared log so it syncs like the rest. */
export interface Attachment {
  id: string;
  tenant: string;
  lesson: string;
  name: string;
  /** Bytes, before base64. */
  size: number;
  /** The PDF, base64. */
  data: string;
  by: string;
  at: string;
}

export interface Course {
  id: string;
  tenant: string;
  title: string;
  summary: string;
  owner: string;
  published: boolean;
  archived: boolean;
  /** Lessons in order */
  lessons: string[];
  /** Each lesson requires the previous one */
  sequential: boolean;
  requires?: RequirementExpr;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  tenant: string;
  course: string;
  title: string;
  blocks: Block[];
  exercises: string[];
  requires?: RequirementExpr;
  /** Standard duration in minutes, set by the teacher. */
  minutes?: number;
}

export interface Exercise {
  id: string;
  tenant: string;
  lesson: string;
  title: string;
  kind: string;
  spec: unknown;
}

/** What a path step points at: a course, a lab exercise, or live sessions of a course. */
export const STEP_KINDS = ['course', 'lab', 'session'] as const;
export type StepKind = (typeof STEP_KINDS)[number];

export interface PathStep {
  kind: StepKind;
  /** A course id for `course` and `session` steps, an exercise id for `lab` steps. */
  ref: string;
  /**
   * Not needed to complete the path. Session steps are always optional: attendance is
   * private, so it can't complete anything on other devices.
   */
  optional?: boolean;
}

export interface PathSection {
  id: string;
  title: string;
  steps: PathStep[];
}

/** `free`: any step, any time. `sequential`: a step opens once the required ones before it are done. */
export const PATH_ORDERS = ['free', 'sequential'] as const;
export type PathOrder = (typeof PATH_ORDERS)[number];

export const MAX_SECTIONS = 20;
export const MAX_STEPS = 100;

export interface LearningPath {
  id: string;
  tenant: string;
  title: string;
  summary: string;
  owner: string;
  /** Every course the path points at, required or not, in order. */
  courses: string[];
  sections: PathSection[];
  order: PathOrder;
  published: boolean;
  archived: boolean;
}

/** What a path is made of, as authored. Older paths only list their courses. */
export interface PathContent {
  courses?: string[];
  sections?: PathSection[];
  order?: PathOrder;
}

export interface Grade {
  score: number;
  success: boolean;
}

export interface Progress {
  lessons: Record<string, string>;
  courses: Record<string, string>;
  paths: Record<string, string>;
  exercises: Record<string, { attempts: number; best: number; passed: boolean }>;
}

export interface CatalogState {
  courses: Record<string, Course>;
  lessons: Record<string, Lesson>;
  exercises: Record<string, Exercise>;
  paths: Record<string, LearningPath>;
  attachments: Record<string, Attachment>;
  /** `${tenant}|${user}` -> progress */
  progress: Record<string, Progress>;
  /** attempt event id -> grade (read by rules) */
  grades: Record<string, Grade>;
}

/** Pluggable exercise type: validation and pure, synchronous grading. */
export interface ExerciseKind {
  validate(spec: unknown): string[];
  grade(spec: unknown, answer: unknown): Grade;
}
