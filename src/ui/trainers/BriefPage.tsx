import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestFor } from '@/modules/credentials';
import { hourTier, hoursByWeek, nextTier, taughtByWeek, teachingOf } from '@/modules/stats';
import { can } from '@/modules/tenancy';
import { activeTrainer, hoursOf, trainersOf } from '@/modules/trainers';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import type { Portfolio } from '../portfolio/portfolio';
import { PortfolioView } from '../portfolio/PortfolioView';
import { ShareActions } from '../portfolio/ShareActions';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useSession } from '../session/SessionProvider';
import { num } from '../stats/format';
import { useText } from './useTrainers';

/** What goes into a teacher's brief, from the platform and their own logbook. */
function useBriefParts(now: string) {
  const { tenantId, userId } = useOrg();
  const text = useText();
  return useRuntimeState((r) => {
    const s = r.state;
    const stats = teachingOf(s, tenantId, userId, now);
    const framework = trainersOf(s, tenantId).framework;
    const trainer = activeTrainer(s, tenantId, userId);
    // The logbook adds teaching outside the platform and before it: the higher figure wins,
    // as sessions before joining the programme are only in the platform's.
    const logged = trainer
      ? hoursOf(
          trainer,
          hoursByWeek(
            taughtByWeek(s, tenantId, userId, Date.parse(trainer.since), Date.parse(now)),
          ),
        ).teaching
      : 0;
    const badges =
      trainer && framework
        ? framework.badges
            .filter((b) => trainer.badges[b.id])
            .map((b) => {
              const award = trainer.badges[b.id]!;
              const request = requestFor(s, tenantId, userId, b.id, 'trainer-badge');
              const credential =
                request && request.award === award.event ? request.issued?.credential : undefined;
              return {
                id: b.id,
                title: text(b.title),
                at: award.at,
                ...(credential ? { credential } : {}),
              };
            })
            .sort((a, b) => b.at.localeCompare(a.at))
        : [];
    return {
      teaches: can(s, tenantId, userId, 'sessions.manage') || !!trainer,
      hours: Math.max(stats.hours, logged),
      fromLogbook: logged > stats.hours,
      sessions: stats.sessions,
      courses: stats.courses.length,
      labs: stats.labs.length,
      badges,
    };
  });
}

/** A teacher's brief: roughly how much they taught and what they earned, to share. */
export function BriefPage() {
  const { t, locale } = useI18n();
  const { tenant } = useOrg();
  const { user } = useSession();
  const [now] = useState(() => new Date().toISOString());
  const parts = useBriefParts(now);
  const [show, setShow] = useState({ counts: true, badges: true });
  if (!parts.teaches) return <NotFound />;

  const name = user?.displayName ?? '';
  const brief: Portfolio = {
    v: 1,
    name,
    organisation: tenant.name,
    at: now,
    badges: [],
    profiles: [],
    teaching: {
      tier: hourTier(parts.hours),
      ...(show.counts
        ? { sessions: parts.sessions, courses: parts.courses, labs: parts.labs }
        : {}),
      badges: show.badges ? parts.badges : [],
    },
  };
  const next = nextTier(parts.hours);
  const toggle = (part: keyof typeof show) => setShow((s) => ({ ...s, [part]: !s[part] }));

  return (
    <section className="stack">
      <div className="no-print stack">
        <p>
          <Link to="/trainers">← {t('trainers.title')}</Link>
        </p>
        <h1>{t('brief.title')}</h1>
        <p className="lead">{t('brief.intro')}</p>
        <div className="card stack-tight">
          <p>
            {t('brief.hoursSoFar', { hours: num(locale, parts.hours, 1) })}{' '}
            <span className="muted">
              {parts.fromLogbook ? t('brief.fromLogbook') : t('brief.fromSessions')}
            </span>
          </p>
          {next && (
            <>
              <meter
                min={0}
                max={1}
                value={next.share}
                aria-label={t('brief.nextTier', { tier: num(locale, next.tier, 0) })}
              />
              <p className="hint">{t('brief.nextTier', { tier: num(locale, next.tier, 0) })}</p>
            </>
          )}
          <p className="hint">{t('brief.roughly')}</p>
        </div>
        <fieldset className="card stack-tight">
          <legend>{t('portfolio.include')}</legend>
          <label className="check">
            <input type="checkbox" checked={show.counts} onChange={() => toggle('counts')} />
            {t('brief.includeCounts')}
          </label>
          {parts.badges.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={show.badges} onChange={() => toggle('badges')} />
              {t('brief.includeBadges', { count: parts.badges.length })}
            </label>
          )}
        </fieldset>
        <ShareActions portfolio={brief} file={`teacher-brief-${name}`} />
        <h2>{t('portfolio.preview')}</h2>
      </div>
      <PortfolioView portfolio={brief} />
    </section>
  );
}
