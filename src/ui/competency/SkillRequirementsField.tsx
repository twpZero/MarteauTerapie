import type { Requirement } from '@/core';
import { useI18n } from '../i18n/I18nProvider';
import { activeCompetencies, useFramework } from './common';

/** Edits a list of "competency X at level N" requirements. */
export function SkillRequirementsField({
  legend,
  value,
  onChange,
  exclude,
}: {
  legend: string;
  value: Requirement[];
  onChange: (value: Requirement[]) => void;
  exclude?: string;
}) {
  const { t } = useI18n();
  const framework = useFramework();
  const options = activeCompetencies(framework).filter((c) => c.id !== exclude);
  const available = options.filter((c) => !value.some((r) => r.ref === c.id));
  if (options.length === 0) return null;
  const set = (i: number, patch: Partial<Requirement>) =>
    onChange(value.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="stack">
      <legend>{legend}</legend>
      {value.map((r, i) => {
        const c = framework.competencies[r.ref];
        return (
          <div key={r.ref} className="inline">
            <span>{c?.name ?? r.ref}</span>
            <label>
              {t('manage.minLevel')}
              <input
                type="number"
                min={1}
                max={c?.levels ?? 10}
                value={r.min ?? 1}
                onChange={(e) => set(i, { min: Number(e.target.value) })}
              />
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              aria-label={`${t('common.delete')}: ${c?.name ?? r.ref}`}
            >
              {t('common.delete')}
            </button>
          </div>
        );
      })}
      {available.length > 0 && (
        <label>
          {t('manage.addPrerequisite')}
          <select
            value=""
            onChange={(e) =>
              e.target.value &&
              onChange([...value, { kind: 'competency', ref: e.target.value, min: 1 }])
            }
          >
            <option value="" />
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </fieldset>
  );
}
