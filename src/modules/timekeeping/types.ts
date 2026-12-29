import type { RatingValue } from '../assessment';

/** Where learning time was spent: a lesson (reading, quizzes, games) or a lab in it. */
export const ACTIVITIES = ['lesson', 'lab'] as const;
export type ActivityKind = (typeof ACTIVITIES)[number];

/**
 * A stretch of active time, measured on the learner's device: the page was visible and
 * the learner did something at least every few minutes. Private: sealed with the
 * learner's key, readable by the learner, the staff and the learner's stats viewers.
 */
export interface TimePayload {
  activity: ActivityKind;
  course: string;
  lesson: string;
  /** The lab, for lab time. */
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
  /** Whom people with a disability can ask to adapt a training: name, phone, email */
  accessibility?: string;
}

export const MODALITIES = ['distance', 'inPerson', 'mixed'] as const;
export type Modality = (typeof MODALITIES)[number];

/**
 * Nature of the action, as the French model lists them: a training, a skills assessment
 * (bilan de compétences), the validation of experience (VAE), or an apprenticeship.
 */
export const NATURES = ['training', 'assessment', 'validation', 'apprenticeship'] as const;
export type Nature = (typeof NATURES)[number];

/** How long a training can be said to last. */
export const VALID_YEARS = [1, 2, 3] as const;
export type ValidYears = (typeof VALID_YEARS)[number];

/** What a learner showed during a training, kept with the certificate signed for it. */
export interface TrainingResults {
  /** Skills the training aimed at or trainers rated, as named when it was signed. */
  skills: {
    id: string;
    title: string;
    rating?: RatingValue;
    /** How the person placed themselves, if they and the signatory kept it */
    self?: { before?: number; after?: number };
  }[];
  /** Rubrics filled in (score from 0 to 1), and exercises passed in its courses. */
  checks: ({ title: string; score: number } | { title: string; passed: number; of: number })[];
}

/**
 * A certificate of completion as it was signed: the hours actually followed over the
 * period, kept so that the evidence it rests on can be shown later. Private, like time.
 * It covers a training: the live sessions and the self-paced courses it is made of.
 * Older certificates name one course, one path or one group instead.
 */
export interface CertificatePayload {
  course?: string;
  path?: string;
  group?: string;
  /** Title of the training as printed. */
  title?: string;
  /** Sessions counted. */
  sessions?: string[];
  /** Courses whose self-paced work is counted. */
  courses?: string[];
  /** Period, YYYY-MM-DD, inclusive. */
  from: string;
  to: string;
  /** Minutes realised: standard time of the lessons completed, plus live hours attended. */
  minutes: number;
  modality: Modality;
  /** Employer named on the certificate. */
  employer?: string;
  /**
   * Legal names printed when it was signed, the learner's and the signatory's: a signed
   * certificate keeps the names it was issued with. Absent before M58, or when not known.
   */
  learnerName?: string;
  signatoryName?: string;
  /** A training when absent. */
  nature?: Nature;
  /** The provider's details when it was signed. Absent before M69: the current ones apply. */
  provider?: ProviderSettings;
  /** Certificates signed together share it, to find and print them together. */
  batch?: string;
  /** The certificate this one corrects, which it takes the place of. */
  replaces?: string;
  /** What the end-of-training attestation says. Without it there is no attestation. */
  results?: TrainingResults;
  /** The day they left the training before its end, if they did. */
  left?: string;
  /** The certification the training prepares for, in the French registers: RNCP37989, RS5801. */
  certification?: string;
  /** Years before it has to be done again, counted from its last day. Forever when absent. */
  validYears?: ValidYears;
}

/** Makes a signed certificate checkable outside the app, with the organisation's key. */
export interface ProofPayload {
  certificate: string;
  /** What it says, signed: the link behind its QR code. */
  token: string;
  /** The same as an Open Badges credential, for the person to keep. */
  credential: Record<string, unknown>;
}

/** Withdraws a certificate signed by mistake. Private, like the certificate. */
export interface RevocationPayload {
  certificate: string;
  reason: string;
}

export interface Certificate extends CertificatePayload {
  id: string;
  learner: string;
  by: string;
  at: string;
  revoked?: { by: string; at: string; reason: string };
  /** The certificate that corrects this one. */
  replacedBy?: string;
  proof?: Pick<ProofPayload, 'token' | 'credential'>;
}

/**
 * Certificates a trainer has checked, for someone else to sign. It says what to count and
 * for whom; hours are worked out again when signing. Sealed for the staff.
 */
export interface RequestPayload {
  title: string;
  sessions: string[];
  courses: string[];
  /** Built around its courses, not its sessions. */
  open?: boolean;
  /** Only between these days, when set. */
  from?: string;
  to?: string;
  monthly?: boolean;
  nature?: Nature;
  certification?: string;
  validYears?: ValidYears;
  people: { learner: string; employer?: string }[];
}

export interface CertificateRequest extends RequestPayload {
  id: string;
  by: string;
  at: string;
  /** Sent back to whoever prepared it, with what to change. */
  returned?: { by: string; at: string; note: string };
}

/** Who trains: the provider's own people, or others under contract. */
export const TRAINER_KINDS = ['own', 'contract'] as const;
export type TrainerKind = (typeof TRAINER_KINDS)[number];

/** Trainees as the French yearly report counts them (frame F-1). */
export const TRAINEE_STATUSES = [
  'employee',
  'apprentice',
  'jobseeker',
  'individual',
  'other',
] as const;
export type TraineeStatus = (typeof TRAINEE_STATUSES)[number];

/** What trainings aim at (frame F-3), and the level of those in the RNCP. */
export const OBJECTIVES = ['rncp', 'rs', 'cqp', 'other', 'assessment', 'validation'] as const;
export type Objective = (typeof OBJECTIVES)[number];
export const RNCP_LEVELS = ['6-8', '5', '4', '3', '2', 'cqp'] as const;
export type RncpLevel = (typeof RNCP_LEVELS)[number];

/** Work entrusted to another provider, or done for one (frames F-2 and G). */
export const PARTNERS = ['none', 'to', 'from'] as const;
export type Partner = (typeof PARTNERS)[number];

export interface TrainingAnswers {
  objective?: Objective;
  level?: RncpLevel;
  /** Three-digit code of the notice's annex */
  speciality?: string;
  partner?: Partner;
}

/** What the yearly report needs and no session says. Kept from one year to the next. */
export interface ReportPayload {
  people?: Record<string, TraineeStatus>;
  trainers?: Record<string, TrainerKind>;
  /** By title, in lower case */
  trainings?: Record<string, TrainingAnswers>;
  /** Month the accounting year starts, 1 to 12 */
  startMonth?: number;
}

export interface ReportAnswers {
  startMonth?: number;
  years: Record<string, Required<Omit<ReportPayload, 'startMonth'>>>;
}

export interface TimekeepingTenant {
  provider: ProviderSettings;
  /** learner -> time records, in order of arrival */
  time: Record<string, TimeRecord[]>;
  certificates: Record<string, Certificate>;
  requests: Record<string, CertificateRequest>;
  report: ReportAnswers;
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
