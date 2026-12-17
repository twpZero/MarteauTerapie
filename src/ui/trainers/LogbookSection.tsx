import { useState, type FormEvent } from 'react';
import { hoursByWeek } from '@/modules/stats';
import {
  carriedOver,
  flightsOf,
  hoursOf,
  localDay,
  loggedWeeks,
  LOWER_IS_BETTER,
  personalRecords,
  shiftDay,
  streakOf,
  trainersDrafts as d,
  weekToLog,
  type Flight,
  type Measures,
  type Trainer,
  type TrainerFramework,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile, TableView } from '../stats/charts';
import { mondayOf, today, useSessionWeeks, useText } from './useTrainers';

/** Weeks shown open; earlier ones fold away. */
const RECENT_WEEKS = 4;
/** Weeks in the chart */
const CHART_WEEKS = 12;

/**
 * The flight log: where the trainer stands (hours, deliberate practice, streak), what
 * they're working on, the last weeks at a glance, then the records week by week. Sessions
 * run on the platform count on their own; records add what happened elsewhere.
 */
export function LogbookSection({
  framework,
  trainer,
  self,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  self: boolean;
}) {
  const { t, tn, locale } = useI18n();
  const text = useText();
  const sessionWeeks = useSessionWeeks(trainer);
  const hours = hoursOf(trainer, hoursByWeek(sessionWeeks));
  const records = personalRecords(trainer);
  const flights = flightsOf(trainer);
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const [now] = useState(() => Date.now());
  const thisWeek = mondayOf(localDay(now));
  const due = weekToLog(trainer, now);
  const logged = loggedWeeks(trainer);
  const current = carriedOver(trainer);
  const skillName = (id: string) =>
    `${id} · ${text(framework.skills.find((s) => s.id === id)?.title)}`;

  const weeks = [...new Set(flights.map((f) => f.week))];
  const recent = weeks.slice(0, RECENT_WEEKS);
  const older = weeks.slice(RECENT_WEEKS);
  const weekCard = (week: string) => (
    <WeekCard
      key={week}
      week={week}
      records={flights.filter((f) => f.week === week)}
      sessions={sessionWeeks[week]}
      self={self}
      skillName={skillName}
    />
  );

  return (
    <>
      <h2>{t('trainers.logbook')}</h2>
      <StatRow label={t('trainers.logbook')}>
        <StatTile
          label={t('trainers.teachingHours')}
          value={fmt(hours.teaching)}
          detail={t('trainers.hoursSplit', {
            sessions: fmt(hours.sessions),
            elsewhere: fmt(hours.elsewhere),
            prior: fmt(hours.prior),
          })}
        />
        <StatTile
          label={t('trainers.deliberateHours')}
          value={fmt(hours.deliberate)}
          detail={t('trainers.recentDeliberate', { recent: fmt(hours.recentDeliberate) })}
        />
        <StatTile
          label={t('trainers.weeksLogged')}
          value={fmt(hours.weeks)}
          detail={tn('trainers.streak', streakOf(trainer, thisWeek))}
        />
      </StatRow>
      {current && (
        <p className="callout">
          <strong>{t('trainers.workingOn')}</strong> {current.actionPoint}
          {current.actionPoint && current.skill && ' · '}
          {current.skill && skillName(current.skill)}{' '}
          <span className="hint">{t('trainers.since', { date: current.date })}</span>
        </p>
      )}
      {self && !logged.has(due) && (
        <p role="status" className="callout">
          {t('trainers.weekMissing', { week: due })}
        </p>
      )}
      {self && (
        // A fresh form once the week due is logged, or a new week becomes due
        <FlightForm
          key={`${due}|${logged.has(due)}`}
          framework={framework}
          trainer={trainer}
          due={due}
          open={!logged.has(due)}
          sessionWeeks={sessionWeeks}
        />
      )}
      <WeeksChart trainer={trainer} thisWeek={thisWeek} sessionWeeks={sessionWeeks} />
      {records.length > 0 && (
        <>
          <h3>{t('trainers.records')}</h3>
          <p className="hint">{t('trainers.recordsHint')}</p>
          <StatRow label={t('trainers.records')}>
            {records.map((r) => (
              <StatTile
                key={r.measure}
                label={t(`trainers.measure.${r.measure}`)}
                value={fmt(r.best)}
                detail={`${t('trainers.recordDetail', { on: r.bestOn, latest: fmt(r.latest) })}${
                  LOWER_IS_BETTER[r.measure] ? ` · ${t('trainers.lowerIsBetter')}` : ''
                }`}
              />
            ))}
          </StatRow>
        </>
      )}
      <h3>{t('trainers.flightRecords')}</h3>
      {weeks.length === 0 ? (
        <p className="muted">{t('trainers.noLog')}</p>
      ) : (
        <div className="stack">
          {recent.map(weekCard)}
          {older.length > 0 && (
            <details>
              <summary>{tn('trainers.olderWeeks', older.length)}</summary>
              <div className="stack">{older.map(weekCard)}</div>
            </details>
          )}
        </div>
      )}
    </>
  );
}

