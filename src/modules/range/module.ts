import { defineModule, Verbs, type DomainEvent, type StateView } from '@/core';
import { canLearn, exerciseOf } from '../catalog';
import { can } from '../tenancy';
import {
  isRunning,
  labOf,
  labPassedNow,
  labProgressOf,
  labSpecOf,
  labsPassed,
  objectivePassedBy,
  objectivesPassed,
  openLab,
  rangeConfigOf,
  rangeProjection,
} from './state';
import { PRACTICE_RANGE, type Lab, type LabObjective } from './types';

// ---- validation -----------------------------------------------------------------------

type Errors = string[];
type Payload = Record<string, unknown>;

const text = (v: unknown, field: string, max: number): Errors =>
  typeof v === 'string' && v.trim() && v.length <= max
    ? []
    : [`${field} is required, at most ${max} characters`];

const connectorErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.name, 'name', 80),
    ...(typeof v.url === 'string' &&
    /^https:\/\/[^\s/]+(\/\S*)?$/.test(v.url) &&
    v.url.length <= 500
      ? []
      : ['url must be an https address']),
    ...(v.enabled === undefined || typeof v.enabled === 'boolean'
      ? []
      : ['enabled must be true or false']),
  ];
};

const startErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.exercise, 'exercise', 200),
    ...text(v.range, 'range', 200),
    ...text(v.scenario, 'scenario', 200),
    ...text(v.session, 'session', 500),
    ...(Number.isInteger(v.minutes) ? [] : ['minutes must be a whole number']),
  ];
};

const submitErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.lab, 'lab', 200),
    ...text(v.objective, 'objective', 200),
    ...(v.answer === undefined || (typeof v.answer === 'string' && v.answer.length <= 500)
      ? []
      : ['answer must be at most 500 characters']),
    ...(v.verdict === undefined || typeof v.verdict === 'boolean'
      ? []
      : ['verdict must be true or false']),
  ];
};

const STOP_REASONS = ['stopped', 'expired', 'lost'];

// ---- authorization --------------------------------------------------------------------

const tenantId = (e: DomainEvent) => e.context.tenant;

function canStart(e: DomainEvent, state: StateView): boolean {
  const tenant = tenantId(e);
  const p = e.payload as Payload;
  const exercise = String(p.exercise);
  const spec = labSpecOf(state, tenant, exercise);
  const x = exerciseOf(state, tenant, exercise);
  const running = openLab(state, tenant, e.actor, exercise);
  const rangeOn =
    p.range === PRACTICE_RANGE || !!rangeConfigOf(state, tenant, String(p.range))?.enabled;
  return (
    !!spec &&
    !!x &&
    spec.range === p.range &&
    spec.scenario === p.scenario &&
    spec.timeLimit === p.minutes &&
    rangeOn &&
    !labOf(state, tenant, e.object.id) &&
    !(running && isRunning(running, e.time)) &&
    canLearn(state, tenant, e.actor, x.lesson)
  );
}

/** The actor's running lab and the objective the event is about. */
function ownObjective(
  e: DomainEvent,
  state: StateView,
): { lab: Lab; objective: LabObjective } | undefined {
  const p = e.payload as Payload;
  const lab = labOf(state, tenantId(e), String(p.lab));
  if (!lab || lab.user !== e.actor || !isRunning(lab, e.time)) return undefined;
  const objective = labSpecOf(state, lab.tenant, lab.exercise)?.objectives.find(
    (o) => o.id === p.objective,
  );
  // The object names the objective within its exercise, so rewards count it once.
  if (!objective || e.object.id !== `${lab.exercise}/${objective.id}`) return undefined;
  return { lab, objective };
}

function canSubmit(e: DomainEvent, state: StateView): boolean {
  const found = ownObjective(e, state);
  if (!found) return false;
  const p = e.payload as Payload;
  return found.objective.check.kind === 'flag'
    ? typeof p.answer === 'string'
    : typeof p.verdict === 'boolean';
}

function canRevealHint(e: DomainEvent, state: StateView): boolean {
  const found = ownObjective(e, state);
  if (!found?.objective.hint) return false;
  const progress = labProgressOf(state, tenantId(e), e.actor, found.lab.exercise);
  return !(found.objective.id in progress.hints) && !(found.objective.id in progress.passed);
}

function canStop(e: DomainEvent, state: StateView): boolean {
  const lab = labOf(state, tenantId(e), e.object.id);
  return (
    !!lab &&
    lab.user === e.actor &&
    !lab.stoppedAt &&
    STOP_REASONS.includes(String((e.payload as Payload).reason))
  );
}

// ---- module ---------------------------------------------------------------------------

const ctx = '{{event.context.tenant}}';

export const rangeModule = defineModule({
  id: 'range',
  eventTypes: {
    'range.connector.saved': {
      verb: Verbs.updated,
      validate: connectorErrors,
      authorize: (e, state) =>
        e.object.id !== PRACTICE_RANGE && can(state, tenantId(e), e.actor, 'range.manage'),
    },
    'range.lab.started': { verb: Verbs.launched, validate: startErrors, authorize: canStart },
    'range.lab.stopped': { verb: Verbs.terminated, authorize: canStop },
    'range.objective.submitted': {
      verb: Verbs.answered,
      validate: submitErrors,
      authorize: canSubmit,
    },
    'range.hint.revealed': { verb: Verbs.experienced, authorize: canRevealHint },
    // Derived only: checked by the rules below.
    'range.objective.passed': { verb: Verbs.passed, authorize: () => false },
  },
  projections: [rangeProjection],
  queries: {
    'range.objectivePassedBy': (state, a) => objectivePassedBy(state, String(a.submission)),
    'range.labPassedNow': (state, a) =>
      labPassedNow(state, String(a.tenant), String(a.user), String(a.exercise)),
  },
  progress: {
    objectives: (state, s) => objectivesPassed(state, s.tenant, s.user),
    labs: (state, s) => labsPassed(state, s.tenant, s.user),
  },
  rules: [
    {
      id: 'range.objective-passed',
      description: 'A correct flag, or a check the range confirms, meets the objective.',
      when: { type: 'range.objective.submitted' },
      forEach: { query: 'range.objectivePassedBy', args: { submission: '{{event.id}}' } },
      onceKey: `{{event.actor}}|${ctx}|{{event.object.id}}`,
      then: [
        {
          type: 'range.objective.passed',
          object: { kind: 'objective', id: '{{event.object.id}}' },
          payload: {
            exercise: '{{item.exercise}}',
            objective: '{{item.objective}}',
            lab: '{{item.lab}}',
            points: '{{item.points}}',
          },
        },
      ],
    },
    {
      id: 'range.lab-passed',
      description: 'Meeting enough objectives of a lab passes the exercise.',
      when: { type: 'range.objective.passed' },
      forEach: {
        query: 'range.labPassedNow',
        args: { tenant: ctx, user: '{{event.actor}}', exercise: '{{event.payload.exercise}}' },
      },
      onceKey: `{{event.actor}}|${ctx}|{{event.payload.exercise}}`,
      then: [
        {
          type: 'catalog.exercise.passed',
          object: { kind: 'exercise', id: '{{event.payload.exercise}}' },
          // The template keeps the number type once resolved.
          result: { score: '{{item.score}}' as unknown as number, success: true },
        },
      ],
    },
  ],
});
