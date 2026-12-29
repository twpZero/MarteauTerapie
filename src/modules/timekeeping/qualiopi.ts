import type { PieceId } from './file';

/**
 * The quality indicators each piece of a training file can support, for training actions
 * (L. 6313-1, 1°). Numbers and wording come from the French decree 2026-728 of 1 August 2026,
 * in force since 1 November 2026. Edit them here only.
 *
 * A piece supports an indicator; it doesn't prove that a provider complies with it.
 * Attendance sheets and certificates have none: no indicator names them.
 */
export const INDICATORS: Partial<Record<PieceId, readonly number[]>> = {
  // 5: operational objectives that can be assessed
  aims: [5],
  // 6: contents and how the training is run, suited to its objectives;
  // 9: informing people about how the training goes
  programme: [6, 9],
  joining: [9],
  // 8: placement and assessment of prior learning on entry
  placement: [8],
  // 10: support and follow-up adapted to people; 12: preventing people from dropping out
  followUp: [10, 12],
  // 19: resources made available, and checking that distance modules are followed
  online: [19],
  // 11: assessing whether people reached the objectives
  results: [11],
  // 30: collecting what people thought of it
  opinions: [30],
  laterOpinions: [30],
};
