import { useState } from 'react';
import {
  currentGrade,
  ghost,
  gradeOf,
  gradeTitle,
  planTemplate,
  STARS,
  trainersDrafts as d,
  type PlanTarget,
  type SkillStars,
  type Trainer,
  type TrainerFramework,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { starsText, today, useText } from './useTrainers';

/** The race against the plan's ghost: each date ahead, behind, or still to come. */
export function PlanSection({
  framework,
  trainer,
  profile,
  edits,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  profile: Record<string, SkillStars>;
  edits: boolean;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const [now] = useState(() => new Date());
  const targets = trainer.plan?.targets ?? [];
  const status = ghost(trainer, profile, now);
  const save = useAction((next: PlanTarget[]) =>
    dispatch(d.plan(userId, tenantId, trainer.id, { targets: next })),
  );
  const ahead = status.filter((s) => s.state === 'done' && s.lead >= 0).length;
  const behind = status.filter(
    (s) => s.state === 'late' || (s.state === 'done' && s.lead < 0),
  ).length;

  const label = (target: PlanTarget) =>
    target.kind === 'grade'
      ? t('trainers.targetGrade', {
          grade: target.grade,
          title: gradeTitle(gradeOf(framework, target.grade), trainer.feminine, locale),
        })
      : t('trainers.targetStar', {
          skill: `${target.skill} · ${text(framework.skills.find((s) => s.id === target.skill)?.title)}`,
          stars: starsText(target.level),
        });

  return (
    <>
      <h2>{t('trainers.plan')}</h2>
      <p className="muted">{t('trainers.planHint')}</p>
      {status.length === 0 ? (
        <p className="muted">{t('trainers.noPlan')}</p>
      ) : (
        <>
          <p role="status">{t('trainers.ghostSummary', { ahead, behind, total: status.length })}</p>
          <ul className="plain ghost">
            {status.map((s) => (
              <li
                key={s.target.id}
                className={`ghost__item is-${s.state === 'done' ? (s.lead >= 0 ? 'ahead' : 'behind') : s.state}`}
              >
                <span>
                  <strong>{label(s.target)}</strong> <span className="muted">· {s.target.due}</span>
                </span>
                <span>
                  {s.state === 'done'
                    ? s.lead >= 0
                      ? t('trainers.doneAhead', { on: s.on, days: s.lead })
                      : t('trainers.doneLate', { on: s.on, days: -s.lead })
                    : s.state === 'late'
                      ? t('trainers.late', { days: s.days })
                      : t('trainers.daysLeft', { days: s.days })}
                </span>
                {edits && (
                  <button
                    type="button"
                    className="secondary"
                    disabled={save.pending}
                    onClick={() => void save.run(targets.filter((x) => x.id !== s.target.id))}
                  >
                    {t('trainers.removeTarget', { target: label(s.target) })}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {edits && (
        <TargetForm
          framework={framework}
          onAdd={(target) => save.run([...targets, target])}
          onTemplate={() =>
            save.run([
              ...targets,
              ...planTemplate(now.getFullYear(), currentGrade(trainer)).filter(
                (x) => !targets.some((y) => y.id === x.id),
              ),
            ])
          }
          pending={save.pending}
        />
      )}
      <ErrorText error={save.error} />
    </>
  );
}

function TargetForm({
  framework,
  onAdd,
  onTemplate,
  pending,
}: {
  framework: TrainerFramework;
  onAdd: (target: PlanTarget) => Promise<boolean>;
  onTemplate: () => Promise<boolean>;
  pending: boolean;
}) {
  const { t } = useI18n();
  const text = useText();
  const [kind, setKind] = useState<'grade' | 'star'>('star');
  const [skill, setSkill] = useState(framework.skills[0]?.id ?? '');
  const [level, setLevel] = useState('2');
  const [due, setDue] = useState(today());
  const add = () =>
    onAdd(
      kind === 'grade'
        ? { id: newId('target'), kind, grade: Number(level), due }
        : { id: newId('target'), kind, skill, level: Number(level), due },
    );
  return (
    <details className="card">
      <summary>{t('trainers.addTarget')}</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <div className="inline">
          <label>
            {t('trainers.targetKind')}
            <select value={kind} onChange={(e) => setKind(e.target.value as 'grade' | 'star')}>
              <option value="star">{t('trainers.kindStar')}</option>
              <option value="grade">{t('trainers.kindGrade')}</option>
            </select>
          </label>
          {kind === 'star' && (
            <label>
              {t('trainers.skill')}
              <select value={skill} onChange={(e) => setSkill(e.target.value)}>
                {framework.skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {text(s.title)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {kind === 'grade' ? t('trainers.grade') : t('trainers.level')}
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {Array.from({ length: STARS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {kind === 'grade' ? i + 1 : starsText(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('trainers.due')}
            <input type="date" required value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
        </div>
        <div className="inline">
          <button type="submit" disabled={pending}>
            {t('trainers.addTargetButton')}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={pending}
            onClick={() => void onTemplate()}
          >
            {t('trainers.useTemplate')}
          </button>
        </div>
      </form>
    </details>
  );
}
