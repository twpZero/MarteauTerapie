import {
  FAMILIES,
  MEASURES,
  STARS,
  VALIDATION,
  WHERE,
  type AssessmentPayload,
  type FlightPayload,
  type LogEntryPayload,
  type ObservationPayload,
  type PlanPayload,
  type SeasonInput,
  type TrainerFramework,
} from './types';

type Loose<T> = Partial<Record<keyof T, unknown>>;

export const isId = (v: unknown) => typeof v === 'string' && /^[\w.-]{1,64}$/.test(v);
export const isText = (v: unknown, max: number, required = false) =>
  v === undefined
    ? !required
    : typeof v === 'string' && v.length <= max && (!required || !!v.trim());
const isDay = (v: unknown) =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isNumber = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isInt = (v: unknown, min: number, max: number) =>
  isNumber(v, min, max) && Number.isInteger(v);
export const isHttps = (v: unknown) => {
  if (typeof v !== 'string' || v.length > 500) return false;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
};

/** A framework's text: an object with an English or a French string. */
function textOk(v: unknown, max: number): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const t = v as Record<string, unknown>;
  const keys = Object.keys(t);
  return (
    keys.length > 0 && keys.every((k) => (k === 'en' || k === 'fr') && isText(t[k], max, true))
  );
}

/** Largest framework accepted, so sync can still carry it. */
export const MAX_FRAMEWORK_BYTES = 200_000;

export function frameworkErrors(p: unknown): string[] {
  const f = (p as { framework?: unknown })?.framework as Loose<TrainerFramework> | undefined;
  if (!f || typeof f !== 'object') return ['framework'];
  if (JSON.stringify(f).length > MAX_FRAMEWORK_BYTES) return ['framework is too large'];
  const errors: string[] = [];
  if (!isId(f.id)) errors.push('id');
  if (!isText(f.version, 40, true)) errors.push('version');
  if (!textOk(f.title, 200)) errors.push('title');
  if (f.description !== undefined && !textOk(f.description, 2000)) errors.push('description');

  const stars = f.stars as TrainerFramework['stars'] | undefined;
  if (!Array.isArray(stars) || stars.length !== STARS) errors.push(`${STARS} star levels`);
  else
    stars.forEach((s, i) => {
      if (!textOk(s?.name, 80) || !textOk(s?.motto, 120) || !textOk(s?.observe, 500)) {
        errors.push(`star ${i + 1}`);
      }
      if (!textOk(s?.stage, 80)) errors.push(`star ${i + 1}: stage`);
    });

  const skills = f.skills as TrainerFramework['skills'] | undefined;
  const skillIds = new Set<string>();
  if (!Array.isArray(skills) || skills.length === 0 || skills.length > 40) {
    errors.push('1 to 40 skills');
  } else
    skills.forEach((s, i) => {
      const at = `skill ${i + 1}`;
      if (!isId(s?.id) || skillIds.has(s.id)) errors.push(`${at}: id`);
      skillIds.add(s?.id);
      if (!FAMILIES.includes(s?.family)) errors.push(`${at}: family`);
      if (!textOk(s?.title, 200)) errors.push(`${at}: title`);
      if (s?.anchor !== undefined && !textOk(s.anchor, 500)) errors.push(`${at}: anchor`);
      if (
        !Array.isArray(s?.levels) ||
        s.levels.length !== STARS ||
        !s.levels.every((l) => textOk(l, 1000))
      ) {
        errors.push(`${at}: ${STARS} level sentences`);
      }
    });

  const badges = f.badges as TrainerFramework['badges'] | undefined;
  const badgeIds = new Set<string>();
  if (!Array.isArray(badges) || badges.length > 200) errors.push('at most 200 badges');
  else
    badges.forEach((b, i) => {
      const at = `badge ${i + 1}`;
      if (!isId(b?.id) || badgeIds.has(b.id)) errors.push(`${at}: id`);
      badgeIds.add(b?.id);
      if (!skillIds.has(b?.skill)) errors.push(`${at}: skill`);
      if (!WHERE.includes(b?.where)) errors.push(`${at}: where`);
      if (!VALIDATION.includes(b?.validation)) errors.push(`${at}: validation`);
      if (!isInt(b?.target, 1, STARS)) errors.push(`${at}: target`);
      for (const k of ['title', 'step', 'keyPoints', 'why', 'evidence'] as const) {
        if (!textOk(b?.[k], 500)) errors.push(`${at}: ${k}`);
      }
    });

  const grades = f.grades as TrainerFramework['grades'] | undefined;
  if (!Array.isArray(grades) || grades.length !== STARS) errors.push(`${STARS} grades`);
  else
    grades.forEach((g, i) => {
      const at = `grade ${i + 1}`;
      if (g?.level !== i + 1) errors.push(`${at}: level`);
      if (!textOk(g?.title, 120)) errors.push(`${at}: title`);
      if (g?.titleF !== undefined && !textOk(g.titleF, 120)) errors.push(`${at}: titleF`);
      if (!isNumber(g?.hours, 0, 100_000) || !isNumber(g?.deliberate, 0, 100_000)) {
        errors.push(`${at}: hours`);
      }
      if (!textOk(g?.exam, 500) || !textOk(g?.opens, 500)) errors.push(`${at}: exam`);
      const r = g?.rule;
      if (!r || !isInt(r.floor, 0, STARS)) errors.push(`${at}: rule`);
      else {
        const counts = r.atLeast ?? [];
        if (
          !Array.isArray(counts) ||
          !counts.every((c) => isInt(c?.level, 1, STARS) && isInt(c?.count, 1, 40))
        ) {
          errors.push(`${at}: rule counts`);
        }
        if (
          r.skills !== undefined &&
          (!isInt(r.skills.level, 1, STARS) ||
            !Array.isArray(r.skills.ids) ||
            !r.skills.ids.every((s) => skillIds.has(s)))
        ) {
          errors.push(`${at}: rule skills`);
        }
      }
    });

  const themes = f.themes as TrainerFramework['themes'] | undefined;
  const themeIds = new Set<string>();
  if (!Array.isArray(themes) || themes.length === 0 || themes.length > 10) {
    errors.push('1 to 10 rank themes');
  } else
    themes.forEach((t, i) => {
      const at = `theme ${i + 1}`;
      if (!isId(t?.id) || themeIds.has(t.id)) errors.push(`${at}: id`);
      themeIds.add(t?.id);
      if (!textOk(t?.title, 80)) errors.push(`${at}: title`);
      const color = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
      if (
        !Array.isArray(t?.ranks) ||
        t.ranks.length !== STARS ||
        !t.ranks.every(
          (r) =>
            textOk(r?.name, 60) &&
            color(r?.color) &&
            (r.accent === undefined || color(r.accent)) &&
            (r.motto === undefined || textOk(r.motto, 120)),
        )
      ) {
        errors.push(`${at}: ${STARS} ranks with a name and a colour`);
      }
    });

  const achievements = f.achievements as TrainerFramework['achievements'] | undefined;
  const achievementIds = new Set<string>();
  if (!Array.isArray(achievements) || achievements.length > 100) {
    errors.push('at most 100 achievements');
  } else
    achievements.forEach((a, i) => {
      const at = `achievement ${i + 1}`;
      if (!isId(a?.id) || achievementIds.has(a.id)) errors.push(`${at}: id`);
      achievementIds.add(a?.id);
      if (!textOk(a?.title, 80) || !textOk(a?.how, 500)) errors.push(`${at}: text`);
      if (!Array.isArray(a?.skills) || !a.skills.every((s) => skillIds.has(s))) {
        errors.push(`${at}: skills`);
      }
    });
  return errors;
}

