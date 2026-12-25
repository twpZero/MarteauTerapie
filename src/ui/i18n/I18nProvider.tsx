import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { catalogs, type Locale, type MessageKey } from './messages';

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

/** Keys that have `_one` / `_other` variants, used with `tn`. */
type PluralBase = MessageKey extends infer K ? (K extends `${infer B}_other` ? B : never) : never;

interface I18n {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Translate;
  /** Plural-aware translation: picks `<key>_one` or `<key>_other` for `count`. */
  tn: (key: PluralBase, count: number, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function detectLocale(languages: readonly string[] = navigator.languages): Locale {
  return languages.some((l) => l.toLowerCase().startsWith('fr')) ? 'fr' : 'en';
}

export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(initial ?? detectLocale());
  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const t = useCallback<Translate>(
    (key, params = {}) =>
      catalogs[locale][key].replace(/\{(\w+)\}/g, (_, p: string) => String(params[p] ?? `{${p}}`)),
    [locale],
  );
  const tn = useCallback<I18n['tn']>(
    (key, count, params = {}) => {
      const form = new Intl.PluralRules(locale).select(count) === 'one' ? 'one' : 'other';
      return t(`${key}_${form}` as MessageKey, { count, ...params });
    },
    [locale, t],
  );
  const value = useMemo(() => ({ locale, setLocale, t, tn }), [locale, setLocale, t, tn]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
