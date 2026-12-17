import { Link, Navigate, useParams } from 'react-router-dom';
import { levelInfo, profileProgress, targetOf, tenantOf } from '@/modules/competency';
import { avatarOf, tenantGame } from '@/modules/gamification';
import { groupsState } from '@/modules/groups';
import { awardOf, levelOn, tenantRecognition } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { ForgeView } from '../competency/forge/ForgePage';
import { useLocalized } from '../competency/common';
import { AvatarView } from '../gamification/AvatarView';
import { useI18n } from '../i18n/I18nProvider';
import { BadgeIcon } from '../recognition/BadgeIcon';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile } from '../stats/charts';
import { useTimeRights } from '../time/parts';
import { personPath, useCanSeePerson } from './access';
import { LegalNameForm } from './legalName';

/** `people/me` is the viewer's own page. */
export function PersonPage() {
  const { personId = '' } = useParams();
  const { userId } = useOrg();
  const canSee = useCanSeePerson();
  if (personId === 'me') return <Navigate to={personPath(userId)} replace />;
  if (!canSee(personId)) return <NotFound />;
  return <Person person={personId} key={personId} />;
}

/**
 * One person at a glance: who they are, the badges they hold and their forge, with the
 * pages that go deeper (job profiles, learning time, statistics, portfolio).
 */
function Person({ person }: { person: string }) {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const { label } = useLocalized();
  const mine = person === userId;
  // Learning time and statistics follow the viewer's statistics scope.
  const rights = useTimeRights(person);
  const view = useRuntimeState((r) => {
    const member = tenancyOf(r.state).tenants[tenantId]?.members[person];
    const framework = tenantOf(r.state, tenantId);
    const rec = tenantRecognition(r.state, tenantId);
    const badges = Object.values(rec.badges)
      .map((badge) => ({ badge, award: awardOf(r.state, tenantId, person, badge.id) }))
      .filter((x) => x.award && !x.award.revoked)
      .map((x) => ({ badge: x.badge, at: x.award!.at }))
      .sort((a, b) => b.at.localeCompare(a.at));
    const tracks = Object.values(rec.tracks)
      .filter((x) => !x.archived)
      .map((track) => ({ track, level: levelOn(r.state, tenantId, person, track.id) }))
      .filter((x) => x.level > 0);
    const skills = Object.values(framework.competencies).filter((c) => !c.archived);
    const started = skills.filter((c) => levelInfo(r.state, tenantId, person, c.id).level > 0);
    const target = targetOf(r.state, tenantId, person);
    const progress = target ? profileProgress(r.state, tenantId, person, target) : undefined;
    const groups = Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived && g.members[person])
      .map((g) => g.name)
      .sort((a, b) => a.localeCompare(b, locale));
    return {
      roles: member?.roles ?? [],
      badges,
      tracks,
      skills: skills.length,
      started: started.length,
      target: target ? framework.values[target] : undefined,
      progress,
      groups,
      avatar: tenantGame(r.state, tenantId).settings.enabled
        ? avatarOf(r.state, tenantId, person)
        : undefined,
    };
  });
  const pct = (n: number, of: number) =>
    of ? new Intl.NumberFormat(locale, { style: 'percent' }).format(n / of) : '–';

  return (
    <section className="stack">
      <header className="person-head">
        {view.avatar && <AvatarView avatar={view.avatar} size="lg" />}
        <div className="stack">
          <h1>{name(person)}</h1>
          <p className="muted">
            {[
              view.roles.map((role) => t(`role.${role}`)).join(', '),
              view.groups.length > 0 && t('person.groups', { names: view.groups.join(', ') }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {view.target && (
            <p>
              {t(mine ? 'person.myTarget' : 'person.target')}: <strong>{label(view.target)}</strong>
            </p>
          )}
        </div>
      </header>

      <StatRow label={t('person.summary')}>
        <StatTile label={t('person.badges')} value={String(view.badges.length)} />
        <StatTile
          label={t('person.skills')}
          value={String(view.started)}
          detail={t('person.skillsOf', { total: view.skills })}
        />
        {view.progress && view.target && (
          <StatTile
            label={t('person.targetShare')}
            value={pct(view.progress.reached, view.progress.total)}
            detail={t('person.targetDetail', {
              reached: view.progress.reached,
              total: view.progress.total,
            })}
          />
        )}
      </StatRow>

      <nav aria-label={t('person.more')} className="inline">
        <Link to={mine ? '/competencies/profiles' : `/competencies/profiles?learner=${person}`}>
          {t('profiles.title')}
        </Link>
        {rights.sees && <Link to={`/time/${person}`}>{t('person.time')}</Link>}
        {rights.sees && !mine && <Link to={`/stats/learners/${person}`}>{t('person.stats')}</Link>}
        {mine && <Link to="/portfolio">{t('portfolio.nav')}</Link>}
        {mine && <Link to="/badges">{t('person.allBadges')}</Link>}
      </nav>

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

      <section className="stack" aria-labelledby="person-forge">
        <h2 id="person-forge">{t('forge.title')}</h2>
        <ForgeView person={person} nested />
      </section>

      <LegalNameForm person={person} />
    </section>
  );
}
