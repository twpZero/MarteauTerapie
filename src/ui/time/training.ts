import { useSearchParams } from 'react-router-dom';
import type { StateView } from '@/core';
import {
  groupTrainingTime,
  pathTime,
  type Certificate,
  type CertificatePayload,
  type Period,
  type TrainingTime,
} from '@/modules/timekeeping';

/** What a training certificate covers: a training path, or a group's sessions. */
export type TrainingScope =
  { path: string; group?: undefined } | { group: string; path?: undefined };

/** The training named in the address (`?path=…` or `?group=…`). */
export function useTrainingScope(): TrainingScope | undefined {
  const [params] = useSearchParams();
  const path = params.get('path');
  const group = params.get('group');
  return path ? { path } : group ? { group } : undefined;
}

export function trainingOf(
  state: StateView,
  tenant: string,
  learner: string,
  scope: TrainingScope,
  period: Period,
): TrainingTime | undefined {
  return scope.path !== undefined
    ? pathTime(state, tenant, learner, scope.path, period)
    : groupTrainingTime(state, tenant, learner, scope.group, period);
}

/** The address part that names a training over a period. */
export function trainingQuery(scope: TrainingScope, period: Required<Period>, title?: string) {
  const q = new URLSearchParams(
    scope.path !== undefined ? { path: scope.path } : { group: scope.group },
  );
  q.set('from', period.from);
  q.set('to', period.to);
  if (title && scope.group !== undefined) q.set('title', title);
  return `?${q.toString()}`;
}

/** The certificate to sign for a training, or nothing when no time was followed. */
export function trainingDraft(
  scope: TrainingScope,
  training: TrainingTime | undefined,
  period: Required<Period>,
  title: string,
): CertificatePayload | undefined {
  if (!training || training.realised === 0) return undefined;
  const sessions = training.sessions.filter((a) => a.minutes > 0).map((a) => a.session.id);
  return {
    ...(scope.path !== undefined
      ? { path: scope.path }
      : { group: scope.group, title: title.trim(), sessions }),
    from: training.first ?? period.from,
    to: training.last ?? period.to,
    minutes: training.realised,
    modality: training.modality,
  };
}

/** Whether a signed certificate is for this training, within the period. */
export const coversTraining = (c: Certificate, scope: TrainingScope, period: Period) =>
  (scope.path !== undefined ? c.path === scope.path : c.group === scope.group) &&
  (!period.from || c.from >= period.from) &&
  (!period.to || c.to <= period.to);
