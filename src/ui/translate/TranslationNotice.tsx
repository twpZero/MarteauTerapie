import { Link, useLocation } from 'react-router-dom';
import { catalogOf, itemOf, translationOf } from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import type { Reading } from './useReading';

/** Which language this is, whether the original moved on, and the way to the other one. */
export function TranslationNotice({ reading, items }: { reading: Reading; items: string[] }) {
  const { t, locale } = useI18n();
  const { pathname } = useLocation();
  const { shown, original, other, preview } = reading;
  const changed = useRuntimeState((r) => {
    if (!shown || shown === original) return false;
    return items.some((id) => {
      const item = itemOf(catalogOf(r.state), id);
      return !!item && translationOf(r.state, item, shown).some((p) => p.status === 'review');
    });
  });
  if (!shown || !original) return null;
  const language = (l: typeof shown) => t(`language.${l}`);
  if (shown === original) {
    if (other) {
      return shown === locale ? null : (
        <p className="hint translation-note">
          {t('translate.original')} ·{' '}
          <Link to={pathname}>{t('translate.readIn', { language: language(other) })}</Link>
        </p>
      );
    }
    return shown === locale ? null : (
      <p className="hint translation-note">
        {t('translate.onlyIn', { language: language(original) })}
      </p>
    );
  }
  return (
    <p className={changed || preview ? 'notice translation-note' : 'hint translation-note'}>
      {preview && <>{t('translate.previewing', { language: language(shown) })} </>}
      {changed
        ? t('translate.changedSince')
        : t('translate.translatedFrom', { language: language(original) })}{' '}
      · <Link to={`${pathname}?in=${original}`}>{t('translate.seeOriginal')}</Link>
    </p>
  );
}
