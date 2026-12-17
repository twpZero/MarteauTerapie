import { defineProjection, type StateView } from '@/core';
import { can, memberOf, tenancyOf } from '../tenancy';
import { mondayOf } from './weeks';
import type {
  AssessmentPayload,
  FlightPayload,
  LogEntryPayload,
  ObservationPayload,
  PlanPayload,
  SeasonInput,
  Trainer,
  TrainerFramework,
  TrainersSettings,
  TrainersState,
  TrainersTenant,
} from './types';

export const TRAINERS = 'trainers';

const EMPTY: TrainersTenant = { settings: {}, trainers: {}, seasons: {} };

export const trainersOf = (state: StateView, tenant: string): TrainersTenant =>
  state.get<TrainersState>(TRAINERS).tenants[tenant] ?? EMPTY;

export const trainerOf = (state: StateView, tenant: string, id: string): Trainer | undefined =>
  trainersOf(state, tenant).trainers[id];

/** Enrolled, not withdrawn, and still a member. */
export function activeTrainer(state: StateView, tenant: string, id: string): Trainer | undefined {
  const t = trainerOf(state, tenant, id);
  return t && !t.withdrawn && memberOf(state, tenant, id) ? t : undefined;
}

export const managesTrainers = (state: StateView, tenant: string, userId: string) =>
  can(state, tenant, userId, 'trainers.manage');

export function coachesOf(state: StateView, tenant: string, trainer: string): string[] {
  const t = activeTrainer(state, tenant, trainer);
  return t ? t.coaches.filter((c) => c !== trainer && memberOf(state, tenant, c)) : [];
}

/** Coaches and managers rate a trainer's sessions and award grades; never the trainer. */
export function evaluates(state: StateView, tenant: string, actor: string, trainer: string) {
  return (
    actor !== trainer &&
    !!activeTrainer(state, tenant, trainer) &&
    (coachesOf(state, tenant, trainer).includes(actor) || managesTrainers(state, tenant, actor))
  );
}

/**
 * Who reads a trainer's private records (logbook, observations, plan): the trainer, their
 * coaches and the managers of the programme. Nobody else, not even other teachers.
 */
export function coachingReaders(state: StateView, tenant: string, trainer: string): string[] {
  if (!trainerOf(state, tenant, trainer) || !memberOf(state, tenant, trainer)) return [];
  const managers = Object.keys(tenancyOf(state).tenants[tenant]?.members ?? {}).filter((u) =>
    managesTrainers(state, tenant, u),
  );
  return [...new Set([trainer, ...coachesOf(state, tenant, trainer), ...managers])].sort();
}

/** Trainers whose private records `userId` may read. */
export function coachedBy(state: StateView, tenant: string, userId: string): string[] {
  return Object.keys(trainersOf(state, tenant).trainers)
    .filter((t) => coachingReaders(state, tenant, t).includes(userId))
    .sort();
}

/** Show the trainer pages to trainers, their coaches and the programme's managers. */
export function inProgramme(state: StateView, tenant: string, userId: string): boolean {
  if (!memberOf(state, tenant, userId)) return false;
  if (managesTrainers(state, tenant, userId)) return true;
  return Object.values(trainersOf(state, tenant).trainers).some(
    (t) => !t.withdrawn && (t.id === userId || t.coaches.includes(userId)),
  );
}

// ---- projection ---------------------------------------------------------------

const newTrainer = (id: string, coaches: string[], since: string): Trainer => ({
  id,
  coaches,
  since,
  withdrawn: false,
  showRank: false,
  feminine: false,
  badges: {},
  achievements: {},
  grades: [],
  log: {},
  flights: [],
  observations: [],
});

const update = (
  s: TrainersState,
  tenant: string,
  f: (t: TrainersTenant) => TrainersTenant,
): TrainersState => ({ tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? EMPTY) } });

const withTrainer = (
  s: TrainersState,
  tenant: string,
  id: string,
  f: (t: Trainer) => Trainer,
): TrainersState =>
  update(s, tenant, (t) => {
    const trainer = t.trainers[id];
    return trainer ? { ...t, trainers: { ...t.trainers, [id]: f(trainer) } } : t;
  });

