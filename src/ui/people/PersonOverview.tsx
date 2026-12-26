import { Link } from 'react-router-dom';
import { levelInfo, profileProgress, targetOf, tenantOf } from '@/modules/competency';
import { awardOf, levelOn, tenantRecognition } from '@/modules/recognition';
import { badgeTally, type Trainer } from '@/modules/trainers';
import { useI18n } from '../i18n/I18nProvider';
import { BadgeIcon } from '../recognition/BadgeIcon';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile } from '../stats/charts';
import { useTimeRights } from '../time/parts';
import { AchievementsSection } from '../trainers/AchievementsSection';
import { CredentialsSection } from '../trainers/CredentialsSection';
import { RankSettings } from '../trainers/RankSettings';
import { useProgramme, useRights } from '../trainers/useTrainers';
import { LegalNameForm } from './legalName';

/**
 * A person at a glance: key figures, the badges they hold and, for a trainer, their
 * achievements, with the pages that go deeper. `sees` is false for members who only see
 * the trainer in them.
 */
export function PersonOverview({
  person,
  sees,
  trainer,
}: {
  person: string;
  sees: boolean;
  trainer?: Trainer;
}) {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const mine = person === userId;
  const programme = useProgramme();
  const rights = useRights(person);
  const view = useRuntimeState((r) => {
    if (!sees) return undefined;
    const rec = tenantRecognition(r.state, tenantId);
    const skills = Object.values(tenantOf(r.state, tenantId).competencies).filter(
      (c) => !c.archived,
    );
    const target = targetOf(r.state, tenantId, person);
    return {
      badges: Object.values(rec.badges)
        .map((badge) => ({ badge, award: awardOf(r.state, tenantId, person, badge.id) }))
        .filter((x) => x.award && !x.award.revoked)
        .map((x) => ({ badge: x.badge, at: x.award!.at }))
        .sort((a, b) => b.at.localeCompare(a.at)),
      tracks: Object.values(rec.tracks)
        .filter((x) => !x.archived)
        .map((track) => ({ track, level: levelOn(r.state, tenantId, person, track.id) }))
        .filter((x) => x.level > 0),
      skills: skills.length,
      started: skills.filter((c) => levelInfo(r.state, tenantId, person, c.id).level > 0).length,
      progress: target ? profileProgress(r.state, tenantId, person, target) : undefined,
    };
  });
  const tally = trainer && programme.framework && badgeTally(programme.framework, trainer);
  const pct = (n: number, of: number) =>
    of ? new Intl.NumberFormat(locale, { style: 'percent' }).format(n / of) : '–';

  return (
    <>
      <StatRow label={t('person.summary')}>
        {view && <StatTile label={t('person.badges')} value={String(view.badges.length)} />}
        {view && (
          <StatTile
            label={t('person.skills')}
            value={String(view.started)}
            detail={t('person.skillsOf', { total: view.skills })}
          />
        )}
        {view?.progress && (
          <StatTile
            label={t('person.targetShare')}
            value={pct(view.progress.reached, view.progress.total)}
            detail={t('person.targetDetail', {
              reached: view.progress.reached,
              total: view.progress.total,
            })}
          />
        )}
        {tally && (
          <StatTile
            label={t('person.microBadges')}
            value={String(tally.earned)}
            detail={t('person.microBadgesOf', { total: tally.total })}
          />
        )}
      </StatRow>

      {view && <MoreLinks person={person} mine={mine} />}

      {view && (
        <section className="stack" aria-labelledby="person-badges">
          <h2 id="person-badges">{t('person.badges')}</h2>
          {view.tracks.length > 0 && (
            <ul className="plain inline" aria-label={t('rec.levels')}>
              {view.tracks.map(({ track, level }) => (
                <li key={track.id} className="tag">
                  {track.name}:{' '}
                  {t('rec.levelAt', {
                    step: track.steps[level - 1]?.name ?? '',
                    n: level,
                    total: track.steps.length,
                  })}
                </li>
              ))}
            </ul>
          )}
          {view.badges.length === 0 ? (
            <p className="muted">{t(mine ? 'rec.noBadges' : 'person.noBadges')}</p>
          ) : (
            <ul className="badge-grid">
              {view.badges.map(({ badge, at }) => (
                <li key={badge.id} className="card badge-card">
                  <BadgeIcon badge={badge} />
                  <Link to={`/badges/${badge.id}`}>{badge.name}</Link>
                  <span className="muted">
                    {t('rec.earnedOn', { date: new Date(at).toLocaleDateString(locale) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {trainer && (
        <AchievementsSection programme={programme} trainer={trainer} evaluates={rights.evaluates} />
      )}
      {mine && trainer && programme.framework && (
        <>
          <RankSettings programme={programme} trainer={trainer} />
          <CredentialsSection framework={programme.framework} trainer={trainer} />
        </>
      )}

      {sees && <LegalNameForm person={person} />}
    </>
  );
}

/** The pages that go deeper on this person, as far as the viewer's rights reach. */
function MoreLinks({ person, mine }: { person: string; mine: boolean }) {
  const { t } = useI18n();
  // Learning time and statistics follow the viewer's statistics scope.
  const rights = useTimeRights(person);
  return (
    <nav aria-label={t('person.more')} className="inline">
      <Link to={mine ? '/competencies/profiles' : `/competencies/profiles?learner=${person}`}>
        {t('profiles.title')}
      </Link>
      {rights.sees && <Link to={`/time/${person}`}>{t('person.time')}</Link>}
      {rights.sees && !mine && <Link to={`/stats/learners/${person}`}>{t('person.stats')}</Link>}
      {rights.sees && rights.team && !mine && (
        <Link to={`/certificates/new?learner=${person}`}>{t('certs.prepare')}</Link>
      )}
      {mine && <Link to="/portfolio">{t('portfolio.nav')}</Link>}
      {mine && <Link to="/badges">{t('person.allBadges')}</Link>}
    </nav>
  );
}
