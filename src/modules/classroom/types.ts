/** Where a live session happens, besides (or instead of) a room on campus. */
export type Meeting =
  | { kind: 'none' }
  /** Built-in peer-to-peer video, for small groups. `room` is a random id. */
  | { kind: 'room'; room: string }
  /** A room on the organisation's Jitsi server (embedded) or meet.jit.si (new tab). */
  | { kind: 'jitsi'; room: string }
  /** Any other tool: Teams, Zoom, BigBlueButton... */
  | { kind: 'link'; url: string };

/** Peer-to-peer video sends one stream per participant: beyond this, use a server. */
export const ROOM_LIMIT = 6;

/** Competencies a session can focus on at most. */
export const MAX_FOCUS = 60;

/** People a session can invite by name, besides its groups. */
export const MAX_INVITED = 200;

export interface SessionInput {
  title: string;
  description?: string;
  course?: string;
  groups: string[];
  /** People invited by name, besides its groups: a one-to-one, a catch-up, a guest. */
  learners?: string[];
  /** Who runs it, besides its author. */
  teachers?: string[];
  start: string;
  end: string;
  location?: string;
  meeting: Meeting;
  /** Evaluation criteria used in this session. */
  rubric?: string;
  /** Competencies the session works on: rated first, shown to learners beforehand. */
  focus?: string[];
  /** Time zone it was planned in: mornings and afternoons are signed for separately. */
  zone?: string;
  /** Why it is held, when it isn't a class like any other */
  purpose?: SessionPurpose;
  /** The session it completes: the one missed, or the practice someone looks back on. */
  follows?: string;
}

/** A catch-up, a one-to-one with someone, practice at work, and looking back on it. */
export const PURPOSES = ['catchUp', 'oneToOne', 'practice', 'reflection'] as const;
export type SessionPurpose = (typeof PURPOSES)[number];

export interface LiveSession extends Omit<SessionInput, 'teachers'> {
  id: string;
  tenant: string;
  teachers: string[];
  createdBy: string;
  cancelled: boolean;
  cancelReason?: string;
}

export const ATTENDANCE = ['present', 'late', 'absent', 'excused'] as const;
export type AttendanceStatus = (typeof ATTENDANCE)[number];

/** Private: sealed with the learner's key, readable by the learner and the staff. */
export interface AttendancePayload {
  learner: string;
  status: AttendanceStatus;
  minutesLate?: number;
  /** Minutes missed at the end, for the hours a learner actually attended. */
  minutesLeftEarly?: number;
  note?: string;
}

export interface AttendanceRecord extends Omit<AttendancePayload, 'learner'> {
  by: string;
  at: string;
}

export const DEPARTURES = ['work', 'personal', 'needs', 'other'] as const;
export type DepartureReason = (typeof DEPARTURES)[number];

/** Private: someone stopped a training before its end. */
export interface DeparturePayload {
  learner: string;
  /** YYYY-MM-DD, the first day they are no longer expected */
  on: string;
  reason: DepartureReason;
  note?: string;
}

export interface Departure extends Omit<DeparturePayload, 'learner'> {
  by: string;
  at: string;
}

/** Half a day to sign for, as attendance sheets have it. */
export interface HalfDay {
  /** "2026-03-02-am" */
  id: string;
  day: string;
  part: 'am' | 'pm';
  start: string;
  end: string;
}

/** Private: a learner signs for themselves, with the code the trainer shows. */
export interface PresencePayload {
  half: string;
  code: string;
}

/** A learner's signature that no trainer's device has confirmed yet. `id` is its event. */
export interface SignedPresence extends PresencePayload {
  id: string;
  learner: string;
  at: string;
}

/** A trainer's device confirms a learner's signature. */
export interface ConfirmationPayload {
  learner: string;
  signature: string;
  /** The code didn't match, and the trainer vouches for the learner. */
  vouched?: boolean;
}

/** Signed on the trainer's device: drawn as an SVG path in a 300 by 120 box, or typed. */
export interface HandSignaturePayload {
  learner: string;
  half: string;
  drawn?: string;
  typed?: string;
}

export const SIGNATURE_BOX = { width: 300, height: 120 } as const;

export interface PresenceSignature {
  how: 'code' | 'vouched' | 'hand';
  at: string;
  /** The trainer whose device confirmed or took it */
  by: string;
  drawn?: string;
  typed?: string;
}

export interface RubricLevel {
  id: string;
  label: string;
  points: number;
  description?: string;
}

export interface Criterion {
  id: string;
  title: string;
  description?: string;
  weight: number;
  levels: RubricLevel[];
}

/** Evaluation criteria. Not private: learners should know how they will be assessed. */
export interface RubricInput {
  title: string;
  description?: string;
  course?: string;
  criteria: Criterion[];
}

export interface Rubric extends RubricInput {
  id: string;
  createdBy: string;
  archived: boolean;
}

/** Private, like attendance. `scores` maps criterion ids to level ids. */
export interface EvaluationPayload {
  learner: string;
  rubric: string;
  session?: string;
  course?: string;
  scores: Record<string, string>;
  comment?: string;
}

export interface Evaluation extends EvaluationPayload {
  id: string;
  by: string;
  at: string;
  /** Weighted score from 0 to 1, from the rubric as it was when the evaluation was made. */
  score: number;
}

export interface ClassroomSettings {
  /** The organisation's own Jitsi server (https), embedded in session pages. */
  jitsiServer?: string;
}

export interface ClassroomTenant {
  sessions: Record<string, LiveSession>;
  /** session id -> learner -> latest record */
  attendance: Record<string, Record<string, AttendanceRecord>>;
  rubrics: Record<string, Rubric>;
  evaluations: Record<string, Evaluation>;
  settings: ClassroomSettings;
  /** session -> secrets its codes come from. Only staff devices can read them. */
  signIn: Record<string, string[]>;
  /** session -> learner -> half-day -> signature */
  signatures: Record<string, Record<string, Record<string, PresenceSignature>>>;
  /** session -> signatures waiting for a trainer's device */
  waiting: Record<string, SignedPresence[]>;
  /** session -> trainer -> when they signed the sheet */
  sheets: Record<string, Record<string, string>>;
  /** session it was noted from -> learner -> when and why they left the training */
  left: Record<string, Record<string, Departure>>;
}

export interface ClassroomState {
  tenants: Record<string, ClassroomTenant>;
}
