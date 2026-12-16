import { useI18n } from '../i18n/I18nProvider';

/** "Proficient", "Expert"... for ratings 1 to 4. */
export function useRatingLabel() {
  const { t } = useI18n();
  return (rating: number) =>
    rating > 0 ? t(`rating.${rating as 1 | 2 | 3 | 4}`) : t('aptitudes.notRated');
}
