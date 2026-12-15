import { tenantOf, type Competency, type TenantCompetencies } from '@/modules/competency';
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
