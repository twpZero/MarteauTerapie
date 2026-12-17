import type {
  Flight,
  GradeRule,
  Measure,
  PlanTarget,
  Rank,
  Text,
  Trainer,
  TrainerFramework,
  TrainerGrade,
} from './types';
import { STARS } from './types';
import { flightsOf, loggedWeeks, shiftDay } from './weeks';

/** Text in `locale`, else in the other language. */
export const pick = (text: Text | undefined, locale: 'en' | 'fr'): string =>
  text?.[locale] ?? text?.en ?? text?.fr ?? '';

/** Sessions to observe before a star is validated. */
export const SESSIONS_PER_STAR = 3;
/** From this star on, the sessions must cover two different audiences. */
export const AUDIENCES_FROM = 3;

const day = (iso: string) => iso.slice(0, 10);

export interface SkillStars {
  skill: string;
  level: number;
  /** Day each star was reached, index 0 for one star; undefined while not reached. */
  reached: (string | undefined)[];
  /** True when the level comes from the starting assessment only. */
  assessed: boolean;
  /** Towards the next star: sessions seen at that level and audiences among them. */
  next?: { level: number; sessions: number; audiences: number; needAudiences: number };
}

/**
 * Stars per skill. A star counts once three observed sessions (by a coach or a manager,
 * never the trainer) reached it, with two audiences from three stars on; a star is only
 * held when every star below is. A starting assessment grants stars outright.
 */
export function starProfile(
  framework: TrainerFramework,
  trainer: Trainer,
): Record<string, SkillStars> {
  const out: Record<string, SkillStars> = {};
  const base = trainer.assessment?.stars ?? {};
  const assessedOn = trainer.assessment ? day(trainer.assessment.at) : undefined;
  for (const { id } of framework.skills) {
    const seen = trainer.observations
      .filter((o) => o.skill === id && o.by !== trainer.id)
      .sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at));
    const reached: (string | undefined)[] = [];
    for (let level = 1; level <= STARS; level++) {
      const qualifying = seen.filter((o) => o.level >= level);
      const needAudiences = level >= AUDIENCES_FROM ? 2 : 1;
      let met: string | undefined;
      const audiences = new Set<string>();
      qualifying.forEach((o, i) => {
        audiences.add(o.audience.trim().toLowerCase());
        if (!met && i + 1 >= SESSIONS_PER_STAR && audiences.size >= needAudiences) met = o.date;
      });
      const fromBase = (base[id] ?? 0) >= level ? assessedOn : undefined;
      reached.push(fromBase ?? met);
    }
    let level = 0;
    while (level < STARS && reached[level]) level++;
    // A star is held from the day the last star it depends on was reached.
    for (let i = 1; i < level; i++) {
      if (reached[i]! < reached[i - 1]!) reached[i] = reached[i - 1];
    }
    for (let i = level; i < STARS; i++) reached[i] = undefined;
    let next: SkillStars['next'];
    if (level < STARS) {
      const target = level + 1;
      const qualifying = seen.filter((o) => o.level >= target);
      next = {
        level: target,
        sessions: Math.min(qualifying.length, SESSIONS_PER_STAR),
        audiences: new Set(qualifying.map((o) => o.audience.trim().toLowerCase())).size,
        needAudiences: target >= AUDIENCES_FROM ? 2 : 1,
      };
    }
    out[id] = {
      skill: id,
      level,
      reached,
      assessed: level > 0 && (base[id] ?? 0) >= level,
      ...(next ? { next } : {}),
    };
  }
  return out;
}

export const levelsOf = (profile: Record<string, SkillStars>): Record<string, number> =>
  Object.fromEntries(Object.values(profile).map((s) => [s.skill, s.level]));

export type GradeCheck =
  | { kind: 'floor'; level: number; have: number; need: number; ok: boolean }
  | { kind: 'atLeast'; level: number; have: number; need: number; ok: boolean }
  | { kind: 'skills'; level: number; missing: string[]; ok: boolean };

/** Each condition of a grade against a star profile. */
export function gradeChecks(
  rule: GradeRule,
  levels: Record<string, number>,
  skills: string[],
): GradeCheck[] {
  const at = (l: number) => skills.filter((s) => (levels[s] ?? 0) >= l).length;
  const checks: GradeCheck[] = [];
  const floor = at(rule.floor);
  checks.push({
    kind: 'floor',
    level: rule.floor,
    have: floor,
    need: skills.length,
    ok: floor === skills.length,
  });
  for (const { level, count } of rule.atLeast ?? []) {
    const have = at(level);
    checks.push({ kind: 'atLeast', level, have, need: count, ok: have >= count });
  }
  if (rule.skills) {
    const { ids, level } = rule.skills;
    const missing = ids.filter((s) => (levels[s] ?? 0) < level);
    checks.push({ kind: 'skills', level, missing, ok: missing.length === 0 });
  }
  return checks;
}

