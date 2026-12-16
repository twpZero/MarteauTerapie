import type { RequirementExpr } from '@/core';

export type Block =
  | { id: string; type: 'text'; markdown: string }
  | { id: string; type: 'video'; url: string; title?: string }
  /** A self-contained HTML game or simulation, run in a sandbox. */
  | { id: string; type: 'game'; title: string; html: string; height: number };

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

export interface LearningPath {
  id: string;
  tenant: string;
  title: string;
  summary: string;
  owner: string;
  courses: string[];
  published: boolean;
  archived: boolean;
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