const note = (p: { note?: string }) => (p.note ? { note: p.note } : {});

export const trainersProjection = defineProjection<TrainersState>({
  name: TRAINERS,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const tenant = e.context.tenant;
    const id = e.object.id;
    const award = { by: e.actor, at: e.time, event: e.id };
    switch (e.type) {
      case 'trainers.framework.imported': {
        const { framework } = e.payload as { framework: TrainerFramework };
        return update(s, tenant, (t) => ({ ...t, framework }));
      }
      case 'trainers.settings.updated':
        return update(s, tenant, (t) => ({ ...t, settings: e.payload as TrainersSettings }));
      case 'trainers.trainer.enrolled': {
        const { coaches } = e.payload as { coaches: string[] };
        return update(s, tenant, (t) => {
          const known = t.trainers[id];
          const trainer = known
            ? { ...known, coaches, withdrawn: false }
            : newTrainer(id, coaches, e.time);
          return { ...t, trainers: { ...t.trainers, [id]: trainer } };
        });
      }
      case 'trainers.trainer.updated': {
        const { coaches } = e.payload as { coaches: string[] };
        return withTrainer(s, tenant, id, (t) => ({ ...t, coaches }));
      }
      case 'trainers.trainer.withdrawn':
        return withTrainer(s, tenant, id, (t) => ({ ...t, withdrawn: true }));
      case 'trainers.profile.updated': {
        const p = e.payload as { showRank: boolean; feminine: boolean };
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          showRank: p.showRank,
          feminine: p.feminine,
        }));
      }
      case 'trainers.microbadge.awarded': {
        const p = e.payload as { badge: string; note?: string };
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          badges: { ...t.badges, [p.badge]: { ...award, ...note(p) } },
        }));
      }
      case 'trainers.achievement.awarded': {
        const p = e.payload as { achievement: string; note?: string };
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          achievements: { ...t.achievements, [p.achievement]: { ...award, ...note(p) } },
        }));
      }
      case 'trainers.award.revoked': {
        const p = e.payload as { kind: 'badge' | 'achievement'; id: string };
        return withTrainer(s, tenant, id, (t) => {
          const key = p.kind === 'badge' ? 'badges' : 'achievements';
          const rest = { ...t[key] };
          delete rest[p.id];
          return { ...t, [key]: rest };
        });
      }
      case 'trainers.grade.awarded': {
        const p = e.payload as { grade: number; note?: string };
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          grades: [...t.grades, { grade: p.grade, ...award, ...note(p) }],
        }));
      }
      case 'trainers.log.entered': {
        const p = e.payload as LogEntryPayload;
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          log: { ...t.log, [p.week]: { ...p, at: e.time } },
        }));
      }
      case 'trainers.flight.recorded': {
        const p = e.payload as FlightPayload;
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          flights: [...t.flights, { ...p, id: e.id, week: mondayOf(p.date), at: e.time }],
        }));
      }
      case 'trainers.flight.removed': {
        const { record } = e.payload as { record: string };
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          flights: t.flights.filter((f) => f.id !== record),
        }));
      }
      case 'trainers.observation.recorded': {
        const p = e.payload as ObservationPayload;
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          observations: [...t.observations, { ...p, id: e.id, ...award }],
        }));
      }
      case 'trainers.assessment.recorded':
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          assessment: { ...(e.payload as AssessmentPayload), ...award },
        }));
      case 'trainers.plan.set':
        return withTrainer(s, tenant, id, (t) => ({
          ...t,
          plan: { ...(e.payload as PlanPayload), ...award },
        }));
      case 'trainers.season.set': {
        const input = e.payload as SeasonInput;
        return update(s, tenant, (t) => ({
          ...t,
          seasons: {
            ...t.seasons,
            [id]: { ...input, id, progress: t.seasons[id]?.progress ?? 0 },
          },
        }));
      }
      case 'trainers.season.progressed': {
        const { value } = e.payload as { value: number };
        return update(s, tenant, (t) => {
          const season = t.seasons[id];
          return season
            ? {
                ...t,
                seasons: { ...t.seasons, [id]: { ...season, progress: value, updatedAt: e.time } },
              }
            : t;
        });
      }
      default:
        return s;
    }
  },
});
