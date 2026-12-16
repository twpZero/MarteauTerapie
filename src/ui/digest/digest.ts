import type { StateView } from '@/core';
import { assessmentOf } from '@/modules/assessment';
import { classroomOf } from '@/modules/classroom';
import { levelInfo, tenantOf, type Competency } from '@/modules/competency';
import { received, type Received } from '@/modules/feedback';
import { tenantRecognition, type Award } from '@/modules/recognition';

export interface Digest {
  /** Skills that gained points, most first */
  skills: { competency: Competency; points: number; level: number }[];
  /** Ratings received in live sessions */
  ratings: number;
  badges: Award[];
  /** Levels reached on tracks: track id and step */
  levels: { track: string; step: number }[];
  reviews: Received[];
  /** Private records about the learner (attendance, evaluations) that reached this device */
  records: number;
}

export const isEmpty = (d: Digest) =>
  d.skills.length + d.ratings + d.badges.length + d.levels.length + d.reviews.length + d.records ===
  0;

/** What happened to `user` after `since`, from the projections only. */
export function digestOf(state: StateView, tenant: string, user: string, since: string): Digest {
  const t = tenantOf(state, tenant);
  const skills = Object.entries(t.learners[user] ?? {})
    .map(([id, standing]) => ({
      competency: t.competencies[id],
      points: standing.evidence
        .filter((e) => e.time > since)
        .reduce((sum, e) => sum + (e.points ?? 0), 0),
      level: levelInfo(state, tenant, user, id).level,
    }))
    .filter((s): s is Digest['skills'][number] => !!s.competency && s.points > 0)
    .sort((a, b) => b.points - a.points);

  const ratings = Object.values(assessmentOf(state, tenant).ratings)
    .flatMap((byLearner) => Object.values(byLearner[user] ?? {}))
    .filter((r) => r.at > since && r.rating > 0).length;

  const rec = tenantRecognition(state, tenant);
  const badges = Object.values(rec.awards[user] ?? {})
    .filter((a) => a.at > since && !a.revoked)
    .sort((a, b) => a.at.localeCompare(b.at));
  const levels = Object.entries(rec.levels[user] ?? {})
    .filter(([, l]) => l.at > since && l.step > 0)
    .map(([track, l]) => ({ track, step: l.step }));

  const reviews = received(state, tenant, user).filter((r) => r.at > since);

  const room = classroomOf(state, tenant);
  const records =
    Object.values(room.attendance).filter((bySession) => (bySession[user]?.at ?? '') > since)
      .length +
    Object.values(room.evaluations).filter((e) => e.learner === user && e.at > since).length;

  return { skills, ratings, badges, levels, reviews, records };
}

/** A new visit starts after this long away. */
export const VISIT_GAP = 30 * 60_000;

/**
 * The start of what's new, kept on the device: the end of the previous visit. Within a
 * visit it stays put, so the digest doesn't empty itself on every return to the home page.
 */
export function visitSince(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key: string,
  now: number,
): string | undefined {
  const last = Number(storage.getItem(`${key}.last`) ?? NaN);
  let since = storage.getItem(`${key}.since`) ?? undefined;
  if (Number.isNaN(last)) since = undefined;
  else if (now - last > VISIT_GAP) since = new Date(last).toISOString();
  if (since) storage.setItem(`${key}.since`, since);
  storage.setItem(`${key}.last`, String(now));
  return since;
}
