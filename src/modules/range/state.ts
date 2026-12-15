import { defineProjection, type DomainEvent, type StateView } from '@/core';
import { exerciseOf } from '../catalog';
import { flagMatches, totalPoints } from './exercise';
import {
  HINT_PENALTY,
  type Lab,
  type LabProgress,
  type LabSpec,
  type RangeConfig,
  type RangeState,
  type StopReason,
  type Submission,
} from './types';

export const RANGE = 'range';

type Payload = Record<string, unknown>;

const emptyProgress = (): LabProgress => ({ passed: {}, hints: {}, submissions: 0, labs: 0 });
const NO_PROGRESS = emptyProgress();
const key = (tenant: string, user: string) => `${tenant}|${user}`;

function inProgress(
  s: RangeState,
  tenant: string,
  user: string,
  exercise: string,
  f: (p: LabProgress) => LabProgress,
): RangeState {
  const k = key(tenant, user);
  const mine = s.progress[k] ?? {};
  return {
    ...s,
    progress: { ...s.progress, [k]: { ...mine, [exercise]: f(mine[exercise] ?? emptyProgress()) } },
  };
}

const addMinutes = (iso: string, minutes: number) =>
  new Date(Date.parse(iso) + minutes * 60_000).toISOString();

export const rangeProjection = defineProjection<RangeState>({
  name: RANGE,
  initial: () => ({ ranges: {}, labs: {}, submissions: {}, progress: {} }),
  apply(s, e: DomainEvent) {
    const tenant = e.context.tenant;
    const id = e.object.id;
    const p = (e.payload ?? {}) as Payload;
    switch (e.type) {
      case 'range.connector.saved': {
        const config: RangeConfig = {
          id,
          name: String(p.name).trim(),
          url: String(p.url).trim(),
          enabled: p.enabled !== false,
        };
        return { ...s, ranges: { ...s.ranges, [tenant]: { ...s.ranges[tenant], [id]: config } } };
      }
      case 'range.lab.started': {
        const lab: Lab = {
          id,
          tenant,
          user: e.actor,
          exercise: String(p.exercise),
          range: String(p.range),
          scenario: String(p.scenario),
          session: String(p.session),
          startedAt: e.time,
          expiresAt: addMinutes(e.time, Number(p.minutes)),
        };
        const next = { ...s, labs: { ...s.labs, [id]: lab } };
        return inProgress(next, tenant, e.actor, lab.exercise, (x) => ({ ...x, labs: x.labs + 1 }));
      }
      case 'range.lab.stopped': {
        const lab = s.labs[id];
        if (!lab) return s;
        const stopped = { ...lab, stoppedAt: e.time, reason: p.reason as StopReason };
        return { ...s, labs: { ...s.labs, [id]: stopped } };
      }
      case 'range.objective.submitted': {
        const lab = s.labs[String(p.lab)];
        if (!lab) return s;
        const submission: Submission = {
          tenant,
          user: e.actor,
          lab: lab.id,
          exercise: lab.exercise,
          objective: String(p.objective),
          ...(typeof p.answer === 'string' ? { answer: p.answer } : {}),
          ...(typeof p.verdict === 'boolean' ? { verdict: p.verdict } : {}),
        };
        const next = { ...s, submissions: { ...s.submissions, [e.id]: submission } };
        return inProgress(next, tenant, e.actor, lab.exercise, (x) => ({
          ...x,
          submissions: x.submissions + 1,
        }));
      }
      case 'range.hint.revealed': {
        const lab = s.labs[String(p.lab)];
        if (!lab) return s;
        return inProgress(s, tenant, e.actor, lab.exercise, (x) => ({
          ...x,
          hints: { ...x.hints, [String(p.objective)]: e.time },
        }));
      }
      case 'range.objective.passed':
        return inProgress(s, tenant, e.actor, String(p.exercise), (x) => ({
          ...x,
          passed: { ...x.passed, [String(p.objective)]: Number(p.points) },
        }));
      case 'catalog.exercise.passed': {
        // Only lab exercises have range progress.
        if (!s.progress[key(tenant, e.actor)]?.[id]) return s;
        return inProgress(s, tenant, e.actor, id, (x) => ({
          ...x,
          passedAt: x.passedAt ?? e.time,
        }));
      }
      default:
        return s;
    }
  },
});

// ---- selectors ---------------------------------------------------------------------------

