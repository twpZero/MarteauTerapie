import { useState } from 'react';
import { Link } from 'react-router-dom';
import { profileProgress, profilesOf, targetOf, tenantOf } from '@/modules/competency';
import { requestsOf } from '@/modules/credentials';
import { badgesHeld, tenantRecognition } from '@/modules/recognition';
import {
  activeTrainer,
  badgeTally,
  currentGrade,
  gradeOf,
  gradeTitle,
  rankOf,
  trainersOf,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useLocalized } from '../competency/common';
import { downloadJson } from '../credentials/proofs';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useSession } from '../session/SessionProvider';
import { useText } from '../trainers/useTrainers';
import { encodePortfolio, portfolioPath, signPortfolio, type Portfolio } from './portfolio';
import { PortfolioView } from './PortfolioView';

/** Job profiles shown at most, the target job first. */
const PROFILES = 5;

/** Everything the learner may put in their portfolio, in the reader's language. */
function usePortfolioParts() {
  const { tenantId, tenant, userId } = useOrg();
  const { user } = useSession();
  const { locale } = useI18n();
  const loc = useLocalized();
  const text = useText();
  return useRuntimeState((r) => {
    const s = r.state;
    const rec = tenantRecognition(s, tenantId);
    const issued = requestsOf(s, tenantId, userId).filter((q) => q.issued);
    const badges: Portfolio['badges'] = badgesHeld(s, tenantId, userId)
      .map((id) => {
        const badge = rec.badges[id];
        const award = rec.awards[userId]?.[id];
        const credential = issued.filter((q) => q.badge === id).at(-1)?.issued?.credential;
        return badge && award
          ? {
              name: badge.name,
              icon: badge.icon,
              at: award.at,
              ...(credential ? { credential } : {}),
            }
          : undefined;
      })
      .filter((b) => !!b)
      .sort((a, b) => b.at.localeCompare(a.at));

    const framework = tenantOf(s, tenantId);
    const target = targetOf(s, tenantId, userId);
    const profiles: Portfolio['profiles'] = profilesOf(framework)
      .flatMap((g) => g.values)
      .map((v) => ({ id: v.id, name: loc.label(v), ...profileProgress(s, tenantId, userId, v.id) }))
      .filter((p) => p.id === target || p.reached > 0)
      .sort(
        (a, b) =>
          Number(b.id === target) - Number(a.id === target) ||
          b.reached / b.total - a.reached / a.total,
      )
      .slice(0, PROFILES)
      .map((p) => ({
        name: p.name,
        reached: p.reached,
        total: p.total,
        ...(p.id === target ? { target: true } : {}),
      }));

    const programme = trainersOf(s, tenantId);
    const trainer = activeTrainer(s, tenantId, userId);
    const grade = trainer ? currentGrade(trainer) : 0;
    const rank = rankOf(programme.framework, programme.settings.theme, grade);
    const tally = trainer && programme.framework && badgeTally(programme.framework, trainer);
    const rankInfo: Portfolio['trainer'] =
      trainer && rank && tally
        ? {
            rank: text(rank.name),
            title: gradeTitle(gradeOf(programme.framework, grade), trainer.feminine, locale),
            grade,
            earned: tally.earned,
            total: tally.total,
          }
        : undefined;

    return {
      name: user?.displayName ?? '',
      organisation: tenant.name,
      badges,
      profiles,
      trainer: rankInfo,
      showRank: !!trainer?.showRank,
    };
  });
}

/** The learner chooses what to show, then prints it or shares a signed link. */
export function PortfolioPage() {
  const { t, tn } = useI18n();
  const { userId } = useOrg();
  const { device } = useSession();
  const parts = usePortfolioParts();
  const [now] = useState(() => new Date().toISOString());
  const [show, setShow] = useState({ badges: true, profiles: true, trainer: parts.showRank });
  const [link, setLink] = useState<{ url: string; copied: boolean }>();
  const key = device.keys.get(userId);

  const portfolio: Portfolio = {
    v: 1,
    name: parts.name,
    organisation: parts.organisation,
    at: now,
    badges: show.badges ? parts.badges : [],
    profiles: show.profiles ? parts.profiles : [],
    ...(show.trainer && parts.trainer ? { trainer: parts.trainer } : {}),
  };
  const sign = async () => {
    if (!key) throw new Error(t('portfolio.noKey'));
    return signPortfolio({ ...portfolio, at: new Date().toISOString() }, key);
  };
  const share = useAction(async () => {
    const data = await encodePortfolio(await sign());
    const url = `${location.origin}${location.pathname}#${portfolioPath(data)}`;
    const copied = await navigator.clipboard?.writeText(url).then(
      () => true,
      () => false,
    );
    setLink({ url, copied: !!copied });
  });
  const download = useAction(async () => {
    downloadJson(`portfolio-${parts.name.replace(/\W+/g, '-').toLowerCase()}.json`, await sign());
  });
  const toggle = (part: keyof typeof show) => {
    setShow((s) => ({ ...s, [part]: !s[part] }));
    setLink(undefined);
  };
  const credentials = parts.badges.filter((b) => b.credential).length;

  return (
    <section className="stack">
      <div className="no-print stack">
        <h1>{t('portfolio.title')}</h1>
        <p className="lead">{t('portfolio.intro')}</p>
        <fieldset className="card stack-tight">
          <legend>{t('portfolio.include')}</legend>
          {parts.badges.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={show.badges} onChange={() => toggle('badges')} />
              {tn('portfolio.includeBadges', parts.badges.length, { credentials })}
            </label>
          )}
          {parts.profiles.length > 0 && (
            <label className="check">
              <input type="checkbox" checked={show.profiles} onChange={() => toggle('profiles')} />
              {tn('portfolio.includeProfiles', parts.profiles.length)}
            </label>
          )}
          {parts.trainer && (
            <label className="check">
              <input type="checkbox" checked={show.trainer} onChange={() => toggle('trainer')} />
              {t('portfolio.includeRank')}
            </label>
          )}
          {credentials < parts.badges.length && (
            <p className="hint">
              {t('portfolio.getCredentials')} <Link to="/badges">{t('rec.title')}</Link>
            </p>
          )}
        </fieldset>
        <p className="inline">
          <button type="button" onClick={() => window.print()}>
            {t('portfolio.print')}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!key || share.pending}
            onClick={() => void share.run()}
          >
            {t('portfolio.share')}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!key || download.pending}
            onClick={() => void download.run()}
          >
            {t('portfolio.download')}
          </button>
        </p>
        {!key && <p className="hint">{t('portfolio.noKey')}</p>}
        <ErrorText error={share.error ?? download.error} />
        {link && (
          <div className="card stack-tight">
            <label>
              {t('portfolio.link')}
              <input type="text" readOnly value={link.url} onFocus={(e) => e.target.select()} />
            </label>
            <p role="status">
              {link.copied ? t('portfolio.copied') : t('portfolio.copyIt')}{' '}
              <a href={link.url} target="_blank" rel="noreferrer">
                {t('portfolio.open')}
              </a>
            </p>
          </div>
        )}
        <h2>{t('portfolio.preview')}</h2>
      </div>
      <PortfolioView portfolio={portfolio} />
    </section>
  );
}
