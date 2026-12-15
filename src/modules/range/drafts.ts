import type { EventDraft, ObjectRef } from '@/core';
import type { StopReason } from './types';

const draft = (
  type: string,
  actor: string,
  tenant: string,
  object: ObjectRef,
  payload?: unknown,
): EventDraft => ({
  type,
  actor,
  object,
  context: { tenant, scope: { kind: 'tenant' } },
  ...(payload !== undefined ? { payload } : {}),
});
const lab = (id: string) => ({ kind: 'lab', id });
const objective = (exercise: string, id: string) => ({
  kind: 'objective',
  id: `${exercise}/${id}`,
});

export interface LabStart {
  exercise: string;
  range: string;
  scenario: string;
  session: string;
  minutes: number;
}

export interface LabRef {
  id: string;
  exercise: string;
}

export const rangeDrafts = {
  saveConnector: (
    actor: string,
    tenant: string,
    id: string,
    config: { name: string; url: string; enabled?: boolean },
  ) => draft('range.connector.saved', actor, tenant, { kind: 'range', id }, config),
  start: (actor: string, tenant: string, id: string, start: LabStart) =>
    draft('range.lab.started', actor, tenant, lab(id), start),
  stop: (actor: string, tenant: string, id: string, reason: StopReason = 'stopped') =>
    draft('range.lab.stopped', actor, tenant, lab(id), { reason }),
  /** A flag or answer, checked against the hash in the exercise. */
  submit: (actor: string, tenant: string, l: LabRef, objectiveId: string, answer: string) =>
    draft('range.objective.submitted', actor, tenant, objective(l.exercise, objectiveId), {
      lab: l.id,
      objective: objectiveId,
      answer,
    }),
  /** The range's verdict on an objective it checks. */
  verdict: (actor: string, tenant: string, l: LabRef, objectiveId: string, verdict: boolean) =>
    draft('range.objective.submitted', actor, tenant, objective(l.exercise, objectiveId), {
      lab: l.id,
      objective: objectiveId,
      verdict,
    }),
  revealHint: (actor: string, tenant: string, l: LabRef, objectiveId: string) =>
    draft('range.hint.revealed', actor, tenant, objective(l.exercise, objectiveId), {
      lab: l.id,
      objective: objectiveId,
    }),
};
