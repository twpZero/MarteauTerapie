import { useState } from 'react';
import { hoursByWeek } from '@/modules/stats';
import {
  currentGrade,
  eligibleGrade,
  gradeChecks,
  gradeOf,
  gradeTitle,
  hoursOf,
  levelsOf,
  trainersDrafts as d,
  type GradeCheck,
  type SkillStars,
  type Trainer,
  type TrainerFramework,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { starsText, useSessionWeeks, useText } from './useTrainers';

/** Where the trainer stands: grade, what the next one asks, hours as a guide only. */
export function GradeSection({
  framework,
  trainer,
  profile,
  evaluates,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  profile: Record<string, SkillStars>;
  evaluates: boolean;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const grade = currentGrade(trainer);
  const levels = levelsOf(profile);
  const eligible = eligibleGrade(framework, levels);
  const next = gradeOf(framework, grade + 1);
  const hours = hoursOf(trainer, hoursByWeek(useSessionWeeks(trainer)));
  const skills = framework.skills.map((s) => s.id);
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });

  return (
    <>
      <h2>{t('trainers.grade')}</h2>
      <dl className="stat-row" aria-label={t('trainers.grade')}>
        <div className="stat">
          <dt>{t('trainers.currentGrade')}</dt>
          <dd className="stat__value">{grade || '–'}</dd>
          <dd className="stat__detail">
            {grade
              ? gradeTitle(gradeOf(framework, grade), trainer.feminine, locale)
              : t('trainers.noGradeYet')}
          </dd>
        </div>
        <div className="stat">
          <dt>{t('trainers.starsReach')}</dt>
          <dd className="stat__value">{eligible || '–'}</dd>
          <dd className="stat__detail">{t('trainers.examDecides')}</dd>
        </div>
        <div className="stat">
          <dt>{t('trainers.teachingHours')}</dt>
          <dd className="stat__value">{fmt(hours.teaching)}</dd>
          <dd className="stat__detail">
            {next ? t('trainers.hoursGuide', { hours: fmt(next.hours) }) : ''}
          </dd>
        </div>
        <div className="stat">
          <dt>{t('trainers.deliberateHours')}</dt>
          <dd className="stat__value">{fmt(hours.deliberate)}</dd>
          <dd className="stat__detail">
            {next ? t('trainers.hoursGuide', { hours: fmt(next.deliberate) }) : ''}
          </dd>
        </div>
      </dl>
      {next && (
        <div className="card stack">
          <h3>
            {t('trainers.nextGrade', {
              grade: next.level,
              title: gradeTitle(next, trainer.feminine, locale),
            })}
          </h3>
          <ul className="plain">
            {gradeChecks(next.rule, levels, skills).map((c, i) => (
              <li key={i}>
                <span aria-hidden="true">{c.ok ? '✔ ' : '○ '}</span>
                <CheckText check={c} />
                <span className="visually-hidden">
                  {c.ok ? t('trainers.met') : t('trainers.notMet')}
                </span>
              </li>
            ))}
          </ul>
          <p>
            <strong>{t('trainers.exam')}</strong> {text(next.exam)}
          </p>
          <p>
            <strong>{t('trainers.opens')}</strong> {text(next.opens)}
          </p>
          <p className="hint">{t('trainers.hoursNote')}</p>
        </div>
      )}
      {trainer.grades.length > 0 && (
        <ul className="plain">
          {trainer.grades.map((g) => (
            <li key={g.at}>
              <time className="muted" dateTime={g.at}>
                {new Date(g.at).toLocaleDateString(locale)}
              </time>{' '}
              {t('trainers.gradeAwarded', { grade: g.grade, name: name(g.by) })}
              {g.note && <span className="muted"> · {g.note}</span>}
            </li>
          ))}
        </ul>
      )}
      {evaluates && (
        <AwardGrade
          framework={framework}
          trainer={trainer}
          suggested={Math.max(eligible, grade + 1)}
        />
      )}
    </>
  );
}

function CheckText({ check }: { check: GradeCheck }) {
  const { t } = useI18n();
  const stars = starsText(check.level);
  if (check.kind === 'floor') {
    return <>{t('trainers.checkFloor', { stars, have: check.have, need: check.need })}</>;
  }
  if (check.kind === 'atLeast') {
    return <>{t('trainers.checkAtLeast', { stars, have: check.have, need: check.need })}</>;
  }
  return (
    <>
      {t('trainers.checkSkills', { stars })}
      {check.missing.length > 0 &&
        ` (${t('trainers.missing', { skills: check.missing.join(', ') })})`}
    </>
  );
}

function AwardGrade({
  framework,
  trainer,
  suggested,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  suggested: number;
}) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [grade, setGrade] = useState(String(Math.min(5, Math.max(1, suggested))));
  const [note, setNote] = useState('');
  const award = useAction(() =>
    dispatch(d.awardGrade(userId, tenantId, trainer.id, Number(grade), note)),
  );
  return (
    <details className="card">
      <summary>{t('trainers.awardGrade')}</summary>
      <form
        className="stack"
        aria-label={t('trainers.awardGrade')}
        onSubmit={(e) => {
          e.preventDefault();
          void award.run().then((ok) => ok && setNote(''));
        }}
      >
        <p className="hint">{t('trainers.awardGradeHint')}</p>
        <label>
          {t('trainers.grade')}
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            {framework.grades.map((g) => (
              <option key={g.level} value={g.level}>
                {g.level} · {gradeTitle(g, trainer.feminine, locale)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('trainers.examNote')}
          <input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" disabled={award.pending}>
          {t('trainers.awardGradeButton')}
        </button>
        <ErrorText error={award.error} />
      </form>
    </details>
  );
}