/** Face-to-face hours over the last weeks: platform sessions, then teaching elsewhere. */
function WeeksChart({
  trainer,
  thisWeek,
  sessionWeeks,
}: {
  trainer: Trainer;
  thisWeek: string;
  sessionWeeks: Record<string, { sessions: number; hours: number }>;
}) {
  const { t, locale } = useI18n();
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const flights = flightsOf(trainer);
  const weeks = Array.from({ length: CHART_WEEKS }, (_, i) => {
    const week = shiftDay(thisWeek, -7 * (CHART_WEEKS - 1 - i));
    const records = flights.filter((f) => f.week === week);
    const sessions = sessionWeeks[week]?.hours ?? 0;
    const sum = (k: 'teaching' | 'deliberate') =>
      records.reduce(
        (n, f) => n + (k === 'teaching' && f.legacy ? Math.max(0, f[k] - sessions) : f[k]),
        0,
      );
    return { week, sessions, elsewhere: sum('teaching'), deliberate: sum('deliberate') };
  });
  const max = Math.max(1, ...weeks.map((w) => w.sessions + w.elsewhere));
  const total = weeks.reduce((n, w) => n + w.sessions + w.elsewhere, 0);
  const height = (h: number) => `${(h / max) * 100}%`;
  return (
    <figure className="chart">
      <figcaption>{t('trainers.chart', { weeks: CHART_WEEKS, hours: fmt(total) })}</figcaption>
      <ul className="chart-key plain" aria-hidden="true">
        <li>
          <span className="chart-key__swatch" /> {t('trainers.chartSessions')}
        </li>
        <li>
          <span className="chart-key__swatch chart-key__swatch--second" />{' '}
          {t('trainers.chartElsewhere')}
        </li>
      </ul>
      <div className="columns" aria-hidden="true">
        <span className="columns__max">{fmt(max)}</span>
        {weeks.map((w) => (
          <span
            key={w.week}
            className="columns__slot"
            title={`${w.week}: ${fmt(w.sessions)} + ${fmt(w.elsewhere)} h`}
          >
            {w.sessions + w.elsewhere > 0 && (
              <span className="columns__stack">
                {w.elsewhere > 0 && (
                  <span
                    className="columns__bar columns__bar--second"
                    style={{ height: height(w.elsewhere) }}
                  />
                )}
                {w.sessions > 0 && (
                  <span className="columns__bar" style={{ height: height(w.sessions) }} />
                )}
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="columns__axis" aria-hidden="true">
        <span>{weeks[0]!.week}</span>
        <span>{weeks.at(-1)!.week}</span>
      </div>
      <TableView>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('trainers.week')}</th>
              <th scope="col" className="num">
                {t('trainers.chartSessions')}
              </th>
              <th scope="col" className="num">
                {t('trainers.chartElsewhere')}
              </th>
              <th scope="col" className="num">
                {t('trainers.deliberateHours')}
              </th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week}>
                <td>{w.week}</td>
                <td className="num">{fmt(w.sessions)}</td>
                <td className="num">{fmt(w.elsewhere)}</td>
                <td className="num">{fmt(w.deliberate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableView>
    </figure>
  );
}

/** One week of the logbook: its totals, then each record. */
function WeekCard({
  week,
  records,
  sessions,
  self,
  skillName,
}: {
  week: string;
  records: Flight[];
  sessions?: { sessions: number; hours: number };
  self: boolean;
  skillName: (id: string) => string;
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const remove = useAction((id: string) => dispatch(d.removeFlight(userId, tenantId, id)));
  const onPlatform = sessions?.hours ?? 0;
  const elsewhere = records.reduce(
    (n, f) => n + (f.legacy ? Math.max(0, f.teaching - onPlatform) : f.teaching),
    0,
  );
  const deliberate = records.reduce((n, f) => n + f.deliberate, 0);
  const id = `week-${week}`;
  return (
    <article className="card stack flight-week" aria-labelledby={id}>
      <h4 id={id}>{t('trainers.weekOfDate', { week })}</h4>
      <p className="hint">
        {sessions
          ? tn('trainers.weekSessions', sessions.sessions, { hours: fmt(onPlatform) })
          : t('trainers.noSessions')}
        {' · '}
        {t('trainers.weekTotals', { elsewhere: fmt(elsewhere), deliberate: fmt(deliberate) })}
      </p>
      <ul className="plain flight-records">
        {records.map((f) => (
          <li key={f.id}>
            <p>
              <strong>{f.legacy ? t('trainers.wholeWeek') : f.date}</strong>{' '}
              <span className="hint">
                {t('trainers.recordHours', {
                  teaching: fmt(f.teaching),
                  deliberate: fmt(f.deliberate),
                })}
              </span>
            </p>
            {(f.skill || f.actionPoint) && (
              <p>
                {f.skill && <span className="tag">{skillName(f.skill)}</span>} {f.actionPoint}
              </p>
            )}
            {(f.evidence?.length || f.note) && (
              <p className="hint">
                {(f.evidence ?? []).map((link, i) => (
                  <span key={link}>
                    <a href={link} target="_blank" rel="noreferrer noopener">
                      {t('trainers.evidenceN', { n: i + 1 })}
                    </a>{' '}
                  </span>
                ))}
                {f.note}
              </p>
            )}
            {self && !f.legacy && (
              <button
                type="button"
                className="link"
                disabled={remove.pending}
                aria-label={t('trainers.removeRecordOf', { date: f.date })}
                onClick={() => void remove.run(f.id)}
              >
                {t('trainers.removeRecord')}
              </button>
            )}
          </li>
        ))}
      </ul>
      <ErrorText error={remove.error} />
    </article>
  );
}

function FlightForm({
  framework,
  trainer,
  due,
  open,
  sessionWeeks,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  due: string;
  open: boolean;
  sessionWeeks: Record<string, { sessions: number; hours: number }>;
}) {
  const { t, tn, locale } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  // The action point and skill being worked on carry over to the next record.
  const carry = carriedOver(trainer);
  // A week still to log is dated on its last day; else today.
  const day = today();
  const empty = {
    date: mondayOf(day) === due ? day : shiftDay(due, 6),
    teaching: '0',
    deliberate: '',
    skill: carry?.skill ?? '',
    actionPoint: carry?.actionPoint ?? '',
    evidence: '',
    talkShare: '',
    checks: '',
    retention: '',
    note: '',
  };
  const [form, setForm] = useState(empty);
  const taught = sessionWeeks[mondayOf(form.date || day)];
  const save = useAction(() => {
    const measures: Measures = {};
    if (form.talkShare) measures.talkShare = Number(form.talkShare);
    if (form.checks) measures.checks = Number(form.checks);
    if (form.retention) measures.retention = Number(form.retention);
    const evidence = form.evidence
      .split(/\s+/)
      .map((l) => l.trim())
      .filter(Boolean);
    return dispatch(
      d.flight(userId, tenantId, {
        date: form.date || day,
        teaching: Number(form.teaching || 0),
        deliberate: Number(form.deliberate || 0),
        ...(form.skill ? { skill: form.skill } : {}),
        ...(form.actionPoint.trim() ? { actionPoint: form.actionPoint.trim() } : {}),
        ...(evidence.length ? { evidence } : {}),
        ...(Object.keys(measures).length ? { measures } : {}),
        ...(form.note.trim() ? { note: form.note.trim() } : {}),
      }),
    );
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await save.run()) setForm(empty);
  };
  return (
    // Open while a week is still to log, closed once it's done.
    <details className="card" open={open}>
      <summary>{t('trainers.addRecord')}</summary>
      <form className="stack" aria-label={t('trainers.addRecord')} onSubmit={(e) => void submit(e)}>
        <p className="hint">{t('trainers.logHint')}</p>
        <div className="inline">
          <label>
            {t('trainers.recordDate')}
            <input type="date" required value={form.date} onChange={set('date')} />
          </label>
          <label>
            {t('trainers.elsewhereHours')}
            <input
              type="number"
              min={0}
              max={24}
              step="0.25"
              required
              value={form.teaching}
              onChange={set('teaching')}
            />
          </label>
          <label>
            {t('trainers.deliberateHours')}
            <input
              type="number"
              min={0}
              max={24}
              step="0.25"
              required
              value={form.deliberate}
              onChange={set('deliberate')}
            />
          </label>
          <label>
            {t('trainers.skillWorked')}
            <select value={form.skill} onChange={set('skill')}>
              <option value="">{t('trainers.noSkill')}</option>
              {framework.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {text(s.title)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="hint" aria-live="polite">
          {taught
            ? tn('trainers.sessionsCounted', taught.sessions, {
                hours: taught.hours.toLocaleString(locale, { maximumFractionDigits: 2 }),
              })
            : t('trainers.sessionsCount')}
        </p>
        <label>
          {t('trainers.actionPoint')}
          <input maxLength={500} value={form.actionPoint} onChange={set('actionPoint')} />
        </label>
        {carry &&
          form.actionPoint === (carry.actionPoint ?? '') &&
          form.skill === (carry.skill ?? '') && (
            <p className="hint">{t('trainers.carriedOver', { date: carry.date })}</p>
          )}
        <label>
          {t('trainers.evidenceLinks')}
          <textarea value={form.evidence} onChange={set('evidence')} placeholder="https://…" />
        </label>
        <fieldset className="inline">
          <legend>{t('trainers.measures')}</legend>
          <label>
            {t('trainers.measure.talkShare')}
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={form.talkShare}
              onChange={set('talkShare')}
            />
          </label>
          <label>
            {t('trainers.measure.checks')}
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={form.checks}
              onChange={set('checks')}
            />
          </label>
          <label>
            {t('trainers.measure.retention')}
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={form.retention}
              onChange={set('retention')}
            />
          </label>
        </fieldset>
        <label>
          {t('trainers.note')}
          <textarea maxLength={2000} value={form.note} onChange={set('note')} />
        </label>
        <button type="submit" disabled={save.pending}>
          {t('trainers.saveRecord')}
        </button>
        <ErrorText error={save.error} />
      </form>
    </details>
  );
}
