import type { HalfDay } from '@/modules/classroom';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDay } from '../time';

/** "Morning", with its date when the session runs over several days. */
export function useHalfLabel(halves: HalfDay[]) {
  const { t, locale } = useI18n();
  const days = new Set(halves.map((h) => h.day)).size;
  const upper = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  return (h: HalfDay) =>
    days > 1
      ? `${formatDay(h.start, locale)}, ${t(`signin.${h.part}`)}`
      : upper(t(`signin.${h.part}`));
}

export const clockTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
