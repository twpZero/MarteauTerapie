import {
  APTITUDE_DIMENSION,
  type Competency,
  type Dimension,
  type DimensionValue,
} from '@/modules/competency';
import { useI18n } from '../i18n/I18nProvider';
import { useFramework, useLocalized } from './common';
import { itemsOf, valuesUnder } from './forge/branches';

/** Ways to browse skills, in the order menus list them; NICE borrows ECSF items. */
const AREAS = [
  { dimension: 'ecsf', crosswalk: false },
  { dimension: APTITUDE_DIMENSION, crosswalk: false },
  { dimension: 'nice', crosswalk: true },
] as const;

export interface AreaGroup {
  dimension: Dimension;
  crosswalk: boolean;
  options: { value: DimensionValue; depth: number }[];
}

/**
 * Areas to browse skills by (ECSF job profiles, aptitude types, NICE categories and their
 * work roles) and the skills of one of them; no area means every active skill.
 */
export function useAreas() {
  const { locale } = useI18n();
  const framework = useFramework();
  const loc = useLocalized();
  const groups: AreaGroup[] = AREAS.flatMap(({ dimension, crosswalk }) => {
    const dim = framework.dimensions[dimension];
    if (!dim) return [];
    const values = Object.values(framework.values).filter((v) => v.dimension === dimension);
    const sorted = (list: DimensionValue[]) =>
      [...list].sort((a, b) => loc.label(a).localeCompare(loc.label(b), locale));
    const options = sorted(values.filter((v) => !v.parent)).flatMap((top) => [
      { value: top, depth: 0 },
      ...sorted(values.filter((v) => v.parent === top.id)).map((v) => ({ value: v, depth: 1 })),
    ]);
    return [{ dimension: dim, crosswalk, options }];
  });
  const skillsOf = (area: string): Competency[] => {
    if (!area) return Object.values(framework.competencies).filter((c) => !c.archived);
    const crosswalk = groups.some((g) => g.crosswalk && g.options.some((o) => o.value.id === area));
    return itemsOf(framework, valuesUnder(framework, area), { crosswalk });
  };
  return { groups, skillsOf };
}

/** A drop-down of the areas, grouped by framework dimension. */
export function AreaSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (area: string) => void;
}) {
  const { t } = useI18n();
  const loc = useLocalized();
  const { groups } = useAreas();
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('picker.allAreas')}</option>
        {groups.map((g) => (
          <optgroup key={g.dimension.id} label={loc.name(g.dimension)}>
            {g.options.map(({ value: v, depth }) => (
              <option key={v.id} value={v.id}>
                {depth ? '— ' : ''}
                {loc.label(v)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

/** The aptitude type of a skill: knowledge, know-how or soft skill. */
export function useKindOf() {
  const framework = useFramework();
  return (c: Competency) =>
    c.tags.map((tag) => framework.values[tag]).find((v) => v?.dimension === APTITUDE_DIMENSION);
}
