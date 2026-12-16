import { useCallback, useMemo } from 'react';
import {
  localized,
  tenantOf,
  type Competency,
  type Dimension,
  type DimensionValue,
  type TenantCompetencies,
} from '@/modules/competency';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** The active organisation's competency framework and learner standings. */
export function useFramework(): TenantCompetencies {
  const { tenantId } = useOrg();
  return useRuntimeState((r) => tenantOf(r.state, tenantId));
}

export const activeCompetencies = (f: TenantCompetencies): Competency[] =>
  Object.values(f.competencies)
    .filter((c) => !c.archived)
    .sort((a, b) => a.name.localeCompare(b.name));

/** Filled and empty dots: level 2 of 3 reads ●●○. */
export function LevelPips({ level, levels }: { level: number; levels: number }) {
  const { t } = useI18n();
  return (
    <span className="pips" role="img" aria-label={t('skills.level', { level, levels })}>
      {Array.from({ length: levels }, (_, i) => (
        <span key={i} className={i < level ? 'pip pip--on' : 'pip'} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Names, labels and descriptions in the reader's language, when the framework has them. */
export function useLocalized() {
  const { locale } = useI18n();
  const name = useCallback(
    (x: Competency | Dimension | undefined, fallback = '') =>
      x ? localized(x, 'name', locale) : fallback,
    [locale],
  );
  const label = useCallback(
    (v: DimensionValue | undefined, fallback = '') =>
      v ? localized(v, 'label', locale) : fallback,
    [locale],
  );
  const describe = useCallback(
    (x: Competency | Dimension | DimensionValue) => localized(x, 'description', locale),
    [locale],
  );
  return useMemo(() => ({ name, label, describe, locale }), [name, label, describe, locale]);
}

/** Active competencies, sorted by their name in the reader's language. */
export function useSortedCompetencies(f: TenantCompetencies): Competency[] {
  const { name, locale } = useLocalized();
  return useMemo(
    () =>
      Object.values(f.competencies)
        .filter((c) => !c.archived)
        .sort((a, b) => name(a).localeCompare(name(b), locale)),
    [f.competencies, name, locale],
  );
}
