/**
 * Where learning time was spent: a lesson (reading, quizzes, games), a lab inside a lesson,
 * or the practice range, which belongs to no course.
 */
export const ACTIVITIES = ['lesson', 'lab', 'range'] as const;
export type ActivityKind = (typeof ACTIVITIES)[number];

/**
 * A stretch of active time, measured on the learner's device: the page was visible and
 * the learner did something at least every few minutes. Private: sealed with the
 * learner's key, readable by the learner, the staff and the learner's stats viewers.
 */
export interface TimePayload {
  activity: ActivityKind;
  course?: string;
  lesson?: string;
  exercise?: string;
  /** First and last moment of activity (ISO 8601). */
  start: string;
  end: string;
  /** Active seconds between start and end. */
  active: number;
}

export interface TimeRecord extends TimePayload {
  id: string;
}

/**
 * The training provider, as printed on certificates of completion. In France: the
 * organisation's name, its declaration number (NDA) and SIRET, and who signs.
 */
export interface ProviderSettings {
  name?: string;
  declaration?: string;
  siret?: string;
  address?: string;
  city?: string;
  signatory?: string;
  signatoryRole?: string;
}

export const MODALITIES = ['distance', 'inPerson', 'mixed'] as const;
export type Modality = (typeof MODALITIES)[number];

/**
 * A certificate of completion as it was signed: the hours actually followed over the
 * period, kept so that the evidence it rests on can be shown later. Private, like time.
 */
export interface CertificatePayload {
  course: string;
  /** Period, YYYY-MM-DD, inclusive. */
  from: string;
  to: string;
  /** Minutes realised: standard time of the lessons completed, plus live hours attended. */
  minutes: number;
  modality: Modality;
  /** Employer named on the certificate, for an external learner. */
  employer?: string;
}

export interface Certificate extends CertificatePayload {
  id: string;
  learner: string;
  by: string;
  at: string;
}

export interface TimekeepingTenant {
  provider: ProviderSettings;
  /** learner -> time records, in order of arrival */
  time: Record<string, TimeRecord[]>;
  certificates: Record<string, Certificate>;
}

export interface TimekeepingState {
  tenants: Record<string, TimekeepingTenant>;
}

/** A learner who stops for this long is idle: the clock stops at their last action. */
export const IDLE_MINUTES = 5;
/** Longest stretch one record may hold; the clock closes a record before. */
export const MAX_ACTIVE_SECONDS = 4 * 3600;
/** Devices whose clocks run ahead by more than this are not believed. */
export const CLOCK_SKEW_MS = 5 * 60_000;
