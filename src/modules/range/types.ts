// ---- lab exercises (stored in the catalog as exercise specs) ---------------------------

/** A flag the platform checks itself: only a salted hash is stored. */
export interface FlagCheck {
  kind: 'flag';
  salt: string;
  /** hex sha256(salt + flag) */
  hash: string;
  caseSensitive: boolean;
}

/** An objective the range checks (the machine state, e.g. a process was stopped). */
export interface RangeCheck {
  kind: 'range';
}

export type ObjectiveCheck = FlagCheck | RangeCheck;

export interface LabObjective {
  id: string;
  title: string;
  points: number;
  hint?: string;
  check: ObjectiveCheck;
}

/**
 * Spec of a `lab` exercise. The scenario's objectives are copied in when the exercise
 * is written, so history stays meaningful if the range changes or goes away.
 */
export interface LabSpec {
  /** Range that runs the scenario ("practice" is the built-in simulated range). */
  range: string;
  scenario: string;
  briefing: string;
  objectives: LabObjective[];
  /** Share of the points needed to pass, 0..1 */
  passScore: number;
  /** Minutes a lab runs before it expires */
  timeLimit: number;
}

/** Revealing a hint halves the points of its objective. */
export const HINT_PENALTY = 0.5;

/** The simulated range shipped with the app. */
export const PRACTICE_RANGE = 'practice';

// ---- the connector port: implemented by adapters ------------------------------------------

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface ScenarioSummary {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  /** Suggested time limit in minutes */
  minutes: number;
  tags: string[];
}

export interface Scenario extends ScenarioSummary {
  briefing: string;
  objectives: LabObjective[];
}

/** How the learner reaches the machines. */
export type LabAccess =
  { kind: 'terminal'; prompt: string; motd?: string } | { kind: 'url'; url: string };

export type LabState = 'provisioning' | 'running' | 'stopped' | 'gone';

export interface LabSession {
  id: string;
  scenario: string;
  state: LabState;
  access: LabAccess;
}

export interface CheckResult {
  correct: boolean;
  message?: string;
}

export interface StartRequest {
  scenario: string;
  tenant: string;
  user: string;
  minutes: number;
}

/**
 * What any cyber range has to offer. The app ships a simulated range and an HTTP
 * connector; another vendor plugs in by implementing this interface or the HTTP contract
 * in docs/range-api.md.
 */
export interface RangeConnector {
  readonly id: string;
  readonly name: string;
  listScenarios(): Promise<ScenarioSummary[]>;
  getScenario(id: string): Promise<Scenario>;
  startLab(request: StartRequest): Promise<LabSession>;
  status(session: string): Promise<LabSession>;
  /** Run a command, for labs reached through a terminal. */
  exec?(session: string, command: string): Promise<string>;
  /** Ask the range whether an objective it checks is met. */
  check(session: string, objective: string, answer?: string): Promise<CheckResult>;
  stopLab(session: string): Promise<void>;
}

// ---- state --------------------------------------------------------------------------------

/** A range an organisation connected over HTTP. */
export interface RangeConfig {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export type StopReason = 'stopped' | 'expired' | 'lost';

export interface Lab {
  id: string;
  tenant: string;
  user: string;
  exercise: string;
  range: string;
  scenario: string;
  /** Session id on the range */
  session: string;
  startedAt: string;
  expiresAt: string;
  stoppedAt?: string;
  reason?: StopReason;
}

export interface Submission {
  tenant: string;
  user: string;
  lab: string;
  exercise: string;
  objective: string;
  answer?: string;
  verdict?: boolean;
}

/** A learner's progress on one lab exercise, across all their lab sessions. */
export interface LabProgress {
  /** objective id -> points earned */
  passed: Record<string, number>;
  /** objective id -> time the hint was revealed */
  hints: Record<string, string>;
  submissions: number;
  labs: number;
  passedAt?: string;
}

export interface RangeState {
  /** tenant -> range id -> config */
  ranges: Record<string, Record<string, RangeConfig>>;
  labs: Record<string, Lab>;
  /** submission event id -> submission (read by rules) */
  submissions: Record<string, Submission>;
  /** `${tenant}|${user}` -> exercise id -> progress */
  progress: Record<string, Record<string, LabProgress>>;
}
