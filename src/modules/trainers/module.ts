import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { invitedAsTrainer, memberOf } from '../tenancy';
import {
  activeTrainer,
  coachesOf,
  evaluates,
  managesTrainers,
  TRAINERS,
  trainerOf,
  trainersOf,
  trainersProjection,
} from './state';
import { STARS, type Validation } from './types';
import {
  assessmentErrors,
  coachesErrors,
  flightErrors,
  frameworkErrors,
  isId,
  isText,
  logErrors,
  noteErrors,
  observationErrors,
  planErrors,
  seasonErrors,
} from './validate';

const manages = (e: DomainEvent, state: StateView) =>
  managesTrainers(state, e.context.tenant, e.actor) && !!memberOf(state, e.context.tenant, e.actor);

/** Coaches are members of the organisation, other than the trainer. */
const coachesFit = (e: DomainEvent, state: StateView) =>
  (e.payload as { coaches: string[] }).coaches.every(
    (c) => c !== e.object.id && !!memberOf(state, e.context.tenant, c),
  );

/**
 * Who may confirm a micro-badge. A check of the work ("auto") may be claimed by the trainer
 * with the evidence; a peer's badge needs another trainer or a coach; a coach's badge needs
 * a coach or a manager. Nobody confirms their own peer or coach badge.
 */
export function mayValidate(
  state: StateView,
  tenant: string,
  actor: string,
  trainer: string,
  validation: Validation,
): boolean {
  if (!activeTrainer(state, tenant, trainer)) return false;
  if (evaluates(state, tenant, actor, trainer)) return true;
  if (validation === 'auto' && actor === trainer) return true;
  return validation !== 'coach' && actor !== trainer && !!activeTrainer(state, tenant, actor);
}

const reviewed = (e: DomainEvent, state: StateView) =>
  evaluates(state, e.context.tenant, e.actor, e.object.id);

const sealForTrainer = (_: unknown, e: DomainEvent) => `coaching:${e.object.id}`;

/**
 * Joining with a trainer invite enrols the new member, by rule only: the invite, made by
 * someone who runs the programme, is the decision.
 */
const selfEnrolledByInvite = (e: DomainEvent, state: StateView) =>
  e.context.source === 'rule' &&
  e.actor === e.object.id &&
  invitedAsTrainer(state, e.context.tenant, e.actor);

