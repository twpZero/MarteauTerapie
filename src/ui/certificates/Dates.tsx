import { useI18n } from '../i18n/I18nProvider';
import { longDay } from '../time/period';

/** One day, or the first and last of several. */
export function Dates({ from, to }: { from: string; to: string }) {
  const { locale } = useI18n();
  return from === to ? (
    <>{longDay(locale, from)}</>
  ) : (
    <>
      {longDay(locale, from)} – {longDay(locale, to)}
    </>
  );
}
