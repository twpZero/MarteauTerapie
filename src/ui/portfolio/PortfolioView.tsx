import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { verifyCredential, type Check } from '../credentials/proofs';
import type { Portfolio } from './portfolio';

type Credential = NonNullable<Portfolio['badges'][number]['credential']>;
const achievementName = (c: Credential) =>
  (c.credentialSubject.achievement as { name?: string }).name ?? String(c.name ?? '');

/**
 * A portfolio as anyone sees it. With `holder`, each credential's proof is checked and
 * what it says replaces what the portfolio claims.
 */
export function PortfolioView({ portfolio, holder }: { portfolio: Portfolio; holder?: string }) {
  const { t, locale } = useI18n();
  const [checks, setChecks] = useState<(Check | undefined)[]>([]);
  useEffect(() => {
    if (!holder) return;
    let live = true;
    void Promise.all(
      portfolio.badges.map((b) => (b.credential ? verifyCredential(b.credential) : undefined)),
    ).then((done) => live && setChecks(done));
    return () => {
      live = false;
    };
  }, [portfolio, holder]);
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'long' });

  return (
    <article className="card stack portfolio" aria-labelledby="portfolio-name">
      <header className="stack-tight">
        <h2 id="portfolio-name">{portfolio.name}</h2>
        <p className="muted">
          {t('portfolio.byline', { org: portfolio.organisation, date: date(portfolio.at) })}
        </p>
      </header>

      {portfolio.trainer && (
        <section className="stack-tight" aria-labelledby="portfolio-trainer">
          <h3 id="portfolio-trainer">{t('portfolio.trainer')}</h3>
          <p>
            {t('portfolio.rank', {
              rank: portfolio.trainer.rank,
              title: portfolio.trainer.title,
              grade: portfolio.trainer.grade,
            })}
            {' · '}
            {t('trainers.badgesOf', {
              earned: portfolio.trainer.earned,
              total: portfolio.trainer.total,
            })}
          </p>
        </section>
      )}

      {portfolio.profiles.length > 0 && (
        <section className="stack-tight" aria-labelledby="portfolio-profiles">
          <h3 id="portfolio-profiles">{t('portfolio.profiles')}</h3>
          <ul className="plain stack-tight">
            {portfolio.profiles.map((p) => {
              const percent = p.total ? Math.round((p.reached / p.total) * 100) : 0;
              return (
                <li key={p.name} className="portfolio-profile">
                  <span>
                    {p.name}
                    {p.target && <span className="tag target-tag">{t('portfolio.aimingFor')}</span>}
                  </span>
                  <meter min={0} max={Math.max(p.total, 1)} value={p.reached} aria-hidden="true" />
                  <span className="muted">
                    {t('target.progress', { reached: p.reached, total: p.total, percent })}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {portfolio.badges.length > 0 && (
        <section className="stack-tight" aria-labelledby="portfolio-badges">
          <h3 id="portfolio-badges">{t('portfolio.badges')}</h3>
          <ul className="plain stack-tight">
            {portfolio.badges.map((b, i) => {
              const check = checks[i];
              const c = b.credential;
              const verified = !!c && check?.ok === true;
              return (
                <li key={`${b.name}-${b.at}`}>
                  <span aria-hidden="true">{b.icon} </span>
                  <strong>{verified ? achievementName(c) : b.name}</strong>{' '}
                  <span className="muted">{date(b.at)}</span>
                  {c && !holder && <span className="tag">{t('portfolio.credential')}</span>}
                  {c && holder && !check && <span className="tag">{t('portfolio.checking')}</span>}
                  {c && holder && check?.ok === true && (
                    <p className="ok">
                      {t('portfolio.verified', { issuer: c.issuer.name })}{' '}
                      {c.credentialSubject.id === holder ? (
                        t('portfolio.toHolder')
                      ) : (
                        <>
                          {t('portfolio.toOther')}{' '}
                          <code className="wrap">{c.credentialSubject.id}</code>
                        </>
                      )}
                    </p>
                  )}
                  {c && holder && check?.ok === false && (
                    <p className="error">{t(`verify.reason.${check.reason}`)}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {portfolio.badges.length + portfolio.profiles.length === 0 && !portfolio.trainer && (
        <p className="muted">{t('portfolio.nothing')}</p>
      )}
      <p className="hint">{t('portfolio.trust')}</p>
    </article>
  );
}
