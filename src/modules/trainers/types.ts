/** Text in the framework's languages. A pack may bring only one of them. */
export type Text = { en?: string; fr?: string };

export const STARS = 5;

export const FAMILIES = ['hard', 'soft'] as const;
export type Family = (typeof FAMILIES)[number];

/** A teaching skill, rated from one to five stars. */
export interface TrainerSkill {
  /** Short code, e.g. "H1" or "S4". */
  id: string;
  family: Family;
  title: Text;
  /** What the skill rests on (a teaching model, a study). */
  anchor?: Text;
  /** The evaluator's sentence for each star, one to five. Each includes the ones below. */
  levels: Text[];
}

/** One star on the scale: its name, its one-line motto and what the evaluator sees. */
export interface StarLevel {
  name: Text;
  motto: Text;
  observe: Text;
  /** The matching Dreyfus stage. */
  stage: Text;
}

export const WHERE = ['session', 'lab', 'mooc', 'doc', 'logbook'] as const;
export type Where = (typeof WHERE)[number];

/** Who confirms a micro-badge: a check of the work itself, a peer, or the coach. */
export const VALIDATION = ['auto', 'peer', 'coach'] as const;
export type Validation = (typeof VALIDATION)[number];

/** A small win, written like a job breakdown card: the step, its key points, the reason. */
export interface MicroBadge {
  /** e.g. "H5.1" */
  id: string;
  skill: string;
  title: Text;
  step: Text;
  keyPoints: Text;
  why: Text;
  where: Where;
  validation: Validation;
  evidence: Text;
  /** The star it prepares for. */
  target: number;
}

/** What a grade asks of the star profile. */
export interface GradeRule {
  /** Every skill at this level or above. */
  floor: number;
  /** At least `count` skills at `level` or above. */
  atLeast?: { level: number; count: number }[];
  /** These skills at `level` or above. */
  skills?: { ids: string[]; level: number };
}

export interface TrainerGrade {
  level: number;
  title: Text;
  /** The feminine title, where the language has one. */
  titleF?: Text;
  /** Classroom hours usually reached by then: a guide, never a condition. */
  hours: number;
  /** Of which deliberate practice. */
  deliberate: number;
  rule: GradeRule;
  exam: Text;
  opens: Text;
}

export interface Rank {
  name: Text;
  /** Ring colour (CSS colour). */
  color: string;
  /** Second colour, for two-tone ranks. */
  accent?: string;
  motto?: Text;
}

/** A way of naming the five grades: privilege escalation, belts, army, aviation... */
export interface RankTheme {
  id: string;
  title: Text;
  /** Five ranks, one per grade. */
  ranks: Rank[];
}

export interface Achievement {
  id: string;
  title: Text;
  how: Text;
  /** Skills it relates to; empty for any. */
  skills: string[];
}

export interface TrainerFramework {
  id: string;
  version: string;
  title: Text;
  description?: Text;
  stars: StarLevel[];
  skills: TrainerSkill[];
  badges: MicroBadge[];
  grades: TrainerGrade[];
  themes: RankTheme[];
  achievements: Achievement[];
}

// ---- records ------------------------------------------------------------------

export interface Award {
  by: string;
  at: string;
  note?: string;
  /** The event that awarded it, for a credential to point at */
  event?: string;
}

/**
 * A whole week in the logbook, as entries were kept before flight records (M50): a new
 * entry for a week replaced the previous one. Still read, no longer written.
 */
export interface LogEntryPayload {
  /** Monday of the week, YYYY-MM-DD. */
  week: string;
  /** Hours in front of learners. */
  teaching: number;
  /** Hours of deliberate practice (filmed micro-sessions, coached rehearsal...). */
  deliberate: number;
  /** Skill worked on. */
  skill?: string;
  actionPoint?: string;
  /** Links to videos, documents, data. */
  evidence?: string[];
  /** Measures for personal records. */
  measures?: Measures;
  note?: string;
}

