import type { StateView } from '@/core';
import { classroomOf, departureOf, trainingOf, type LiveSession } from '../classroom';
import { attendedMinutes, dayIn, type Period } from './queries';
import { certificateTitle, inForce } from './registry';
import { timekeepingOf } from './state';
import { certificateContent, trainingName, trainingTime } from './trainings';
import {
  OBJECTIVES,
  RNCP_LEVELS,
  TRAINEE_STATUSES,
  TRAINER_KINDS,
  type Certificate,
  type Objective,
  type RncpLevel,
  type TraineeStatus,
  type TrainerKind,
  type TrainingAnswers,
} from './types';

/**
 * The French yearly report of training providers (bilan pédagogique et financier, Cerfa
 * 10443*17): its frames E, F and G, which are about people and hours. Amounts (C and D)
 * are the accountants'. Rules are those of notice 50199#17.
 */

/** The accounting year that ends in `year`, when it starts on the first of `month`. */
export function fiscalYear(year: number, month = 1): Required<Period> {
  const pad = (n: number) => String(n).padStart(2, '0');
  const from = `${month === 1 ? year : year - 1}-${pad(month)}-01`;
  const last = month === 1 ? 12 : month - 1;
  const days = new Date(Date.UTC(year, last, 0)).getUTCDate();
  return { from, to: `${year}-${pad(last)}-${pad(days)}` };
}

/** The last accounting year already over. */
export function lastFiscalYear(today: string, month = 1): number {
  const year = Number(today.slice(0, 4));
  return fiscalYear(year, month).to < today ? year : year - 1;
}

/** Someone in one training over the year: one trainee of the report. */
export interface Trainee {
  learner: string;
  training: string;
  minutes: number;
  from: string;
  to: string;
  employer?: string;
  /** Signed for it. Without one, hours come from the register. */
  certificate?: Certificate;
  /** The day they left before the end */
  left?: string;
  status?: TraineeStatus;
}

export interface ReportedTraining extends TrainingAnswers {
  key: string;
  title: string;
  trainees: number;
  minutes: number;
}

export interface Line<K extends string> {
  id: K;
  people: number;
  hours: number;
}

export interface YearlyReport {
  period: Required<Period>;
  trainers: { id: string; minutes: number; kind?: TrainerKind }[];
  trainings: ReportedTraining[];
  /** Everyone, trainings done for another provider included */
  trainees: Trainee[];
  /** Frame E */
  e: Line<TrainerKind>[];
  /** Frames F-1, F-3 and F-4 each add up to this */
  total: Omit<Line<never>, 'id'>;
  f1: Line<TraineeStatus>[];
  f2: Omit<Line<never>, 'id'>;
  f3: Line<Objective>[];
  levels: Line<RncpLevel>[];
  /** The five main specialities, then the others together */
  f4: Line<string>[];
  g: Omit<Line<never>, 'id'>;
  /** What is still to say before the frames add up */
  missing: { trainers: number; trainees: number; trainings: number };
}

export const trainingKey = (title: string) => title.trim().toLocaleLowerCase();