export const rangeOf = (state: StateView) => state.get<RangeState>(RANGE);

/** Ranges an organisation connected, by name. */
export const rangesOf = (state: StateView, tenant: string): RangeConfig[] =>
  Object.values(rangeOf(state).ranges[tenant] ?? {}).sort((a, b) => a.name.localeCompare(b.name));

export const rangeConfigOf = (state: StateView, tenant: string, id: string) =>
  rangeOf(state).ranges[tenant]?.[id];

export function labOf(state: StateView, tenant: string, id: string): Lab | undefined {
  const lab = rangeOf(state).labs[id];
  return lab && lab.tenant === tenant ? lab : undefined;
}

/** Running at a given instant: neither stopped nor expired. */
export const isRunning = (lab: Lab, at: string) => !lab.stoppedAt && at < lab.expiresAt;

/** The learner's lab for an exercise that is not stopped (it may have expired). */
export function openLab(
  state: StateView,
  tenant: string,
  user: string,
  exercise: string,
): Lab | undefined {
  return Object.values(rangeOf(state).labs)
    .filter((l) => l.tenant === tenant && l.user === user && l.exercise === exercise)
    .filter((l) => !l.stoppedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
}

export function labSpecOf(state: StateView, tenant: string, exercise: string) {
  const x = exerciseOf(state, tenant, exercise);
  return x?.kind === 'lab' ? (x.spec as LabSpec) : undefined;
}

export const labProgressOf = (
  state: StateView,
  tenant: string,
  user: string,
  exercise: string,
): LabProgress => rangeOf(state).progress[key(tenant, user)]?.[exercise] ?? NO_PROGRESS;

/** Points an objective is worth now: halved once its hint was revealed. */
export const pointsFor = (points: number, hinted: boolean) =>
  hinted ? Math.ceil(points * (1 - HINT_PENALTY)) : points;

export interface LabScore {
  earned: number;
  total: number;
  /** Share of points earned, hints counted, 0..1 */
  score: number;
  /** Whether enough objectives are met to pass, whatever the hints */
  passed: boolean;
}

export function labScore(spec: LabSpec, progress: LabProgress): LabScore {
  const total = totalPoints(spec);
  const met = spec.objectives.filter((o) => o.id in progress.passed);
  const earned = met.reduce((n, o) => n + (progress.passed[o.id] ?? 0), 0);
  const cleared = met.reduce((n, o) => n + o.points, 0);
  return {
    earned,
    total,
    score: total ? earned / total : 0,
    passed: total > 0 && cleared / total >= spec.passScore - 1e-9,
  };
}

/** For the rule: the objective a submission passes, if it is correct. */
export function objectivePassedBy(state: StateView, submissionId: string) {
  const sub = rangeOf(state).submissions[submissionId];
  if (!sub) return [];
  const spec = labSpecOf(state, sub.tenant, sub.exercise);
  const objective = spec?.objectives.find((o) => o.id === sub.objective);
  if (!objective) return [];
  const correct =
    objective.check.kind === 'flag'
      ? flagMatches(objective.check, sub.answer)
      : sub.verdict === true;
  if (!correct) return [];
  const progress = labProgressOf(state, sub.tenant, sub.user, sub.exercise);
  if (objective.id in progress.passed) return [];
  return [
    {
      exercise: sub.exercise,
      objective: objective.id,
      lab: sub.lab,
      points: pointsFor(objective.points, objective.id in progress.hints),
    },
  ];
}

/** For the rule: the lab exercise is now passed (and was not before). */
export function labPassedNow(state: StateView, tenant: string, user: string, exercise: string) {
  const spec = labSpecOf(state, tenant, exercise);
  const progress = labProgressOf(state, tenant, user, exercise);
  if (!spec || progress.passedAt) return [];
  const s = labScore(spec, progress);
  return s.passed ? [{ score: Math.round(s.score * 100) / 100 }] : [];
}

const mine = (state: StateView, tenant: string, user: string) =>
  Object.values(rangeOf(state).progress[key(tenant, user)] ?? {});

export const objectivesPassed = (state: StateView, tenant: string, user: string) =>
  mine(state, tenant, user).reduce((n, p) => n + Object.keys(p.passed).length, 0);

export const labsPassed = (state: StateView, tenant: string, user: string) =>
  mine(state, tenant, user).filter((p) => p.passedAt).length;
