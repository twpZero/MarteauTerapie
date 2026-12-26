import type { RatingValue } from '../assessment';

/** When a learner places themselves on a skill: arriving, or once the session is done. */
export type Moment = 'before' | 'after';

/** What learners say when a training ends, and three months later, from 1 to 5. */
export const OPINIONS = {
  end: ['content', 'trainer', 'organisation', 'useful'],
  later: ['used', 'effect'],
} as const;
export type OpinionWhen = keyof typeof OPINIONS;
export type OpinionItem = (typeof OPINIONS)[OpinionWhen][number];

/** Averages show from this many answers: fewer say more about the people than the training. */
export const MIN_OPINIONS = 3;

/** Private, like attendance. It never grants skill points: it says how someone sees themselves. */
export interface PlacementPayload {
  moment: Moment;
  /** competency -> 1 to 4, on the scale trainers use */
  ratings: Record<string, Exclude<RatingValue, 0>>;
}

export interface OpinionPayload {
  when: OpinionWhen;
  scores: Partial<Record<OpinionItem, number>>;
  comment?: string;
}

export interface Placement extends PlacementPayload {
  at: string;
}

export interface Opinion extends OpinionPayload {
  at: string;
}

export interface CheckinTenant {
  /** session -> learner -> moment -> what they said */
  placements: Record<string, Record<string, Partial<Record<Moment, Placement>>>>;
  /** session -> learner -> end or later -> what they said */
  opinions: Record<string, Record<string, Partial<Record<OpinionWhen, Opinion>>>>;
}

export interface CheckinState {
  tenants: Record<string, CheckinTenant>;
}
