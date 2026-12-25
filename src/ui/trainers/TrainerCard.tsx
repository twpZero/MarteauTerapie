import { Link } from 'react-router-dom';
import {
  badgeTally,
  currentGrade,
  gradeOf,
  gradeTitle,
  rankOf,
  type Trainer,
  type TrainersTenant,
} from '@/modules/trainers';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { personPath } from '../people/access';
import { RankRing } from './RankRing';
import { initialsOf } from './ring';
import { useText } from './useTrainers';

/** What everyone may see of a trainer: the rank only if they show it (or you coach them). */
export function useTrainerFace(programme: TrainersTenant, trainer: Trainer, reads: boolean) {
  const { t, locale } = useI18n();
  const text = useText();
  const name = useDisplayNames()(trainer.id);
  const { framework } = programme;
  const shown = trainer.showRank || reads;
  const grade = shown ? currentGrade(trainer) : 0;
  const rank = rankOf(framework, programme.settings.theme, grade);
  const title = gradeTitle(gradeOf(framework, grade), trainer.feminine, locale);
  const tally = framework ? badgeTally(framework, trainer) : undefined;
  const wheel = framework?.badges.map((b) => !!trainer.badges[b.id]) ?? [];
  const label = [
    name,
    rank ? `${text(rank.name)} (${t('trainers.gradeN', { grade })})` : t('trainers.noRankShown'),
    tally ? t('trainers.badgesOf', { earned: tally.earned, total: tally.total }) : '',
  ]
    .filter(Boolean)
    .join(', ');
  return { name, grade, rank, title, tally, wheel, label, shown };
}

export function TrainerCard({
  programme,
  trainer,
  reads,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
  reads: boolean;
}) {
  const { t } = useI18n();
  const text = useText();
  const face = useTrainerFace(programme, trainer, reads);
  return (
    <li className="card trainer-card">
      <RankRing
        label={face.label}
        grade={face.grade}
        initials={initialsOf(face.name)}
        wheel={face.wheel}
        {...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {})}
      />
      <div className="stack-tight">
        <h3>
          <Link to={personPath(trainer.id, reads ? 'coaching' : 'overview')}>{face.name}</Link>
        </h3>
        <p className="muted">
          {face.grade > 0
            ? face.title
            : face.shown
              ? t('trainers.noGradeYet')
              : t('trainers.rankHidden')}
        </p>
        {face.tally && (
          <p className="meter-cell">
            <span className="meter" aria-hidden="true">
              <span
                style={{ width: `${Math.round((face.tally.earned / face.tally.total) * 100)}%` }}
              />
            </span>
            <span>
              {t('trainers.badgesOf', { earned: face.tally.earned, total: face.tally.total })}
            </span>
          </p>
        )}
      </div>
    </li>
  );
}
