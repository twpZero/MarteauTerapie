import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import type { Presence } from './SyncProvider';

/** Names of the people on the other devices, once each, with unnamed devices last. */
export function useOnline(others: Presence[]): string[] {
  const { tn } = useI18n();
  const name = useDisplayNames();
  const users = [...new Set(others.flatMap((o) => (o.user ? [o.user] : [])))];
  const names = users.map(name).sort((a, b) => a.localeCompare(b));
  const setup = others.filter((o) => !o.user).length;
  return setup > 0 ? [...names, tn('sync.newDevices', setup)] : names;
}
