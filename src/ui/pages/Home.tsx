import type { NavigationState } from '@/modules/navigation';
import { useI18n } from '../i18n/I18nProvider';
import { useProjection } from '../runtime/RuntimeProvider';

export function Home() {
  const { t } = useI18n();
  const nav = useProjection<NavigationState>('navigation');
  const count = Object.values(nav.views).reduce((a, b) => a + b, 0);
  return (
    <section>
      <h1>{t('home.title')}</h1>
      <p className="lead">{t('home.intro')}</p>
      <p data-testid="view-count">{t('home.views', { count })}</p>
    </section>
  );
}