/**
 * A flight record: one entry in the logbook, added to the others rather than replacing
 * them. Private to the trainer, their coaches and the managers.
 */
export interface FlightPayload {
  /** The day it is about, YYYY-MM-DD. */
  date: string;
  /**
   * Hours in front of learners outside the sessions run on the platform, which count on
   * their own.
   */
  teaching: number;
  /** Hours of deliberate practice (filmed micro-sessions, coached rehearsal...). */
  deliberate: number;
  /** Skill worked on. */
  skill?: string;
  actionPoint?: string;
  /** Links to videos, documents, data. */
  evidence?: string[];
  measures?: Measures;
  note?: string;
  /** The platform session it follows, when written while wrapping one up. */
  session?: string;
}

export interface Flight extends FlightPayload {
  /** The event that recorded it */
  id: string;
  /** Monday of its week */
  week: string;
  at: string;
  /** A whole week kept before flight records */
  legacy?: true;
}

export interface Measures {
  /** Share of talking time on active phases, 0 to 100 (lower is better). */
  talkShare?: number;
  /** Comprehension checks in the session. */
  checks?: number;
  /** Retention at 30 days, 0 to 100. */
  retention?: number;
}

export const MEASURES = ['talkShare', 'checks', 'retention'] as const;
export type Measure = (typeof MEASURES)[number];

/** An observed session, rated on one skill. Private like the logbook. */
export interface ObservationPayload {
  skill: string;
  /** The highest star whose criteria (and those below) were all seen. 0 for none. */
  level: number;
  /** Who was taught, e.g. "dev", "TAM", "PO": two audiences are needed from three stars. */
  audience: string;
  /** Day of the session, YYYY-MM-DD. */
  date: string;
  evidence?: string;
  actionPoint?: string;
  note?: string;
}

export interface Observation extends ObservationPayload {
  id: string;
  by: string;
  at: string;
}

/** A starting profile, e.g. the first assessment: stars granted without three sessions. */
export interface AssessmentPayload {
  stars: Record<string, number>;
  /** Hours taught before the logbook started. */
  priorTeaching?: number;
  priorDeliberate?: number;
  note?: string;
}

export const TARGET_KINDS = ['grade', 'star'] as const;

/** A date in the plan: the "ghost" a trainer races against. */
export type PlanTarget =
  | { id: string; kind: 'grade'; grade: number; due: string }
  | { id: string; kind: 'star'; skill: string; level: number; due: string };

export interface PlanPayload {
  targets: PlanTarget[];
}

/** A team quest for a season (a quarter): everyone wins or loses together. */
export interface SeasonInput {
  title: string;
  start: string;
  end: string;
  goal: string;
  target: number;
  unit: string;
}

export interface Season extends SeasonInput {
  id: string;
  progress: number;
  updatedAt?: string;
}

export interface Trainer {
  id: string;
  coaches: string[];
  since: string;
  /** Had the trainer role: they are in the programme as long as they keep it. */
  byRole: boolean;
  /** Enrolled by hand, before the role alone put people in the programme. */
  enrolled: boolean;
  /** Left by hand, for those enrolled without the role */
  withdrawn: boolean;
  /** Show the rank ring to the organisation. */
  showRank: boolean;
  /** Use feminine titles where the language has them. */
  feminine: boolean;
  badges: Record<string, Award>;
  achievements: Record<string, Award>;
  grades: ({ grade: number } & Award)[];
  // Private records, present only where this device can open them.
  log: Record<string, LogEntryPayload & { at: string }>;
  flights: Flight[];
  observations: Observation[];
  assessment?: AssessmentPayload & Award;
  plan?: PlanPayload & Award;
}

export interface TrainersSettings {
  theme?: string;
}

export interface TrainersTenant {
  framework?: TrainerFramework;
  settings: TrainersSettings;
  trainers: Record<string, Trainer>;
  seasons: Record<string, Season>;
}

export interface TrainersState {
  tenants: Record<string, TrainersTenant>;
}
