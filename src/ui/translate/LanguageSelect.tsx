import type { Locale } from '@/core';
import { useI18n } from '../i18n/I18nProvider';

export function LanguageSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Locale | undefined;
  options: readonly Locale[];
  onChange: (locale: Locale) => void;
}) {
  const { t } = useI18n();
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value as Locale)}>
        {value === undefined && <option value="">—</option>}
        {options.map((l) => (
          <option key={l} value={l}>
            {t(`language.${l}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
