import { useState, type FormEvent } from 'react';
import { taughtBetween } from '@/modules/stats';
import {
  hoursOf,
  LOWER_IS_BETTER,
  personalRecords,
  trainersDrafts as d,
  type Measures,
  type Trainer,
  type TrainerFramework,
  carriedOver,
  weekSpan,
  weekToLog,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { mondayOf, today, useText } from './useTrainers';

/** The flight log: hours each week, the skill worked on, the action point, the evidence. */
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
  const hours = hoursOf(trainer);
  const records = personalRecords(trainer);
  const weeks = Object.values(trainer.log).sort((a, b) => b.week.localeCompare(a.week));
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const [now] = useState(() => Date.now());
  const due = weekToLog(trainer, now);
  return (
    <>
      <h2>{t('trainers.logbook')}</h2>
      <p className="muted">
        {tn('trainers.logbookSummary', hours.weeks, { recent: fmt(hours.recentDeliberate) })}
      </p>
      {records.length > 0 && (
        <>
          <h3>{t('trainers.records')}</h3>
          <p className="hint">{t('trainers.recordsHint')}</p>
          <dl className="stat-row" aria-label={t('trainers.records')}>
            {records.map((r) => (
              <div className="stat" key={r.measure}>
                <dt>{t(`trainers.measure.${r.measure}`)}</dt>
                <dd className="stat__value">{fmt(r.best)}</dd>
                <dd className="stat__detail">
                  {t('trainers.recordDetail', { week: r.bestWeek, latest: fmt(r.latest) })}
                  {LOWER_IS_BETTER[r.measure] && ` · ${t('trainers.lowerIsBetter')}`}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {self && !trainer.log[due] && (
        <p role="status" className="callout">
          {t('trainers.weekMissing', { week: due })}
        </p>
      )}
      {self && (
        // A fresh form once the week due is logged, or a new week becomes due
        <LogForm
          key={`${due}|${!!trainer.log[due]}`}
          framework={framework}
          trainer={trainer}
          due={due}
        />
      )}
      {weeks.length === 0 ? (
        <p className="muted">{t('trainers.noLog')}</p>
      ) : (
        <table className="table">
          <caption className="visually-hidden">{t('trainers.logbook')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('trainers.week')}</th>
              <th scope="col" className="num">
                {t('trainers.teachingHours')}
              </th>
              <th scope="col" className="num">
                {t('trainers.deliberateHours')}
              </th>
              <th scope="col">{t('trainers.skill')}</th>
              <th scope="col">{t('trainers.actionPoint')}</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week}>
                <td>{w.week}</td>
                <td className="num">{fmt(w.teaching)}</td>
                <td className="num">{fmt(w.deliberate)}</td>
                <td>
                  {w.skill
                    ? `${w.skill} · ${text(framework.skills.find((s) => s.id === w.skill)?.title)}`
                    : ''}
                </td>
                <td>
                  {w.actionPoint}
                  {(w.evidence ?? []).map((link, i) => (
                    <span key={link}>
                      {' '}
                      <a href={link} target="_blank" rel="noreferrer noopener">
                        {t('trainers.evidenceN', { n: i + 1 })}
                      </a>
                    </span>
                  ))}
                  {w.note && <span className="hint"> · {w.note}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function LogForm({
  framework,
  trainer,
  due,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  due: string;
}) {
  const { t, tn, locale } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  // Last week's action point and skill carry over to a week not logged yet.
  const carry = trainer.log[due] ? undefined : carriedOver(trainer, due);
  const empty = {
    week: due,
    teaching: '',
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
  // Teaching hours follow the sessions taught that week until typed in.
  const [typed, setTyped] = useState(false);
  const week = mondayOf(form.week || today());
  const taught = useRuntimeState((r) => {
    const [from, to] = weekSpan(week);
    return taughtBetween(r.state, tenantId, userId, from, to, Date.now());
  });
  const teaching = typed
    ? form.teaching
    : taught.sessions
      ? String(Math.round(taught.hours * 100) / 100)
      : '';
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
      d.log(userId, tenantId, {
        week,
        teaching: Number(teaching || 0),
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
    if (await save.run()) {
      setForm(empty);
      setTyped(false);
    }
  };
  const existing = trainer.log[week];
  return (
    // Open while this week is still to log, closed once it's done.
    <details className="card" open={!trainer.log[due]}>
      <summary>{t('trainers.logWeek')}</summary>
      <form className="stack" aria-label={t('trainers.logWeek')} onSubmit={(e) => void submit(e)}>
        <p className="hint">{t('trainers.logHint')}</p>
        <div className="inline">
          <label>
            {t('trainers.weekOf')}
            <input type="date" required value={form.week} onChange={set('week')} />
          </label>
          <label>
            {t('trainers.teachingHours')}
            <input
              type="number"
              min={0}
              max={80}
              step="0.25"
              required
              value={teaching}
              onChange={(e) => {
                setTyped(true);
                set('teaching')(e);
              }}
            />
          </label>
          <label>
            {t('trainers.deliberateHours')}
            <input
              type="number"
              min={0}
              max={80}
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
          {t('trainers.weekStarts', { week })}
          {existing && ` · ${t('trainers.replacesWeek')}`}
          {taught.sessions > 0 &&
            ` · ${tn('trainers.fromSessions', taught.sessions, {
              hours: taught.hours.toLocaleString(locale, { maximumFractionDigits: 2 }),
            })}`}
        </p>
        <label>
          {t('trainers.actionPoint')}
          <input maxLength={500} value={form.actionPoint} onChange={set('actionPoint')} />
        </label>
        {carry &&
          form.actionPoint === (carry.actionPoint ?? '') &&
          form.skill === (carry.skill ?? '') && (
            <p className="hint">{t('trainers.carriedOver', { week: carry.week })}</p>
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
          {t('trainers.saveWeek')}
        </button>
        <ErrorText error={save.error} />
      </form>
    </details>
  );
}