export const coachesErrors = (p: unknown): string[] => {
  const coaches = (p as { coaches?: unknown })?.coaches;
  return Array.isArray(coaches) && coaches.length <= 10 && coaches.every(isId)
    ? new Set(coaches).size === coaches.length
      ? []
      : ['coaches are listed once']
    : ['coaches: at most 10 member ids'];
};

export const noteErrors = (v: unknown) =>
  isText(v, 1000) ? [] : ['note is at most 1000 characters'];

const extrasErrors = (l: Loose<LogEntryPayload>): string[] => {
  const errors: string[] = [];
  if (l.skill !== undefined && !isId(l.skill)) errors.push('skill');
  if (!isText(l.actionPoint, 500)) errors.push('action point is at most 500 characters');
  if (
    l.evidence !== undefined &&
    (!Array.isArray(l.evidence) || l.evidence.length > 10 || !l.evidence.every(isHttps))
  ) {
    errors.push('evidence: at most 10 https links');
  }
  if (l.measures !== undefined) {
    const m = l.measures as Record<string, unknown>;
    if (
      !m ||
      typeof m !== 'object' ||
      !Object.keys(m).every((k) => MEASURES.includes(k as never))
    ) {
      errors.push('measures');
    } else {
      if (m.talkShare !== undefined && !isNumber(m.talkShare, 0, 100)) errors.push('talkShare');
      if (m.retention !== undefined && !isNumber(m.retention, 0, 100)) errors.push('retention');
      if (m.checks !== undefined && !isInt(m.checks, 0, 100)) errors.push('checks');
    }
  }
  return [...errors, ...(isText(l.note, 2000) ? [] : ['note is at most 2000 characters'])];
};

