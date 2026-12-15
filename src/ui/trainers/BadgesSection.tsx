import { useState } from 'react';
import {
  evaluates,
  mayValidate,
  trainersDrafts as d,
  type MicroBadge,
  type Trainer,
  type TrainersTenant,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { starsText, useText } from './useTrainers';

/** The 48 micro-badges by skill, each a job breakdown card, confirmed by the right person. */
export function BadgesSection({
  programme,
  trainer,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
}) {
  const { t } = useI18n();
  const text = useText();
  const framework = programme.framework!;
  const earned = framework.badges.filter((b) => trainer.badges[b.id]).length;
  return (
    <>
      <h2>{t('trainers.microBadges')}</h2>
      <p className="muted">
        {t('trainers.badgesOf', { earned, total: framework.badges.length })} ·{' '}
        {t('trainers.badgesHint')}
      </p>
      <div className="skill-badges">
        {framework.skills.map((s) => {
          const badges = framework.badges.filter((b) => b.skill === s.id);
          const got = badges.filter((b) => trainer.badges[b.id]).length;
          return (
            <section key={s.id} className="card" aria-labelledby={`skill-${s.id}`}>
              <h3 id={`skill-${s.id}`}>
                {s.id} · {text(s.title)}{' '}
                <span className="muted">
                  {'■'.repeat(got)}
                  {'□'.repeat(badges.length - got)}
                  <span className="visually-hidden">
                    {t('trainers.badgesOf', { earned: got, total: badges.length })}
                  </span>
                </span>
              </h3>
              <ul className="plain">
                {badges.map((b) => (
                  <BadgeItem key={b.id} badge={b} trainer={trainer} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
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
  const title = `${badge.id} · ${text(badge.title)}`;
  return (
    <li className={award ? 'micro-badge is-earned' : 'micro-badge'}>
      <details>
        <summary>
          <span aria-hidden="true">{award ? '✔ ' : '○ '}</span>
          {title}
          <span className="visually-hidden">
            {award ? t('trainers.earned') : t('trainers.notEarned')}
          </span>
          <span className="muted"> · {starsText(badge.target)}</span>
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
