import type { StateView } from '@/core';
import { assessmentOf, focusOf } from '@/modules/assessment';
import { classroomOf, latestEvaluation, expectedAt, type LiveSession } from '@/modules/classroom';

/** Where a session's paperwork stands once it has run. */
export interface WrapUp {
  learners: string[];
  unmarked: string[];
  /** Present or late: the learners to rate and evaluate. */
  attended: string[];
  focus: string[];
  rated: string[];
  /** Only with a rubric. */
  evaluated?: string[];
}

export function wrapUpOf(state: StateView, tenant: string, session: LiveSession): WrapUp {
  const room = classroomOf(state, tenant);
  const records = room.attendance[session.id] ?? {};
  const learners = expectedAt(state, session);
  const attended = learners.filter(
    (u) => records[u]?.status === 'present' || records[u]?.status === 'late',
  );
  const ratings = assessmentOf(state, tenant).ratings[session.id] ?? {};
  const focus = focusOf(state, tenant, session);
  return {
    learners,
    unmarked: learners.filter((u) => !records[u]),
    attended,
    focus,
    rated: attended.filter((u) => focus.some((item) => (ratings[u]?.[item]?.rating ?? 0) > 0)),
    ...(session.rubric
      ? {
          evaluated: attended.filter((u) => latestEvaluation(room.evaluations, session.id, u)),
        }
      : {}),
  };
}
