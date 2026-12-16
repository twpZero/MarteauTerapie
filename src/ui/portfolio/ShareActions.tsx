import { useState } from 'react';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { downloadJson } from '../credentials/proofs';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { useSession } from '../session/SessionProvider';
import { encodePortfolio, portfolioPath, signPortfolio, type Portfolio } from './portfolio';

/**
 * Print, share a signed link, or download the signed file. `file` names the download.
 * Changing what the portfolio holds hides the last link: it no longer matches.
 */
export function ShareActions({ portfolio, file }: { portfolio: Portfolio; file: string }) {
  const { t } = useI18n();
  const { userId } = useOrg();
  const { device } = useSession();
  const key = device.keys.get(userId);
  const [link, setLink] = useState<{ url: string; copied: boolean; for: string }>();
  const content = JSON.stringify(portfolio);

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
    setLink({ url, copied: !!copied, for: content });
  });
  const download = useAction(async () => {
    downloadJson(`${file.replace(/\W+/g, '-').toLowerCase()}.json`, await sign());
  });
  const shown = link?.for === content ? link : undefined;

  return (
    <>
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
      {shown && (
        <div className="card stack-tight">
          <label>
            {t('portfolio.link')}
            <input type="text" readOnly value={shown.url} onFocus={(e) => e.target.select()} />
          </label>
          <p role="status">
            {shown.copied ? t('portfolio.copied') : t('portfolio.copyIt')}{' '}
            <a href={shown.url} target="_blank" rel="noreferrer">
              {t('portfolio.open')}
            </a>
          </p>
        </div>
      )}
    </>
  );
}
