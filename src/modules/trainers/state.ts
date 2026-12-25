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

/** Has the trainer role, stored as `teacher` since the first version. */
const hasRole = (state: StateView, tenant: string, id: string) =>
  !!memberOf(state, tenant, id)?.roles.includes('teacher');

/** Has the trainer role and no trainer file under it yet. */
export const needsFile = (state: StateView, tenant: string, id: string) =>
  hasRole(state, tenant, id) && !trainerOf(state, tenant, id)?.byRole;

/**
 * A trainer of the programme: a member with the trainer role, or one enrolled by hand
 * without it, as older organisations did, until they are withdrawn.
 */
export function activeTrainer(state: StateView, tenant: string, id: string): Trainer | undefined {
  const t = trainerOf(state, tenant, id);
  if (!t || !memberOf(state, tenant, id)) return undefined;
  return hasRole(state, tenant, id) || (!t.byRole && !t.withdrawn) ? t : undefined;
}

export const activeTrainers = (state: StateView, tenant: string): Trainer[] =>
  Object.keys(trainersOf(state, tenant).trainers).flatMap(
    (id) => activeTrainer(state, tenant, id) ?? [],
  );

/** Enrolled by hand without the role: only these can be withdrawn by hand. */
export const withoutRole = (state: StateView, tenant: string, id: string) =>
  !!activeTrainer(state, tenant, id) && !hasRole(state, tenant, id);

/**
 * Whether a manager may enrol `id` by hand. The app no longer does, but older logs hold
 * enrolments of people who now have a file through their role: those choose the coaches.
 */
export function mayBeEnrolled(state: StateView, tenant: string, id: string): boolean {
  const t = activeTrainer(state, tenant, id);
  return !t || !t.enrolled || t.withdrawn;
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
  return activeTrainers(state, tenant).some((t) => t.id === userId || t.coaches.includes(userId));
}

// ---- projection ---------------------------------------------------------------

const newTrainer = (id: string, coaches: string[], since: string): Trainer => ({
  id,
  coaches,
  since,
  byRole: false,
  enrolled: false,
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
          const known = t.trainers[id] ?? newTrainer(id, coaches, e.time);
          if (e.context.source === 'rule') {
            // The role opens the file, and never touches one that is there
            return { ...t, trainers: { ...t.trainers, [id]: { ...known, byRole: true } } };
          }
          // Hours declared then count up to the day they were enrolled: so do sessions
          const first = known.byRole && !known.enrolled && !known.withdrawn;
          const trainer = {
            ...known,
            coaches,
            enrolled: true,
            withdrawn: false,
            ...(first ? { since: e.time } : {}),
          };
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
