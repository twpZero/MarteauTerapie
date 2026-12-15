import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useSync, useSyncStatus } from './SyncProvider';
import { useOnline } from './useOnline';

/** Organisation page section: is this organisation syncing, and who is online. */
export function SyncPanel({ tenantId, manage }: { tenantId: string; manage: boolean }) {
  const { t } = useI18n();
  const sync = useSync();
  const status = useSyncStatus(tenantId);
  const online = useOnline(status.others);
  const enable = useAction(() => sync.enable(tenantId));

  return (
    <section className="card stack" aria-labelledby="sync">
      <h2 id="sync">{t('sync.title')}</h2>
      <p>
        <span className={`sync-chip__dot sync-chip--${status.link}`} aria-hidden="true" />{' '}
        <span data-testid="sync-status">{t(`sync.link.${status.link}`)}</span>
      </p>
      {status.link === 'off' ? (
        manage ? (
          <>
            <p className="hint">{t('sync.offHelp')}</p>
            <button type="button" onClick={() => void enable.run()} disabled={enable.pending}>
              {t('sync.turnOn')}
            </button>
            <ErrorText error={enable.error} />
          </>
        ) : (
          <p className="hint">{t('sync.askAdmin')}</p>
        )
      ) : (
        <>
          <h3>{t('sync.online')}</h3>
          {online.length === 0 ? (
            <p className="muted">{t('sync.nobody')}</p>
          ) : (
            <ul className="plain" data-testid="online">
              {online.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <p className="hint">{t('sync.howItWorks')}</p>
        </>
      )}
    </section>
  );
}