/** The highest grade the star profile meets (0 for none). The exam still decides. */
export function eligibleGrade(framework: TrainerFramework, levels: Record<string, number>): number {
  const skills = framework.skills.map((s) => s.id);
  return framework.grades
    .filter((g) => gradeChecks(g.rule, levels, skills).every((c) => c.ok))
    .reduce((best, g) => Math.max(best, g.level), 0);
}

/** The grade last awarded (0 before the first). */
export const currentGrade = (trainer: Trainer): number => trainer.grades.at(-1)?.grade ?? 0;

export const gradeOf = (framework: TrainerFramework | undefined, level: number) =>
  framework?.grades.find((g) => g.level === level);

export function gradeTitle(
  grade: TrainerGrade | undefined,
  feminine: boolean,
  locale: 'en' | 'fr',
): string {
  if (!grade) return '';
  return pick(feminine && grade.titleF ? grade.titleF : grade.title, locale);
}

/** The rank for a grade in the organisation's theme. */
export function rankOf(
  framework: TrainerFramework | undefined,
  theme: string | undefined,
  grade: number,
): Rank | undefined {
  if (!framework || grade < 1) return undefined;
  const t = framework.themes.find((x) => x.id === theme) ?? framework.themes[0];
  return t?.ranks[grade - 1];
}

export interface Hours {
  /** Face to face in all: before the logbook, platform sessions and teaching elsewhere */
  teaching: number;
  /** Declared at the starting assessment */
  prior: number;
  /** Sessions run on the platform */
  sessions: number;
  /** Teaching logged outside platform sessions */
  elsewhere: number;
  deliberate: number;
  /** Weeks with a record in the logbook */
  weeks: number;
  /** Deliberate practice per week over the last 12 weeks logged. */
  recentDeliberate: number;
}

/**
 * Face-to-face and deliberate practice hours. `sessions` holds the hours of platform
 * sessions per week (its Monday) since the trainer joined: they count on their own, and
 * records add the teaching done elsewhere. A whole week kept before flight records could
 * already include that week's sessions, so it counts for the larger of the two.
 */
export function hoursOf(trainer: Trainer, sessions: Record<string, number> = {}): Hours {
  const flights = flightsOf(trainer);
  const byWeek = new Map<string, Flight[]>();
  for (const f of flights) byWeek.set(f.week, [...(byWeek.get(f.week) ?? []), f]);
  let elsewhere = 0;
  let deliberate = 0;
  for (const [week, records] of byWeek) {
    for (const f of records) {
      const done = f.legacy ? Math.max(0, f.teaching - (sessions[week] ?? 0)) : f.teaching;
      elsewhere += done;
      deliberate += f.deliberate;
    }
  }
  const onPlatform = Object.values(sessions).reduce((n, h) => n + h, 0);
  const prior = trainer.assessment?.priorTeaching ?? 0;
  const recent = [...byWeek.keys()].sort().slice(-12);
  const weekDeliberate = (w: string) => byWeek.get(w)!.reduce((n, f) => n + f.deliberate, 0);
  return {
    teaching: prior + onPlatform + elsewhere,
    prior,
    sessions: onPlatform,
    elsewhere,
    deliberate: (trainer.assessment?.priorDeliberate ?? 0) + deliberate,
    weeks: byWeek.size,
    recentDeliberate: recent.length
      ? recent.reduce((n, w) => n + weekDeliberate(w), 0) / recent.length
      : 0,
  };
}

/**
 * Weeks logged in a row, up to this week or the last one: a week still in progress
 * doesn't break the streak.
 */
export function streakOf(trainer: Trainer, thisWeek: string): number {
  const logged = loggedWeeks(trainer);
  let week = logged.has(thisWeek) ? thisWeek : shiftDay(thisWeek, -7);
  let streak = 0;
  while (logged.has(week)) {
    streak++;
    week = shiftDay(week, -7);
  }
  return streak;
}

