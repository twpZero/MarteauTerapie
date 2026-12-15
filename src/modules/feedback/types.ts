/** Who gave a review, seen from the person reviewed. */
export type Relation = 'peer' | 'learner' | 'teacher';
export const RELATIONS: readonly Relation[] = ['peer', 'learner', 'teacher'];

/** What feedback is asked about. */
export type FeedbackKind = 'skill' | 'teaching' | 'work';
export const FEEDBACK_KINDS: readonly FeedbackKind[] = ['skill', 'teaching', 'work'];

export const MIN_RATING = 1;
export const MAX_RATING = 5;

export interface FeedbackRequest {
  id: string;
  /** The person who asked, and who is reviewed */
  requester: string;
  kind: FeedbackKind;
  title: string;
  message: string;
  /** A video, a write-up or a repository, for `work` */
  link?: string;
  /** Skill that receives aptitude points when the request is closed */
  competency?: string;
  /** Course the teaching was about */
  course?: string;
  /** Invited reviewers */
  reviewers: string[];
  /** Invited groups */
  groups: string[];
  /** Any member of the organisation may answer */
  open: boolean;
  /** Rubric: one rating per criterion */
  criteria: string[];
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  closedBy?: string;
  /** Event that closed it, for explanations */
  closedEvent?: string;
}

export interface Review {
  reviewer: string;
  relation: Relation;
  /** One rating per criterion of the request, 1 to 5 */
  ratings: number[];
  comment: string;
  at: string;
  event: string;
}

/** A learner's rating of a course, counted as learner feedback for its owner. */
export interface CourseRating {
  rater: string;
  owner: string;
  relation: Relation;
  rating: number;
  comment: string;
  at: string;
  event: string;
}

export interface FeedbackSettings {
  /** Reviews needed before results are shown and points are given */
  minReviews: number;
  /** Points given for a perfect average */
  maxPoints: number;
  /** Weight of each kind of reviewer in the consolidated score */
  weights: Record<Relation, number>;
}

export const DEFAULT_SETTINGS: FeedbackSettings = {
  minReviews: 3,
  maxPoints: 20,
  weights: { peer: 1, learner: 1, teacher: 2 },
};

export interface TenantFeedback {
  settings: FeedbackSettings;
  requests: Record<string, FeedbackRequest>;
  /** request id -> reviewer -> review (a reviewer can update theirs while it is open) */
  reviews: Record<string, Record<string, Review>>;
  /** course id -> rater -> rating */
  courseRatings: Record<string, Record<string, CourseRating>>;
}

export interface FeedbackState {
  tenants: Record<string, TenantFeedback>;
}

/** One piece of feedback received, whatever its source. */
export interface Received {
  from: string;
  relation: Relation;
  /** Average of the ratings, 1 to 5 */
  score: number;
  at: string;
  source: { kind: 'request' | 'course'; id: string };
}
