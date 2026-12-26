import type { EventDraft } from '@/core';
import type {
  AttendancePayload,
  ClassroomSettings,
  ConfirmationPayload,
  DeparturePayload,
  EvaluationPayload,
  HandSignaturePayload,
  PresencePayload,
  RubricInput,
  SessionInput,
} from './types';

const context = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });
const session = (id: string) => ({ kind: 'session', id });

export const classroomDrafts = {
  schedule: (actor: string, tenant: string, id: string, input: SessionInput): EventDraft => ({
    type: 'classroom.session.scheduled',
    actor,
    object: session(id),
    context: context(tenant),
    payload: input,
  }),
  update: (actor: string, tenant: string, id: string, input: SessionInput): EventDraft => ({
    type: 'classroom.session.updated',
    actor,
    object: session(id),
    context: context(tenant),
    payload: input,
  }),
  cancel: (actor: string, tenant: string, id: string, reason?: string): EventDraft => ({
    type: 'classroom.session.cancelled',
    actor,
    object: session(id),
    context: context(tenant),
    payload: reason ? { reason } : {},
  }),
  mark: (
    actor: string,
    tenant: string,
    sessionId: string,
    record: AttendancePayload,
  ): EventDraft => ({
    type: 'classroom.attendance.marked',
    actor,
    object: session(sessionId),
    context: context(tenant),
    payload: record,
  }),
  /** A trainer opens the sign-in of a session: the secret its codes come from. */
  openSignIn: (actor: string, tenant: string, id: string, secret: string): EventDraft => ({
    type: 'classroom.signin.opened',
    actor,
    object: session(id),
    context: context(tenant),
    payload: { secret },
  }),
  signIn: (actor: string, tenant: string, id: string, payload: PresencePayload): EventDraft => ({
    type: 'classroom.presence.signed',
    actor,
    object: session(id),
    context: context(tenant),
    payload,
  }),
  confirm: (
    actor: string,
    tenant: string,
    id: string,
    payload: ConfirmationPayload,
  ): EventDraft => ({
    type: 'classroom.presence.confirmed',
    actor,
    object: session(id),
    context: context(tenant),
    payload,
  }),
  signByHand: (
    actor: string,
    tenant: string,
    id: string,
    payload: HandSignaturePayload,
  ): EventDraft => ({
    type: 'classroom.presence.signed-by-hand',
    actor,
    object: session(id),
    context: context(tenant),
    payload,
  }),
  signSheet: (actor: string, tenant: string, id: string): EventDraft => ({
    type: 'classroom.sheet.signed',
    actor,
    object: session(id),
    context: context(tenant),
    payload: {},
  }),
  leave: (actor: string, tenant: string, id: string, payload: DeparturePayload): EventDraft => ({
    type: 'classroom.learner.left',
    actor,
    object: session(id),
    context: context(tenant),
    payload,
  }),
  /** They came back, or it was noted by mistake. */
  comeBack: (actor: string, tenant: string, id: string, learner: string): EventDraft => ({
    type: 'classroom.learner.returned',
    actor,
    object: session(id),
    context: context(tenant),
    payload: { learner },
  }),
  saveRubric: (actor: string, tenant: string, id: string, input: RubricInput): EventDraft => ({
    type: 'classroom.rubric.saved',
    actor,
    object: { kind: 'rubric', id },
    context: context(tenant),
    payload: input,
  }),
  archiveRubric: (actor: string, tenant: string, id: string): EventDraft => ({
    type: 'classroom.rubric.archived',
    actor,
    object: { kind: 'rubric', id },
    context: context(tenant),
  }),
  evaluate: (
    actor: string,
    tenant: string,
    id: string,
    evaluation: EvaluationPayload,
  ): EventDraft => ({
    type: 'classroom.evaluation.recorded',
    actor,
    object: { kind: 'evaluation', id },
    context: context(tenant),
    payload: evaluation,
  }),
  settings: (actor: string, tenant: string, settings: ClassroomSettings): EventDraft => ({
    type: 'classroom.settings.updated',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: context(tenant),
    payload: settings,
  }),
};
