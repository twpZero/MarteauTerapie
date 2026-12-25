import { useState } from 'react';
import {
  AUDIENCES_FROM,
  evaluates,
  mayValidate,
  SESSIONS_PER_STAR,
  STARS,
  trainersDrafts as d,
  type MicroBadge,
  type SkillStars,
  type Trainer,
  type TrainerSkill,
  type TrainersTenant,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { starsText, useText } from './useTrainers';

/**
 * The skills, one card each: the five stars with their sentence, and under each star the
 * micro-badges that prepare it. Stars and their progress show only to those who read the
 * trainer's file; the badges are public.
 */
export function SkillsSection({
  programme,
  trainer,
  profile,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
  profile?: Record<string, SkillStars>;
}) {
  const { t } = useI18n();
  const framework = programme.framework!;
  const earned = framework.badges.filter((b) => trainer.badges[b.id]).length;
  return (
    <>
      <h2>{t('trainers.trainerSkills')}</h2>
      <p className="muted">
        {t('trainers.badgesOf', { earned, total: framework.badges.length })} ·{' '}
        {t('trainers.skillsHint')}
        {profile &&
          ` ${t('trainers.starsHint', { sessions: SESSIONS_PER_STAR, from: starsText(AUDIENCES_FROM) })}`}
      </p>
      <div className="skill-badges">
        {framework.skills.map((s) => (
          <SkillCard
            key={s.id}
            skill={s}
            badges={framework.badges.filter((b) => b.skill === s.id)}
            trainer={trainer}
            {...(profile?.[s.id] ? { stars: profile[s.id] } : {})}
          />
        ))}
      </div>
    </>
  );
}

function SkillCard({
  skill,
  badges,
  trainer,
  stars,
}: {
  skill: TrainerSkill;
  badges: MicroBadge[];
  trainer: Trainer;
  stars?: SkillStars;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const got = badges.filter((b) => trainer.badges[b.id]).length;
  const level = stars?.level ?? 0;
  return (
    <details className="card skill-card">
      <summary>
        <h3>
          {skill.id} · {text(skill.title)}
        </h3>
        <span className="skill-card__tally">
          {stars && (
            <>
              <span aria-hidden="true" className="stars">
                {starsText(level)}
              </span>
              <span className="visually-hidden">
                {t('trainers.starsOf', { level, total: STARS })}
              </span>
              {stars.assessed && <span className="hint"> {t('trainers.assessed')}</span>}{' '}
            </>
          )}
          <span aria-hidden="true" className="muted">
            {'■'.repeat(got)}
            {'□'.repeat(badges.length - got)}
          </span>
          <span className="visually-hidden">
            {t('trainers.badgesOf', { earned: got, total: badges.length })}
          </span>
        </span>
      </summary>
      <ol className="scale star-ladder" aria-label={t('trainers.starsFor', { skill: skill.id })}>
        {Array.from({ length: STARS }, (_, i) => {
          const star = i + 1;
          const reached = stars?.reached[i];
          const next = stars?.next?.level === star ? stars.next : undefined;
          return (
            <li
              key={star}
              className={reached ? 'reached' : undefined}
              {...(next ? { 'aria-current': 'step' as const } : {})}
            >
              <p>
                <span aria-hidden="true" className="stars">
                  {starsText(star)}
                </span>
                <span className="visually-hidden">
                  {t('trainers.starsOf', { level: star, total: STARS })}
                </span>{' '}
                {text(skill.levels[i])}
              </p>
              {reached && (
                <p className="hint">
                  {t('trainers.reachedOn', {
                    date: new Date(reached).toLocaleDateString(locale, { timeZone: 'UTC' }),
                  })}
                </p>
              )}
              {next && (
                <p className="hint">
                  {t('trainers.nextProgress', {
                    stars: starsText(next.level),
                    sessions: next.sessions,
                    need: SESSIONS_PER_STAR,
                    audiences: next.audiences,
                    needAudiences: next.needAudiences,
                  })}
                </p>
              )}
              <ul className="plain">
                {badges
                  .filter((b) => b.target === star)
                  .map((b) => (
                    <BadgeItem key={b.id} badge={b} trainer={trainer} />
                  ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function BadgeItem({ badge, trainer }: { badge: MicroBadge; trainer: Trainer }) {
  const { t, locale } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const { tenantId, userId, dispatch } = useOrg();
  const award = trainer.badges[badge.id];
  const can = useRuntimeState(
    (r) => !award && mayValidate(r.state, tenantId, userId, trainer.id, badge.validation),
  );
  const revokes = useRuntimeState(
    (r) => !!award && evaluates(r.state, tenantId, userId, trainer.id),
  );
  const [note, setNote] = useState('');
  const confirm = useAction(() =>
    dispatch(d.awardBadge(userId, tenantId, trainer.id, badge.id, note)),
  );
  const revoke = useAction(() =>
    dispatch(d.revoke(userId, tenantId, trainer.id, 'badge', badge.id)),
  );
  return (
    <li className={award ? 'micro-badge is-earned' : 'micro-badge'}>
      <details>
        <summary>
          <span aria-hidden="true">{award ? '✔ ' : '○ '}</span>
          {badge.id} · {text(badge.title)}
          <span className="visually-hidden">
            {award ? t('trainers.earned') : t('trainers.notEarned')}
          </span>
        </summary>
        <dl className="twi">
          <dt>{t('trainers.step')}</dt>
          <dd>{text(badge.step)}</dd>
          <dt>{t('trainers.keyPoints')}</dt>
          <dd>{text(badge.keyPoints)}</dd>
          <dt>{t('trainers.why')}</dt>
          <dd>{text(badge.why)}</dd>
          <dt>{t('trainers.evidence')}</dt>
          <dd>
            {text(badge.evidence)} · {t(`trainers.where.${badge.where}`)} ·{' '}
            {t(`trainers.validation.${badge.validation}`)}
          </dd>
        </dl>
        {award ? (
          <p className="muted">
            {t('trainers.confirmedBy', {
              name: name(award.by),
              date: new Date(award.at).toLocaleDateString(locale),
            })}
            {award.note && ` · ${award.note}`}
            {revokes && (
              <>
                {' '}
                <button
                  type="button"
                  className="secondary"
                  disabled={revoke.pending}
                  onClick={() => void revoke.run()}
                >
                  {t('trainers.revoke', { badge: badge.id })}
                </button>
                <ErrorText error={revoke.error} />
              </>
            )}
          </p>
        ) : (
          can && (
            <form
              className="inline"
              onSubmit={(e) => {
                e.preventDefault();
                void confirm.run();
              }}
            >
              <label>
                {t('trainers.badgeNote')}
                <input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
              </label>
              <button type="submit" disabled={confirm.pending}>
                {userId === trainer.id
                  ? t('trainers.claim', { badge: badge.id })
                  : t('trainers.confirm', { badge: badge.id })}
              </button>
              <ErrorText error={confirm.error} />
            </form>
          )
        )}
      </details>
    </li>
  );
}
