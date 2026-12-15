import { useState } from 'react';
import { trainersDrafts as d, type Trainer, type TrainersTenant } from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { useText } from './useTrainers';

/** Achievements to unlock on evidence; awarded by a coach. */
export function AchievementsSection({
  programme,
  trainer,
  evaluates,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
  evaluates: boolean;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const { tenantId, userId, dispatch } = useOrg();
  const achievements = programme.framework!.achievements;
  const open = achievements.filter((a) => !trainer.achievements[a.id]);
  const [pick, setPick] = useState('');
  const [note, setNote] = useState('');
  const award = useAction(() =>
    dispatch(d.awardAchievement(userId, tenantId, trainer.id, pick, note)),
  );
  if (achievements.length === 0) return null;
  return (
    <>
      <h2>{t('trainers.achievements')}</h2>
      <ul className="achievements">
        {achievements.map((a) => {
          const got = trainer.achievements[a.id];
          return (
            <li key={a.id} className={got ? 'achievement is-earned' : 'achievement'}>
              <strong>
                <span aria-hidden="true">{got ? '🏆 ' : '🔒 '}</span>
                {text(a.title)}
              </strong>
              <span className="visually-hidden">
                {got ? t('trainers.earned') : t('trainers.notEarned')}
              </span>
              <span className="muted">{text(a.how)}</span>
              {got && (
                <span className="hint">
                  {t('trainers.confirmedBy', {
                    name: name(got.by),
                    date: new Date(got.at).toLocaleDateString(locale),
                  })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {evaluates && open.length > 0 && (
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault();
            void award.run().then((ok) => {
              if (ok) {
                setPick('');
                setNote('');
              }
            });
          }}
        >
          <label>
            {t('trainers.achievement')}
            <select required value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{t('trainers.pickAchievement')}</option>
              {open.map((a) => (
                <option key={a.id} value={a.id}>
                  {text(a.title)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('trainers.badgeNote')}
            <input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="submit" disabled={!pick || award.pending}>
            {t('trainers.awardAchievement')}
          </button>
          <ErrorText error={award.error} />
        </form>
      )}
    </>
  );
}
