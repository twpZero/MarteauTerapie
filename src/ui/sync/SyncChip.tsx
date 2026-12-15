import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { useSyncStatus } from './SyncProvider';
import { useOnline } from './useOnline';

/** Sync status in the header: how this device is connected and who else is here. */
export function SyncChip({ tenantId }: { tenantId: string }) {
  const { t, tn } = useI18n();
  const status = useSyncStatus(tenantId);
  const online = useOnline(status.others);
  const label =
    status.link === 'live'
      ? tn('sync.devicesOnline', status.others.length)
      : t(`sync.link.${status.link}`);
  return (
    <Link
      to="/organisation#sync"
      className={`sync-chip sync-chip--${status.link}`}
      aria-label={t('sync.chip', { status: label })}
      title={online.join(', ') || undefined}
    >
      <span className="sync-chip__dot" aria-hidden="true" />
      <span>{status.link === 'live' ? status.others.length : t(`sync.short.${status.link}`)}</span>
    </Link>
  );
}
