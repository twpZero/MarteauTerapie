import type { StateView } from '@/core';
import { focusOf, ratingsIn, type RatingValue } from '../assessment';
import { catalogOf, progressOf } from '../catalog';
import { selfViews } from '../checkin';
import { classroomOf, latestEvaluation } from '../classroom';
import { alignmentsFor, tenantOf } from '../competency';
import type { TrainingContent } from './trainings';
import type { TrainingResults } from './types';

/**
 * What a learner showed during a training, from what sessions and courses already hold:
 * the skills they aim at with the trainers' latest rating, the rubrics filled in, and the
 * exercises of its courses. With `self`, how they placed themselves too. `nameOf` names a skill in the reader's language: the
 * attestation keeps the words it was signed with.
 */
export function trainingResults(
  state: StateView,
  tenant: string,
  learner: string,
  content: TrainingContent,
  nameOf: (competency: string) => string,
  { self = false } = {},
): TrainingResults {
  const room = classroomOf(state, tenant);
  const sessions = content.sessions
    .flatMap((id) => room.sessions[id] ?? [])
    .sort((a, b) => a.start.localeCompare(b.start));
  const { competencies } = tenantOf(state, tenant);
  const aims = new Set(sessions.flatMap((s) => focusOf(state, tenant, s)));
  for (const course of content.courses)
    alignmentsFor(state, tenant, { kind: 'course', id: course })
      .map((a) => a.competency)
      .filter((id) => competencies[id] && !competencies[id].archived)
      .forEach((id) => aims.add(id));

  const seen: Record<string, { rating: RatingValue; at: string }> = {};
  for (const s of sessions)
    for (const [id, r] of Object.entries(ratingsIn(state, tenant, s.id, learner)))
      if (r.rating > 0 && r.at >= (seen[id]?.at ?? '')) seen[id] = r;
  const views = self
    ? selfViews(
        state,
        tenant,
        learner,
        sessions.map((s) => s.id),
      )
    : {};
  const skills = [...new Set([...aims, ...Object.keys(seen), ...Object.keys(views)])].map((id) => {
    const rating = seen[id]?.rating;
    const view = views[id];
    return {
      id,
      title: nameOf(id),
      ...(rating ? { rating } : {}),
      ...(view ? { self: view } : {}),
    };
  });

  const evaluated = sessions.flatMap((s) => {
    const e = latestEvaluation(room.evaluations, s.id, learner);
    const rubric = e && room.rubrics[e.rubric];
    return rubric ? [{ title: rubric.title, score: Math.round(e.score * 100) / 100 }] : [];
  });
  const catalog = catalogOf(state);
  const { exercises } = progressOf(state, tenant, learner);
  const practised = content.courses.flatMap((id) => {
    const course = catalog.courses[id];
    const all = course?.lessons.flatMap((l) => catalog.lessons[l]?.exercises ?? []) ?? [];
    if (!course || !all.length) return [];
    return [
      {
        title: course.title,
        passed: all.filter((x) => exercises[x]?.passed).length,
        of: all.length,
      },
    ];
  });
  return { skills, checks: [...evaluated, ...practised] };
}

/** Whether anything was assessed; if not, the attestation says so. */
export const isAssessed = (r: TrainingResults) =>
  r.checks.length > 0 || r.skills.some((s) => s.rating);
