/**
 * How well a learner showed an aptitude during a live session. 0 withdraws an earlier
 * rating. The labels are in the UI; the scale is shared by every competency.
 */
export const RATINGS = [1, 2, 3, 4] as const;
export type RatingValue = 0 | (typeof RATINGS)[number];

/** Aptitude points each rating is worth (index = rating). */
export const RATING_POINTS: readonly number[] = [0, 2, 10, 20, 30];

/** Competencies one assessment can rate at most. */
export const MAX_RATINGS = 200;

/** Public: the points it grants are public too, like every aptitude point. */
export interface RatingPayload {
  learner: string;
  /** competency id -> rating */
  ratings: Record<string, RatingValue>;
}

export interface Rating {
  rating: RatingValue;
  /** The rating it replaced in the same session, 0 if none. */
  previous: RatingValue;
  event: string;
  by: string;
  at: string;
}

export interface AssessmentTenant {
  /** session -> learner -> competency -> latest rating */
  ratings: Record<string, Record<string, Record<string, Rating>>>;
}

export interface AssessmentState {
  tenants: Record<string, AssessmentTenant>;
}

/** Points a rating change is worth, for the rule that adjusts aptitude points. */
export interface PointsDue {
  user: string;
  competency: string;
  delta: number;
  rating: RatingValue;
}
