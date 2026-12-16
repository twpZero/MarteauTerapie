import { useEffect, useState, type ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { decodePortfolio, verifyPortfolio, type SignedPortfolio } from './portfolio';
import { PortfolioView } from './PortfolioView';

type Opened =
  | { state: 'reading' }
  | { state: 'damaged' }
  | { state: 'open'; portfolio: SignedPortfolio; intact: boolean };

async function openPortfolio(text: string): Promise<Opened> {
  const portfolio = await decodePortfolio(text);
  return portfolio
    ? { state: 'open', portfolio, intact: await verifyPortfolio(portfolio) }
    : { state: 'damaged' };
}

/** A portfolio someone shared: works without a profile, for anyone given the link or file. */
export function SharedPortfolioPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const data = params.get('d');
  const [opened, setOpened] = useState<Opened | undefined>(data ? { state: 'reading' } : undefined);

  useEffect(() => {
    if (!data) return;
    let live = true;
    void openPortfolio(data).then((o) => live && setOpened(o));
    return () => {
      live = false;
    };
  }, [data]);
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setOpened(await openPortfolio(await file.text()));
  };

  return (
    <section className="stack narrow">
      <h1 className="no-print">{t('portfolio.sharedTitle')}</h1>
      {!data && (
        <label className="card no-print">
          {t('portfolio.openFile')}
          <input type="file" accept=".json,application/json" onChange={(e) => void pick(e)} />
        </label>
      )}
      {opened?.state === 'reading' && <p aria-busy="true">{t('portfolio.reading')}</p>}
      {opened?.state === 'damaged' && <p className="error">{t('portfolio.damaged')}</p>}
      {opened?.state === 'open' && (
        <>
          <p className={opened.intact ? 'ok' : 'error'} role="status">
            {opened.intact ? t('portfolio.intact') : t('portfolio.altered')}
          </p>
          <PortfolioView portfolio={opened.portfolio} holder={opened.portfolio.holder} />
          <p className="no-print">
            <button type="button" className="secondary" onClick={() => window.print()}>
              {t('portfolio.print')}
            </button>
          </p>
        </>
      )}
    </section>
  );
}