/** Lower is better for talking time; higher for the others. */
export const LOWER_IS_BETTER: Record<Measure, boolean> = {
  talkShare: true,
  checks: false,
  retention: false,
};

export interface PersonalRecord {
  measure: Measure;
  best: number;
  /** Day of the record that set it */
  bestOn: string;
  latest: number;
  latestOn: string;
}

/** Personal records: races against oneself, never against each other. */
export function personalRecords(trainer: Trainer): PersonalRecord[] {
  const entries = flightsOf(trainer).reverse();
  const out: PersonalRecord[] = [];
  for (const measure of Object.keys(LOWER_IS_BETTER) as Measure[]) {
    const points = entries
      .filter((e) => typeof e.measures?.[measure] === 'number')
      .map((e) => ({ on: e.date, value: e.measures![measure]! }));
    if (!points.length) continue;
    const better = (a: number, b: number) => (LOWER_IS_BETTER[measure] ? a < b : a > b);
    const best = points.reduce((b, p) => (better(p.value, b.value) ? p : b));
    const latest = points.at(-1)!;
    out.push({
      measure,
      best: best.value,
      bestOn: best.on,
      latest: latest.value,
      latestOn: latest.on,
    });
  }
  return out;
}

export type GhostStatus =
  | {
      target: PlanTarget;
      state: 'done';
      on: string;
      /** Days ahead (negative: late). */ lead: number;
    }
  | { target: PlanTarget; state: 'late'; days: number }
  | { target: PlanTarget; state: 'open'; days: number };

const DAY = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(day(to)) - Date.parse(day(from))) / DAY);

/** Race against the plan's ghost: each target is ahead, behind, or still to come. */
export function ghost(
  trainer: Trainer,
  profile: Record<string, SkillStars>,
  now: Date,
): GhostStatus[] {
  const today = now.toISOString().slice(0, 10);
  return [...(trainer.plan?.targets ?? [])]
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((target): GhostStatus => {
      const on =
        target.kind === 'grade'
          ? trainer.grades.find((g) => g.grade >= target.grade)?.at
          : profile[target.skill]?.reached[target.level - 1];
      if (on) return { target, state: 'done', on: day(on), lead: daysBetween(on, target.due) };
      const left = daysBetween(today, target.due);
      return left < 0
        ? { target, state: 'late', days: -left }
        : { target, state: 'open', days: left };
    });
}

/** The plan's grade targets, one each December from `year`: the three-year plan. */
export function planTemplate(year: number, fromGrade: number): PlanTarget[] {
  const targets: PlanTarget[] = [];
  for (let i = 0, g = Math.max(fromGrade + 1, 2); i < 3 && g <= STARS; i++, g++) {
    targets.push({ id: `grade-${g}`, kind: 'grade', grade: g, due: `${year + i}-12-15` });
  }
  return targets;
}

export interface BadgeTally {
  earned: number;
  total: number;
  bySkill: Record<string, { earned: number; total: number }>;
}

export function badgeTally(framework: TrainerFramework, trainer: Trainer): BadgeTally {
  const bySkill: BadgeTally['bySkill'] = {};
  let earned = 0;
  for (const b of framework.badges) {
    const s = (bySkill[b.skill] ??= { earned: 0, total: 0 });
    s.total++;
    if (trainer.badges[b.id]) {
      s.earned++;
      earned++;
    }
  }
  return { earned, total: framework.badges.length, bySkill };
}

export type Win =
  | { kind: 'badge'; trainer: string; id: string; by: string; at: string }
  | { kind: 'achievement'; trainer: string; id: string; by: string; at: string }
  | { kind: 'grade'; trainer: string; grade: number; by: string; at: string };

/** Recent wins of the team, newest first: announced the day they happen. */
export function recentWins(trainers: Trainer[], since: string): Win[] {
  const wins: Win[] = [];
  for (const t of trainers) {
    if (t.withdrawn) continue;
    for (const [id, a] of Object.entries(t.badges)) {
      wins.push({ kind: 'badge', trainer: t.id, id, by: a.by, at: a.at });
    }
    for (const [id, a] of Object.entries(t.achievements)) {
      wins.push({ kind: 'achievement', trainer: t.id, id, by: a.by, at: a.at });
    }
    for (const g of t.grades) {
      wins.push({ kind: 'grade', trainer: t.id, grade: g.grade, by: g.by, at: g.at });
    }
  }
  return wins.filter((w) => w.at >= since).sort((a, b) => b.at.localeCompare(a.at));
}
