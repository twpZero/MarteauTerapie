import { Link } from 'react-router-dom';
import {
  awardOf,
  inAudience,
  levelOn,
  milestoneMet,
  tenantRecognition,
  type Badge,
  type Track,
} from '@/modules/recognition';
import { can } from '@/modules/tenancy';
import { useI18n } from '../i18n/I18nProvider';
import { RequirementChecklist } from '../requirements/RequirementChecklist';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { BadgeIcon } from './BadgeIcon';

export function BadgesPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'recognition.manage'));
  const author = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.author'));
  const view = useRuntimeState((r) => {
    const rec = tenantRecognition(r.state, tenantId);
    const mine = (audience: Badge['audience']) => inAudience(r.state, tenantId, userId, audience);
    const badges = Object.values(rec.badges).sort((a, b) => a.name.localeCompare(b.name));
    const held = (b: Badge) => {
      const a = awardOf(r.state, tenantId, userId, b.id);
      return a && !a.revoked ? a : undefined;
    };
    return {
      earned: badges.filter((b) => held(b)).map((b) => ({ badge: b, award: held(b)! })),
      toEarn: badges.filter((b) => !held(b) && !b.archived && mine(b.audience)),
      tracks: Object.values(rec.tracks)
        .filter((x) => !x.archived && mine(x.audience))
        .map((track) => ({ track, level: levelOn(r.state, tenantId, userId, track.id) })),
      milestones: Object.values(rec.milestones).map((m) => ({
        milestone: m,
        met: milestoneMet(r.state, tenantId, userId, m.id),
      })),
    };
  });

  return (
    <section className="stack">
      <div className="row">
        <h1>{t('rec.title')}</h1>
        <span className="inline">
          <Link to="/portfolio">{t('portfolio.nav')}</Link>
          {author && <Link to="/unlocks">{t('rec.unlockMap')}</Link>}
          {manager && <Link to="/badges/manage">{t('rec.manage')}</Link>}
        </span>
      </div>
      <p className="lead">{t('rec.intro')}</p>

      {view.tracks.length > 0 && (
        <section className="stack" aria-labelledby="levels-title">
          <h2 id="levels-title">{t('rec.levels')}</h2>
          <div className="grid-2">
            {view.tracks.map(({ track, level }) => (
              <TrackCard key={track.id} track={track} level={level} />
            ))}
          </div>
        </section>
      )}

      <section className="stack" aria-labelledby="earned-title">
        <h2 id="earned-title">{t('rec.earned')}</h2>
        {view.earned.length === 0 ? (
          <p className="muted">{t('rec.noBadges')}</p>
        ) : (
          <ul className="badge-grid">
            {view.earned.map(({ badge, award }) => (
              <li key={badge.id} className="card badge-card">
                <BadgeIcon badge={badge} />
                <Link to={`/badges/${badge.id}`}>{badge.name}</Link>
                <span className="muted">
                  {t('rec.earnedOn', { date: new Date(award.at).toLocaleDateString() })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {view.toEarn.length > 0 && (
        <section className="stack" aria-labelledby="to-earn-title">
          <h2 id="to-earn-title">{t('rec.toEarn')}</h2>
          <ul className="badge-grid">
            {view.toEarn.map((badge) => (
              <li key={badge.id} className="card badge-card">
                <BadgeIcon badge={badge} earned={false} />
                <Link to={`/badges/${badge.id}`}>{badge.name}</Link>
                {badge.criteria ? (
                  <RequirementChecklist expr={badge.criteria} />
                ) : (
                  <span className="muted">{t('rec.manual')}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {view.milestones.length > 0 && (
        <section className="stack" aria-labelledby="milestones-title">
          <h2 id="milestones-title">{t('rec.milestones')}</h2>
          <ul className="plain stack">
            {view.milestones.map(({ milestone, met }) => (
              <li key={milestone.id} className="card stack">
                <p className="row">
                  <strong>{milestone.name}</strong>
                  {met && <span className="tag">{t('rec.reached')}</span>}
                </p>
                {milestone.description && <p className="muted">{milestone.description}</p>}
                {!met && <RequirementChecklist expr={milestone.requires} />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

function TrackCard({ track, level }: { track: Track; level: number }) {
  const { t } = useI18n();
  const current = track.steps[level - 1];
  const next = track.steps[level];
  return (
    <article className="card stack" aria-labelledby={`track-${track.id}`}>
      <h3 id={`track-${track.id}`}>{track.name}</h3>
      <p>
        <strong>
          {current
            ? t('rec.levelAt', { step: current.name, n: level, total: track.steps.length })
            : t('rec.levelNone')}
        </strong>
      </p>
      <progress max={track.steps.length} value={level} aria-label={track.name} />
      {next ? (
        <>
          <p className="muted">{t('rec.next', { step: next.name })}</p>
          <RequirementChecklist expr={next.requires} />
        </>
      ) : (
        <p className="muted">{t('rec.top')}</p>
      )}
    </article>
  );
}