export function logErrors(p: unknown): string[] {
  const l = (p ?? {}) as Loose<LogEntryPayload>;
  const errors: string[] = [];
  if (!isDay(l.week) || new Date(`${l.week as string}T00:00:00Z`).getUTCDay() !== 1) {
    errors.push('week is the Monday of the week (YYYY-MM-DD)');
  }
  if (!isNumber(l.teaching, 0, 80)) errors.push('teaching hours: 0 to 80');
  if (!isNumber(l.deliberate, 0, 80)) errors.push('deliberate practice hours: 0 to 80');
  return [...errors, ...extrasErrors(l)];
}

export function flightErrors(p: unknown): string[] {
  const f = (p ?? {}) as Loose<FlightPayload>;
  const errors: string[] = [];
  if (!isDay(f.date)) errors.push('date (YYYY-MM-DD)');
  if (!isNumber(f.teaching, 0, 24)) errors.push('teaching hours: 0 to 24');
  if (!isNumber(f.deliberate, 0, 24)) errors.push('deliberate practice hours: 0 to 24');
  if (f.session !== undefined && !isId(f.session)) errors.push('session');
  return [...errors, ...extrasErrors(f)];
}

export function observationErrors(p: unknown): string[] {
  const o = (p ?? {}) as Loose<ObservationPayload>;
  const errors: string[] = [];
  if (!isId(o.skill)) errors.push('skill');
  if (!isInt(o.level, 0, STARS)) errors.push(`level: 0 to ${STARS}`);
  if (!isText(o.audience, 60, true)) errors.push('audience is required (at most 60 characters)');
  if (!isDay(o.date)) errors.push('date (YYYY-MM-DD)');
  if (o.evidence !== undefined && !isHttps(o.evidence))
    errors.push('evidence must be an https link');
  if (!isText(o.actionPoint, 500)) errors.push('action point is at most 500 characters');
  return [...errors, ...(isText(o.note, 2000) ? [] : ['note is at most 2000 characters'])];
}

export function assessmentErrors(p: unknown): string[] {
  const a = (p ?? {}) as Loose<AssessmentPayload>;
  const errors: string[] = [];
  const stars = a.stars as Record<string, unknown> | undefined;
  if (
    !stars ||
    typeof stars !== 'object' ||
    Object.keys(stars).length > 64 ||
    !Object.entries(stars).every(([k, v]) => isId(k) && isInt(v, 0, STARS))
  ) {
    errors.push(`stars: 0 to ${STARS} per skill`);
  }
  if (a.priorTeaching !== undefined && !isNumber(a.priorTeaching, 0, 100_000)) {
    errors.push('priorTeaching');
  }
  if (a.priorDeliberate !== undefined && !isNumber(a.priorDeliberate, 0, 100_000)) {
    errors.push('priorDeliberate');
  }
  return [...errors, ...noteErrors(a.note)];
}

export function planErrors(p: unknown): string[] {
  const targets = (p as Loose<PlanPayload>)?.targets;
  if (!Array.isArray(targets) || targets.length > 60) return ['targets: at most 60'];
  const ids = new Set<string>();
  const errors: string[] = [];
  targets.forEach((t, i) => {
    const at = `target ${i + 1}`;
    if (!isId(t?.id) || ids.has(t.id)) errors.push(`${at}: id`);
    ids.add(t?.id);
    if (!isDay(t?.due)) errors.push(`${at}: due date`);
    if (t?.kind === 'grade') {
      if (!isInt(t.grade, 1, STARS)) errors.push(`${at}: grade`);
    } else if (t?.kind === 'star') {
      if (!isId(t.skill) || !isInt(t.level, 1, STARS)) errors.push(`${at}: skill and level`);
    } else errors.push(`${at}: kind`);
  });
  return errors;
}

export function seasonErrors(p: unknown): string[] {
  const s = (p ?? {}) as Loose<SeasonInput>;
  const errors: string[] = [];
  if (!isText(s.title, 120, true)) errors.push('title is required (at most 120 characters)');
  if (!isText(s.goal, 500, true)) errors.push('goal is required (at most 500 characters)');
  if (!isText(s.unit, 30)) errors.push('unit is at most 30 characters');
  if (!isDay(s.start) || !isDay(s.end)) errors.push('start and end dates');
  else if ((s.end as string) < (s.start as string)) errors.push('a season ends after it starts');
  if (!isNumber(s.target, 0.01, 1_000_000)) errors.push('target must be above 0');
  return errors;
}
