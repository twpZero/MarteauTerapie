import { useState, type FormEvent } from 'react';
import {
  AUDIENCES_FROM,
  SESSIONS_PER_STAR,
  STARS,
  trainersDrafts as d,
  type SkillStars,
  type Trainer,
  type TrainerFramework,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { starsText, today, useText } from './useTrainers';

/** The star profile on the sixteen skills, and the observed sessions behind it. */
export function StarsSection({
  framework,
  trainer,
  profile,
  evaluates,
  self,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  profile: Record<string, SkillStars>;
  evaluates: boolean;
  self: boolean;
}) {
  const { t } = useI18n();
  const text = useText();
  return (
    <>
      <h2>{t('trainers.stars')}</h2>
      <p className="muted">
        {t('trainers.starsHint', { sessions: SESSIONS_PER_STAR, from: starsText(AUDIENCES_FROM) })}
      </p>
      <table className="table">
        <caption className="visually-hidden">{t('trainers.stars')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('trainers.skill')}</th>
            <th scope="col">{t('trainers.level')}</th>
            <th scope="col">{t('trainers.nextStar')}</th>
          </tr>
        </thead>
        <tbody>
          {framework.skills.map((s) => {
            const p = profile[s.id]!;
            return (
              <tr key={s.id}>
                <th scope="row">
                  {s.id} · {text(s.title)}
                </th>
                <td>
                  <span aria-hidden="true" className="stars">
                    {starsText(p.level)}
                  </span>
                  <span className="visually-hidden">
                    {t('trainers.starsOf', { level: p.level, total: STARS })}
                  </span>
                  {p.assessed && <span className="hint"> · {t('trainers.assessed')}</span>}
                </td>
                <td>
                  {p.next ? (
                    <>
                      <span>
                        {t('trainers.nextProgress', {
                          stars: starsText(p.next.level),
                          sessions: p.next.sessions,
                          need: SESSIONS_PER_STAR,
                          audiences: p.next.audiences,
                          needAudiences: p.next.needAudiences,
                        })}
                      </span>
                      <br />
                      <span className="hint">{text(s.levels[p.next.level - 1])}</span>
                    </>
                  ) : (
                    t('trainers.allStars')
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {(evaluates || self) && (
        <ObservationForm framework={framework} trainer={trainer} self={self && !evaluates} />
      )}
      <Observations framework={framework} trainer={trainer} />
      {evaluates && <AssessmentForm framework={framework} trainer={trainer} profile={profile} />}
    </>
  );
}

function ObservationForm({
  framework,
  trainer,
  self,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  self: boolean;
}) {
  const { t } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const empty = {
    skill: framework.skills[0]?.id ?? '',
    level: '1',
    audience: '',
    date: today(),
    evidence: '',
    actionPoint: '',
    note: '',
  };
  const [form, setForm] = useState(empty);
  const skill = framework.skills.find((s) => s.id === form.skill);
  const level = Number(form.level);
  const save = useAction(() =>
    dispatch(
      d.observe(userId, tenantId, trainer.id, {
        skill: form.skill,
        level,
        audience: form.audience.trim(),
        date: form.date,
        ...(form.evidence.trim() ? { evidence: form.evidence.trim() } : {}),
        ...(form.actionPoint.trim() ? { actionPoint: form.actionPoint.trim() } : {}),
        ...(form.note.trim() ? { note: form.note.trim() } : {}),
      }),
    ),
  );
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await save.run()) setForm({ ...empty, skill: form.skill, audience: form.audience });
  };
  return (
    <details className="card">
      <summary>{self ? t('trainers.selfReview') : t('trainers.recordObservation')}</summary>
      <form
        className="stack"
        aria-label={self ? t('trainers.selfReview') : t('trainers.recordObservation')}
        onSubmit={(e) => void submit(e)}
      >
        {self && <p className="hint">{t('trainers.selfReviewHint')}</p>}
        <div className="inline">
          <label>
            {t('trainers.skill')}
            <select value={form.skill} onChange={set('skill')}>
              {framework.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {text(s.title)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('trainers.observedLevel')}
            <select value={form.level} onChange={set('level')}>
              {Array.from({ length: STARS + 1 }, (_, i) => (
                <option key={i} value={i}>
                  {i === 0 ? t('trainers.noStar') : starsText(i)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('trainers.audience')}
            <input
              required
              maxLength={60}
              value={form.audience}
              onChange={set('audience')}
              placeholder="dev, TAM, PO…"
            />
          </label>
          <label>
            {t('trainers.date')}
            <input type="date" required value={form.date} onChange={set('date')} />
          </label>
        </div>
        {skill && level > 0 && (
          <p className="hint" aria-live="polite">
            {t('trainers.sentenceFor', { stars: starsText(level) })} {text(skill.levels[level - 1])}
          </p>
        )}
        <label>
          {t('trainers.evidenceLink')}
          <input type="url" pattern="https://.*" value={form.evidence} onChange={set('evidence')} />
        </label>
        <label>
          {t('trainers.actionPoint')}
          <input maxLength={500} value={form.actionPoint} onChange={set('actionPoint')} />
        </label>
        <label>
          {t('trainers.note')}
          <textarea maxLength={2000} value={form.note} onChange={set('note')} />
        </label>
        <button type="submit" disabled={save.pending}>
          {t('trainers.saveObservation')}
        </button>
        <ErrorText error={save.error} />
      </form>
    </details>
  );
}

function Observations({ framework, trainer }: { framework: TrainerFramework; trainer: Trainer }) {
  const { t } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const list = [...trainer.observations].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  if (list.length === 0) return <p className="muted">{t('trainers.noObservations')}</p>;
  return (
    <table className="table">
      <caption>{t('trainers.observations')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('trainers.date')}</th>
          <th scope="col">{t('trainers.skill')}</th>
          <th scope="col">{t('trainers.level')}</th>
          <th scope="col">{t('trainers.audience')}</th>
          <th scope="col">{t('trainers.by')}</th>
          <th scope="col">{t('trainers.actionPoint')}</th>
        </tr>
      </thead>
      <tbody>
        {list.map((o) => (
          <tr key={o.id}>
            <td>{o.date}</td>
            <td>
              {o.skill} · {text(framework.skills.find((s) => s.id === o.skill)?.title)}
            </td>
            <td>
              <span aria-hidden="true">{starsText(o.level)}</span>
              <span className="visually-hidden">
                {t('trainers.starsOf', { level: o.level, total: STARS })}
              </span>
            </td>
            <td>{o.audience}</td>
            <td>{o.by === trainer.id ? t('trainers.selfReviewShort') : name(o.by)}</td>
            <td>
              {o.actionPoint}
              {o.evidence && (
                <>
                  {' '}
                  <a href={o.evidence} target="_blank" rel="noreferrer noopener">
                    {t('trainers.evidence')}
                  </a>
                </>
              )}
              {o.note && <span className="hint"> · {o.note}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A starting profile, e.g. the first assessment: stars granted outright, hours before the logbook. */
function AssessmentForm({
  framework,
  trainer,
  profile,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  profile: Record<string, SkillStars>;
}) {
  const { t } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const [stars, setStars] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      framework.skills.map((s) => [
        s.id,
        trainer.assessment?.stars[s.id] ?? profile[s.id]?.level ?? 0,
      ]),
    ),
  );
  const [prior, setPrior] = useState({
    teaching: String(trainer.assessment?.priorTeaching ?? 0),
    deliberate: String(trainer.assessment?.priorDeliberate ?? 0),
  });
  const save = useAction(() =>
    dispatch(
      d.assess(userId, tenantId, trainer.id, {
        stars,
        priorTeaching: Number(prior.teaching),
        priorDeliberate: Number(prior.deliberate),
      }),
    ),
  );
  return (
    <details className="card">
      <summary>{t('trainers.assessment')}</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void save.run();
        }}
      >
        <p className="hint">{t('trainers.assessmentHint')}</p>
        <div className="assessment-grid">
          {framework.skills.map((s) => (
            <label key={s.id}>
              {s.id} · {text(s.title)}
              <select
                value={stars[s.id] ?? 0}
                onChange={(e) => setStars({ ...stars, [s.id]: Number(e.target.value) })}
              >
                {Array.from({ length: STARS + 1 }, (_, i) => (
                  <option key={i} value={i}>
                    {i === 0 ? t('trainers.noStar') : starsText(i)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="inline">
          <label>
            {t('trainers.priorTeaching')}
            <input
              type="number"
              min={0}
              step="any"
              value={prior.teaching}
              onChange={(e) => setPrior({ ...prior, teaching: e.target.value })}
            />
          </label>
          <label>
            {t('trainers.priorDeliberate')}
            <input
              type="number"
              min={0}
              step="any"
              value={prior.deliberate}
              onChange={(e) => setPrior({ ...prior, deliberate: e.target.value })}
            />
          </label>
        </div>
        <button type="submit" disabled={save.pending}>
          {t('trainers.saveAssessment')}
        </button>
        <ErrorText error={save.error} />
      </form>
    </details>
  );
}
