import type { Requirement } from '@/core';
import { useI18n } from '../i18n/I18nProvider';
import { useDescribe } from './useRequirements';

/** Human description of missing prerequisites. */
export function RequirementList({ missing }: { missing: Requirement[] }) {
  const { t } = useI18n();
  const describe = useDescribe();
  if (missing.length === 0) return null;
  return (
    <p className="hint">{t('catalog.requires', { items: missing.map(describe).join(', ') })}</p>
  );
}
