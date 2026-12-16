import { useState } from 'react';
import { MAX_FOCUS } from '@/modules/classroom';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';

const SHOWN = 8;

/** The skills a session works on: chosen ones as checked boxes, a search to add more. */
export function FocusPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (focus: string[]) => void;
}) {
  const { t, locale } = useI18n();
  const framework = useFramework();
  const loc = useLocalized();
  const [query, setQuery] = useState('');
  const words = query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const matches =
    words.length === 0
      ? []
      : Object.values(framework.competencies)
          .filter((c) => !c.archived && !value.includes(c.id))
          .filter((c) => {
            const text = loc.name(c).toLocaleLowerCase(locale);
            return words.every((w) => text.includes(w));
          })
          .sort((a, b) => loc.name(a).localeCompare(loc.name(b), locale))
          .slice(0, SHOWN);
  const full = value.length >= MAX_FOCUS;

  return (
    <fieldset className="stack">
      <legend>{t('focus.title')}</legend>
      <p className="hint">{t('focus.hint')}</p>
      {value.length === 0 ? (
        <p className="muted">{t('focus.none')}</p>
      ) : (
        <ul className="plain focus-list">
          {value.map((id) => {
            const item = loc.name(framework.competencies[id], id);
            return (
              <li key={id}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked
                    aria-label={t('focus.remove', { item })}
                    onChange={() => onChange(value.filter((x) => x !== id))}
                  />
                  {item}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {!full && (
        <label>
          {t('focus.search')}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      )}
      {words.length > 0 && matches.length === 0 && <p className="muted">{t('focus.noMatch')}</p>}
      {!full && matches.length > 0 && (
        <ul className="plain focus-list">
          {matches.map((c) => (
            <li key={c.id}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={false}
                  aria-label={t('focus.add', { item: loc.name(c) })}
                  onChange={() => onChange([...value, c.id])}
                />
                {loc.name(c)}
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