export const trainersModule = defineModule({
  id: TRAINERS,
  eventTypes: {
    'trainers.framework.imported': {
      verb: Verbs.created,
      validate: frameworkErrors,
      authorize: manages,
    },
    'trainers.settings.updated': {
      verb: Verbs.updated,
      validate: (p) => {
        const theme = (p as { theme?: unknown }).theme;
        return theme === undefined || isId(theme) ? [] : ['theme'];
      },
      authorize: (e, state) => {
        const { theme } = e.payload as { theme?: string };
        const framework = trainersOf(state, e.context.tenant).framework;
        return manages(e, state) && (!theme || !!framework?.themes.some((t) => t.id === theme));
      },
    },
    'trainers.trainer.enrolled': {
      verb: Verbs.joined,
      validate: coachesErrors,
      authorize: (e, state) =>
        (manages(e, state) || selfEnrolledByInvite(e, state)) &&
        !!memberOf(state, e.context.tenant, e.object.id) &&
        !activeTrainer(state, e.context.tenant, e.object.id) &&
        coachesFit(e, state),
    },
    'trainers.trainer.updated': {
      verb: Verbs.updated,
      validate: coachesErrors,
      authorize: (e, state) =>
        manages(e, state) &&
        !!activeTrainer(state, e.context.tenant, e.object.id) &&
        coachesFit(e, state),
    },
    'trainers.trainer.withdrawn': {
      verb: Verbs.deleted,
      authorize: (e, state) =>
        manages(e, state) && !!activeTrainer(state, e.context.tenant, e.object.id),
    },
    'trainers.profile.updated': {
      verb: Verbs.updated,
      validate: (p) => {
        const v = p as { showRank?: unknown; feminine?: unknown };
        return typeof v.showRank === 'boolean' && typeof v.feminine === 'boolean'
          ? []
          : ['showRank and feminine are true or false'];
      },
      authorize: (e, state) =>
        e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor),
    },
    'trainers.microbadge.awarded': {
      verb: Verbs.earned,
      validate: (p) => {
        const v = p as { badge?: unknown; note?: unknown };
        return [...(isId(v.badge) ? [] : ['badge']), ...noteErrors(v.note)];
      },
      authorize: (e, state) => {
        const tenant = e.context.tenant;
        const { badge } = e.payload as { badge: string };
        const def = trainersOf(state, tenant).framework?.badges.find((b) => b.id === badge);
        const trainer = trainerOf(state, tenant, e.object.id);
        return (
          !!def &&
          !!trainer &&
          !trainer.badges[badge] &&
          mayValidate(state, tenant, e.actor, e.object.id, def.validation)
        );
      },
    },
    'trainers.achievement.awarded': {
      verb: Verbs.earned,
      validate: (p) => {
        const v = p as { achievement?: unknown; note?: unknown };
        return [...(isId(v.achievement) ? [] : ['achievement']), ...noteErrors(v.note)];
      },
      authorize: (e, state) => {
        const tenant = e.context.tenant;
        const { achievement } = e.payload as { achievement: string };
        const known = trainersOf(state, tenant).framework?.achievements.some(
          (a) => a.id === achievement,
        );
        return (
          !!known &&
          reviewed(e, state) &&
          !trainerOf(state, tenant, e.object.id)!.achievements[achievement]
        );
      },
    },
    'trainers.award.revoked': {
      verb: Verbs.deleted,
      validate: (p) => {
        const v = p as { kind?: unknown; id?: unknown; reason?: unknown };
        return [
          ...(v.kind === 'badge' || v.kind === 'achievement' ? [] : ['kind']),
          ...(isId(v.id) ? [] : ['id']),
          ...(isText(v.reason, 500) ? [] : ['reason is at most 500 characters']),
        ];
      },
      authorize: (e, state) => {
        const { kind, id } = e.payload as { kind: 'badge' | 'achievement'; id: string };
        const trainer = trainerOf(state, e.context.tenant, e.object.id);
        const held = kind === 'badge' ? trainer?.badges[id] : trainer?.achievements[id];
        return !!held && reviewed(e, state);
      },
    },
    'trainers.grade.awarded': {
      verb: Verbs.earned,
      validate: (p) => {
        const v = p as { grade?: unknown; note?: unknown };
        const ok =
          typeof v.grade === 'number' &&
          Number.isInteger(v.grade) &&
          v.grade >= 1 &&
          v.grade <= STARS;
        return [...(ok ? [] : [`grade: 1 to ${STARS}`]), ...noteErrors(v.note)];
      },
      authorize: (e, state) =>
        reviewed(e, state) && !!trainersOf(state, e.context.tenant).framework,
    },
    // Private records: sealed for the trainer, their coaches and the managers. The payload
    // is sealed, so only the envelope is checked here.
    'trainers.log.entered': {
      verb: Verbs.updated,
      validate: logErrors,
      authorize: (e, state) =>
        e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor),
      sealWith: sealForTrainer,
    },
    'trainers.flight.recorded': {
      verb: Verbs.created,
      validate: flightErrors,
      authorize: (e, state) =>
        e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor),
      sealWith: sealForTrainer,
    },
    'trainers.flight.removed': {
      verb: Verbs.deleted,
      validate: (p) => (isId((p as { record?: unknown }).record) ? [] : ['record']),
      authorize: (e, state) =>
        e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor),
      sealWith: sealForTrainer,
    },
    'trainers.observation.recorded': {
      verb: Verbs.reviewed,
      validate: observationErrors,
      authorize: (e, state) =>
        reviewed(e, state) ||
        (e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor)),
      sealWith: sealForTrainer,
    },
    'trainers.assessment.recorded': {
      verb: Verbs.reviewed,
      validate: assessmentErrors,
      authorize: reviewed,
      sealWith: sealForTrainer,
    },
    'trainers.plan.set': {
      verb: Verbs.updated,
      validate: planErrors,
      authorize: (e, state) =>
        reviewed(e, state) ||
        (e.actor === e.object.id && !!activeTrainer(state, e.context.tenant, e.actor)),
      sealWith: sealForTrainer,
    },
    'trainers.season.set': {
      verb: Verbs.updated,
      validate: seasonErrors,
      authorize: manages,
    },
    'trainers.season.progressed': {
      verb: Verbs.updated,
      validate: (p) => {
        const value = (p as { value?: unknown }).value;
        return typeof value === 'number' && Number.isFinite(value) && value >= 0
          ? []
          : ['value is a number, 0 or more'];
      },
      authorize: (e, state) =>
        !!trainersOf(state, e.context.tenant).seasons[e.object.id] &&
        (manages(e, state) ||
          Object.values(trainersOf(state, e.context.tenant).trainers).some(
            (t) => !t.withdrawn && coachesOf(state, e.context.tenant, t.id).includes(e.actor),
          )),
    },
  },
  projections: [trainersProjection],
  queries: {
    'trainers.invitedTrainer': (state, args) =>
      invitedAsTrainer(state, String(args.tenant), String(args.user)) &&
      !activeTrainer(state, String(args.tenant), String(args.user)),
  },
  rules: [
    {
      id: 'trainers.enrol-invited',
      description: 'Joining with a trainer invite enrols the new member in the programme.',
      when: { type: 'tenancy.member.joined' },
      if: {
        query: 'trainers.invitedTrainer',
        args: { tenant: '{{event.context.tenant}}', user: '{{event.actor}}' },
        eq: true,
      },
      then: [
        {
          type: 'trainers.trainer.enrolled',
          object: { kind: 'trainer', id: '{{event.actor}}' },
          payload: { coaches: [] },
        },
      ],
    },
  ],
});
