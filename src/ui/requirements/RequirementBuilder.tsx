import type { Requirement, RequirementExpr } from '@/core';
import { useI18n } from '../i18n/I18nProvider';
import { fromFlat, toFlat, type FlatExpr, type Mode } from './expr';
import { useDescribe, useDescribeExpr, useRequirementKinds } from './useRequirements';

const MODES: Mode[] = ['all', 'any', 'atLeast'];

/**
 * Edits prerequisites and criteria: one operator (all / any / at least N) over a list of
 * requirements of any registered kind. Deeper expressions are shown and kept as they are.
 */
export function RequirementBuilder({
  legend,
  value,
  onChange,
  exclude,
}: {
  legend: string;
  value: RequirementExpr | null | undefined;
  onChange: (value: RequirementExpr | null) => void;
  /** Hide this ref from the choices (the item being edited) */
  exclude?: string;
}) {
  const { t } = useI18n();
  const kinds = useRequirementKinds();
  const describe = useDescribe();
  const describeExpr = useDescribeExpr();
  const flat = toFlat(value);

  if (!flat) {
    return (
      <fieldset className="stack">
        <legend>{legend}</legend>
        <p className="hint">{t('req.advanced', { text: describeExpr(value!) })}</p>
        <p>
          <button type="button" className="secondary" onClick={() => onChange(null)}>
            {t('req.simplify')}
          </button>
        </p>
      </fieldset>
    );
  }

  const update = (patch: Partial<FlatExpr>) => onChange(fromFlat({ ...flat, ...patch }));
  const setLeaf = (i: number, patch: Partial<Requirement>) =>
    update({ leaves: flat.leaves.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const add = (encoded: string) => {
    const [kind = '', ref = ''] = encoded.split('|');
    const spec = kinds.find((k) => k.kind === kind);
    update({ leaves: [...flat.leaves, { kind, ref, ...(spec?.min ? { min: 1 } : {}) }] });
  };
  const used = new Set(flat.leaves.map((l) => `${l.kind}|${l.ref}`));

  return (
    <fieldset className="stack">
      <legend>{legend}</legend>
      {flat.leaves.length === 0 && <p className="muted">{t('req.none')}</p>}
      {flat.leaves.length > 1 && (
        <div className="inline">
          <label>
            {t('req.match')}
            <select value={flat.mode} onChange={(e) => update({ mode: e.target.value as Mode })}>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {t(`req.mode.${m}`)}
                </option>
              ))}
            </select>
          </label>
          {flat.mode === 'atLeast' && (
            <label>
              {t('req.n')}
              <input
                type="number"
                min={1}
                max={flat.leaves.length}
                value={flat.n}
                onChange={(e) => update({ n: Number(e.target.value) })}
              />
            </label>
          )}
        </div>
      )}
      <ul className="plain stack">
        {flat.leaves.map((leaf, i) => {
          const spec = kinds.find((k) => k.kind === leaf.kind);
          const option = spec?.options.find((o) => o.ref === leaf.ref);
          const text = describe(leaf);
          return (
            <li key={`${leaf.kind}|${leaf.ref}`} className="row">
              <span>{text}</span>
              <span className="inline">
                {spec?.min && option?.steps ? (
                  <select
                    aria-label={`${t('req.min')}: ${text}`}
                    value={leaf.min ?? 1}
                    onChange={(e) => setLeaf(i, { min: Number(e.target.value) })}
                  >
                    {option.steps.map((step, s) => (
                      <option key={step + s} value={s + 1}>
                        {step}
                      </option>
                    ))}
                  </select>
                ) : (
                  spec?.min && (
                    <input
                      type="number"
                      aria-label={`${t('req.min')}: ${text}`}
                      min={1}
                      max={option?.max}
                      value={leaf.min ?? 1}
                      onChange={(e) => setLeaf(i, { min: Number(e.target.value) })}
                    />
                  )
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => update({ leaves: flat.leaves.filter((_, j) => j !== i) })}
                  aria-label={`${t('common.delete')}: ${text}`}
                >
                  {t('common.delete')}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <label>
        {t('req.add')}
        <select value="" onChange={(e) => e.target.value && add(e.target.value)}>
          <option value="" />
          {kinds
            .filter((k) => !k.counter && k.options.length > 0)
            .map((k) => (
              <optgroup key={k.kind} label={k.label}>
                {k.options
                  .filter((o) => o.ref !== exclude && !used.has(`${k.kind}|${o.ref}`))
                  .map((o) => (
                    <option key={o.ref} value={`${k.kind}|${o.ref}`}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          <optgroup label={t('req.kind.counters')}>
            {kinds
              .filter((k) => k.counter && !used.has(`${k.kind}|`))
              .map((k) => (
                <option key={k.kind} value={`${k.kind}|`}>
                  {k.label}
                </option>
              ))}
          </optgroup>
        </select>
      </label>
    </fieldset>
  );
}
