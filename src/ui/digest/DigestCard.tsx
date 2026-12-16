import { useState } from 'react';
import { Link } from 'react-router-dom';
import { tenantRecognition } from '@/modules/recognition';
import { useDisplayNames } from '../common/names';
import { useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { digestOf, isEmpty, visitSince } from './digest';

const SHOWN = 3;

/** What happened since the learner's last visit on this device. */
export function DigestCard() {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const loc = useLocalized();
  const key = `mt.visit.${tenantId}.${userId}`;
  const [since, setSince] = useState(() => visitSince(localStorage, key, Date.now()));
  const digest = useRuntimeState((r) =>
    since ? digestOf(r.state, tenantId, userId, since) : undefined,
  );
  const rec = useRuntimeState((r) => tenantRecognition(r.state, tenantId));
  if (!since || !digest || isEmpty(digest)) return null;

  const points = digest.skills.reduce((sum, s) => sum + s.points, 0);
  const dismiss = () => {
    const now = new Date().toISOString();
    localStorage.setItem(`${key}.since`, now);
    setSince(now);
  };

  return (
    <section className="card stack" aria-labelledby="digest-title">
      <h2 id="digest-title">{t('digest.title')}</h2>
      <p className="muted">
        {t('digest.since', {
          date: new Date(since).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }),
        })}
      </p>
      <ul className="plain stack">
        {points > 0 && (
          <li>
            <Link to="/competencies">{tn('digest.points', points)}</Link>
            <span className="muted">
              {' '}
              ·{' '}
              {digest.skills
                .slice(0, SHOWN)
                .map((s) =>
                  t('digest.skill', {
                    name: loc.name(s.competency),
                    points: s.points,
                    level: s.level,
                  }),
                )
                .join(' · ')}
            </span>
          </li>
        )}
        {digest.ratings > 0 && (
          <li>
            <Link to="/competencies/profiles">{tn('digest.ratings', digest.ratings)}</Link>
          </li>
        )}
        {digest.badges.map((a) => {
          const badge = rec.badges[a.badge];
          return (
            <li key={a.badge}>
              <Link to={`/badges/${a.badge}`}>
                {t('digest.badge', { name: badge ? `${badge.icon} ${badge.name}` : a.badge })}
              </Link>
            </li>
          );
        })}
        {digest.levels.map((l) => {
          const track = rec.tracks[l.track];
          return (
            <li key={l.track}>
              <Link to="/badges">
                {t('digest.level', {
                  step: track?.steps[l.step - 1]?.name ?? String(l.step),
                  track: track?.name ?? l.track,
                })}
              </Link>
            </li>
          );
        })}
        {digest.reviews.length > 0 && (
          <li>
            <Link to="/feedback">
              {tn('digest.reviews', digest.reviews.length, {
                names: [...new Set(digest.reviews.map((r) => name(r.from)))].join(', '),
              })}
            </Link>
          </li>
        )}
        {digest.records > 0 && (
          <li>
            <Link to="/sessions">{tn('digest.records', digest.records)}</Link>
          </li>
        )}
      </ul>
      <p>
        <button type="button" className="secondary" onClick={dismiss}>
          {t('digest.dismiss')}
        </button>
      </p>
    </section>
  );
}