/** Rounds hours so that the lines still add up to the rounded total. */
export function roundTogether(minutes: number[], total?: number): number[] {
  const hours = minutes.map((m) => m / 60);
  const rounded = hours.map(Math.floor);
  const target = total ?? Math.round(hours.reduce((n, h) => n + h, 0));
  const left = target - rounded.reduce((n, h) => n + h, 0);
  const order = hours
    .map((h, i) => ({ i, rest: h - Math.floor(h) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order.slice(0, Math.max(0, left))) rounded[i]! += 1;
  return rounded;
}

/** An answer given for that year, else the nearest one before, else the first one after. */
function answerFor<T>(
  years: Record<string, T>,
  year: number,
  has: (t: T) => boolean,
): T | undefined {
  const known = Object.keys(years)
    .map(Number)
    .filter((y) => has(years[y]!))
    .sort((a, b) => a - b);
  const best = known.filter((y) => y <= year).at(-1) ?? known[0];
  return best === undefined ? undefined : years[best];
}

/** Trainees of the year: signed certificates first, then what registers say beyond them. */
function traineesOf(state: StateView, tenant: string, period: Required<Period>, now: number) {
  const { sessions, attendance } = classroomOf(state, tenant);
  const all = Object.values(sessions).filter((s) => !s.cancelled);
  const inYear = (s: LiveSession) => {
    const day = dayIn(state, tenant, s.start);
    return day >= period.from && day <= period.to && Date.parse(s.end) <= now;
  };
  const lines = new Map<string, Trainee & { sessions: Set<string> }>();
  const add = (key: string, t: Trainee, ids: string[]) => {
    const line = lines.get(key);
    if (!line) {
      lines.set(key, { ...t, sessions: new Set(ids) });
      return;
    }
    line.minutes += t.minutes;
    if (t.from < line.from) line.from = t.from;
    if (t.to > line.to) line.to = t.to;
    if (t.left && !line.left) line.left = t.left;
    ids.forEach((id) => line.sessions.add(id));
  };
  // Sessions someone's certificate counts, whichever year it reports them in
  const certified = new Map<string, string>();
  for (const c of Object.values(timekeepingOf(state, tenant).certificates)) {
    if (!inForce(c)) continue;
    const content = certificateContent(state, tenant, c);
    // Certificates of one training signed month by month are one trainee
    const key = `${c.learner}|${c.batch ?? c.id}`;
    content.sessions.forEach((id) => certified.set(`${c.learner}|${id}`, key));
    if (c.to < period.from || c.from > period.to) continue;
    const whole = c.from >= period.from && c.to <= period.to;
    const from = c.from > period.from ? c.from : period.from;
    const to = c.to < period.to ? c.to : period.to;
    const minutes = whole
      ? c.minutes
      : trainingTime(state, tenant, c.learner, content, { from, to }).realised;
    if (minutes === 0) continue;
    add(
      key,
      {
        learner: c.learner,
        training: certificateTitle(state, c),
        minutes,
        from,
        to,
        certificate: c,
        ...(c.employer ? { employer: c.employer } : {}),
        ...(c.left ? { left: c.left } : {}),
      },
      content.sessions,
    );
  }
  // What nobody certified: those who left, and trainings still to sign
  const seen = new Set<string>();
  for (const start of all.filter(inYear)) {
    if (seen.has(start.id)) continue;
    const training = trainingOf(all, start);
    training.forEach((s) => seen.add(s.id));
    const named = [...lines.values()].find((l) => training.some((s) => l.sessions.has(s.id)));
    const title = named?.training ?? trainingName(state, tenant, training);
    for (const s of training.filter(inYear)) {
      for (const [learner, record] of Object.entries(attendance[s.id] ?? {})) {
        const minutes = attendedMinutes(s, record);
        if (minutes === 0 || certified.has(`${learner}|${s.id}`)) continue;
        // A catch-up held after the certificate belongs with it
        const signed = training
          .map((x) => certified.get(`${learner}|${x.id}`))
          .find((key) => key && lines.has(key));
        const day = dayIn(state, tenant, s.start);
        const left = departureOf(state, s, learner)?.on;
        add(
          signed ?? `${learner}|${training[0]!.id}`,
          { learner, training: title, minutes, from: day, to: day, ...(left ? { left } : {}) },
          [s.id],
        );
      }
    }
  }
  return [...lines.values()].map(({ sessions: _, ...t }): Trainee => t);
}

const NONE = { people: 0, hours: 0 };

export function yearlyReport(
  state: StateView,
  tenant: string,
  year: number,
  now: number,
): YearlyReport {
  const { report } = timekeepingOf(state, tenant);
  const period = fiscalYear(year, report.startMonth);
  const { years } = report;
  const personal = (id: string) => answerFor(years, year, (y) => !!y.people[id])?.people[id];

  const trainees = traineesOf(state, tenant, period, now).map((t): Trainee => {
    const status = t.certificate?.nature === 'apprenticeship' ? 'apprentice' : personal(t.learner);
    return { ...t, ...(status ? { status } : {}) };
  });

  const trainings = new Map<string, ReportedTraining>();
  for (const t of trainees) {
    const key = trainingKey(t.training);
    let training = trainings.get(key);
    if (!training) {
      const code = t.certificate?.certification;
      const nature = t.certificate?.nature;
      // What certificates already say, until someone says otherwise
      const known: TrainingAnswers = {
        objective:
          nature === 'assessment' || nature === 'validation'
            ? nature
            : code?.startsWith('RNCP')
              ? 'rncp'
              : code
                ? 'rs'
                : 'other',
        partner: 'none',
      };
      const said = Object.assign(
        {},
        ...(['objective', 'level', 'speciality', 'partner'] as const).map((k) => {
          const answer = answerFor(years, year, (y) => !!y.trainings[key]?.[k])?.trainings[key]![k];
          return answer ? { [k]: answer } : {};
        }),
      ) as TrainingAnswers;
      training = { key, title: t.training, trainees: 0, minutes: 0, ...known, ...said };
      trainings.set(key, training);
    }
    training.trainees += 1;
    training.minutes += t.minutes;
  }
  const answers = (t: Trainee) => trainings.get(trainingKey(t.training))!;

  // Trainers: the length of the sessions they ran, whoever came
  const taught = new Map<string, number>();
  const { sessions } = classroomOf(state, tenant);
  for (const s of Object.values(sessions)) {
    const day = dayIn(state, tenant, s.start);
    if (s.cancelled || day < period.from || day > period.to || Date.parse(s.end) > now) continue;
    const length = (Date.parse(s.end) - Date.parse(s.start)) / 60_000;
    for (const id of s.teachers.length ? s.teachers : [s.createdBy])
      taught.set(id, (taught.get(id) ?? 0) + length);
  }
  const trainers = [...taught].map(([id, minutes]) => {
    const kind = answerFor(years, year, (y) => !!y.trainers[id])?.trainers[id];
    return { id, minutes, ...(kind ? { kind } : {}) };
  });

  // Work done for another provider goes to frame G alone
  const own = trainees.filter((t) => answers(t).partner !== 'from');
  const sum = (list: Trainee[]) => list.reduce((n, t) => n + t.minutes, 0);
  const count = (list: Trainee[]) => ({
    people: list.length,
    hours: Math.round(sum(list) / 60),
  });
  const total = count(own);
  const table = <K extends string>(
    ids: readonly K[],
    list: Trainee[],
    of: (t: Trainee) => K | undefined,
    hours?: number,
  ): Line<K>[] => {
    // Those left to say are rounded along, so that what is shown never passes the total
    const rows = [...ids.map((id) => list.filter((t) => of(t) === id)), list.filter((t) => !of(t))];
    const rounded = roundTogether(rows.map(sum), hours);
    return ids.map((id, i) => ({ id, people: rows[i]!.length, hours: rounded[i]! }));
  };
  const speciality = (t: Trainee) => answers(t).speciality;
  const codes = [...new Set(own.flatMap((t) => speciality(t) ?? []))].sort(
    (a, b) =>
      sum(own.filter((t) => speciality(t) === b)) - sum(own.filter((t) => speciality(t) === a)) ||
      a.localeCompare(b),
  );
  const main = codes.length > 5 ? [...codes.slice(0, 5), 'others'] : codes;
  const f3 = table(OBJECTIVES, own, (t) => answers(t).objective);
  const rncp = own.filter((t) => answers(t).objective === 'rncp');
  const e = roundTogether(
    TRAINER_KINDS.map((k) =>
      trainers.filter((x) => x.kind === k).reduce((n, x) => n + x.minutes, 0),
    ),
  );
  return {
    period,
    trainers,
    trainings: [...trainings.values()].sort((a, b) => b.minutes - a.minutes),
    trainees,
    e: TRAINER_KINDS.map((id, i) => ({
      id,
      people: trainers.filter((x) => x.kind === id).length,
      hours: e[i]!,
    })),
    total,
    f1: table(TRAINEE_STATUSES, own, (t) => t.status),
    f2: count(own.filter((t) => answers(t).partner === 'to')),
    f3,
    levels: table(
      RNCP_LEVELS,
      rncp,
      (t) => answers(t).level,
      (f3.find((l) => l.id === 'rncp') ?? NONE).hours,
    ),
    f4: table(main, own, (t) => {
      const code = speciality(t);
      return !code || main.includes(code) ? code : 'others';
    }),
    g: count(trainees.filter((t) => answers(t).partner === 'from')),
    missing: {
      trainers: trainers.filter((x) => !x.kind).length,
      trainees: new Set(own.filter((t) => !t.status).map((t) => t.learner)).size,
      trainings: [...trainings.values()].filter(
        (x) => x.partner !== 'from' && (!x.speciality || (x.objective === 'rncp' && !x.level)),
      ).length,
    },
  };
}
