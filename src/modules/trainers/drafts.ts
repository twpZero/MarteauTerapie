import type { EventDraft } from '@/core';
import type {
  AssessmentPayload,
  FlightPayload,
  LogEntryPayload,
  ObservationPayload,
  PlanPayload,
  SeasonInput,
  TrainerFramework,
  TrainersSettings,
} from './types';

const context = (tenant: string) => ({ tenant, scope: { kind: 'tenant' as const } });
const trainer = (id: string) => ({ kind: 'trainer', id });

const about = <P>(type: string, actor: string, tenant: string, id: string, payload: P) =>
  ({ type, actor, object: trainer(id), context: context(tenant), payload }) as EventDraft;

const withNote = (note?: string) => (note?.trim() ? { note: note.trim() } : {});

export const trainersDrafts = {
  importFramework: (actor: string, tenant: string, framework: TrainerFramework): EventDraft => ({
    type: 'trainers.framework.imported',
    actor,
    object: { kind: 'framework', id: framework.id },
    context: context(tenant),
    payload: { framework },
  }),
  settings: (actor: string, tenant: string, settings: TrainersSettings): EventDraft => ({
    type: 'trainers.settings.updated',
    actor,
    object: { kind: 'tenant', id: tenant },
    context: context(tenant),
    payload: settings,
  }),
  /** By hand, as older organisations did: the trainer role is enough today. */
  enrol: (actor: string, tenant: string, id: string, coaches: string[]) =>
    about('trainers.trainer.enrolled', actor, tenant, id, { coaches }),
  setCoaches: (actor: string, tenant: string, id: string, coaches: string[]) =>
    about('trainers.trainer.updated', actor, tenant, id, { coaches }),
  withdraw: (actor: string, tenant: string, id: string) =>
    about('trainers.trainer.withdrawn', actor, tenant, id, {}),
  profile: (actor: string, tenant: string, prefs: { showRank: boolean; feminine: boolean }) =>
    about('trainers.profile.updated', actor, tenant, actor, prefs),
  awardBadge: (actor: string, tenant: string, id: string, badge: string, note?: string) =>
    about('trainers.microbadge.awarded', actor, tenant, id, { badge, ...withNote(note) }),
  awardAchievement: (
    actor: string,
    tenant: string,
    id: string,
    achievement: string,
    note?: string,
  ) => about('trainers.achievement.awarded', actor, tenant, id, { achievement, ...withNote(note) }),
  revoke: (
    actor: string,
    tenant: string,
    id: string,
    kind: 'badge' | 'achievement',
    awardId: string,
    reason?: string,
  ) =>
    about('trainers.award.revoked', actor, tenant, id, {
      kind,
      id: awardId,
      ...(reason?.trim() ? { reason: reason.trim() } : {}),
    }),
  awardGrade: (actor: string, tenant: string, id: string, grade: number, note?: string) =>
    about('trainers.grade.awarded', actor, tenant, id, { grade, ...withNote(note) }),
  log: (actor: string, tenant: string, entry: LogEntryPayload) =>
    about('trainers.log.entered', actor, tenant, actor, entry),
  flight: (actor: string, tenant: string, record: FlightPayload) =>
    about('trainers.flight.recorded', actor, tenant, actor, record),
  removeFlight: (actor: string, tenant: string, record: string) =>
    about('trainers.flight.removed', actor, tenant, actor, { record }),
  observe: (actor: string, tenant: string, id: string, observation: ObservationPayload) =>
    about('trainers.observation.recorded', actor, tenant, id, observation),
  assess: (actor: string, tenant: string, id: string, assessment: AssessmentPayload) =>
    about('trainers.assessment.recorded', actor, tenant, id, assessment),
  plan: (actor: string, tenant: string, id: string, plan: PlanPayload) =>
    about('trainers.plan.set', actor, tenant, id, plan),
  season: (actor: string, tenant: string, id: string, input: SeasonInput): EventDraft => ({
    type: 'trainers.season.set',
    actor,
    object: { kind: 'season', id },
    context: context(tenant),
    payload: input,
  }),
  progress: (actor: string, tenant: string, id: string, value: number): EventDraft => ({
    type: 'trainers.season.progressed',
    actor,
    object: { kind: 'season', id },
    context: context(tenant),
    payload: { value },
  }),
};
