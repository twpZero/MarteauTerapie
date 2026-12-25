import { useSearchParams } from 'react-router-dom';
import { isLocale, type Locale, type StateView } from '@/core';
import {
  CATALOG,
  catalogIn,
  catalogOf,
  isPublishedIn,
  itemOf,
  languagesOf,
  type Translatable,
} from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/** The same state, with the catalog in `locale` where it is published in it. */
export const readerState = (state: StateView, locale: Locale, preview?: string): StateView => ({
  get: <S>(name: string) =>
    name === CATALOG ? (catalogIn(state, locale, preview) as S) : state.get<S>(name),
  progress: (req, subject) => state.progress(req, subject),
});

/**
 * Like `useRuntimeState`, for pages that show content to a reader. Not for forms that save
 * content (they would save the translation over the original), nor official documents.
 */
export function useReaderState<T>(select: (reader: { state: StateView }) => T): T {
  const { locale } = useI18n();
  return useRuntimeState((r) => select({ state: readerState(r.state, locale) }));
}

export interface Reading {
  /** The state to show the page from. */
  state: StateView;
  /** Language shown, unknown for content that never said its own. */
  shown?: Locale;
  original?: Locale;
  /** Other language of the interface it can also be read in. */
  other?: Locale;
  /** An author looking at a version nobody else sees yet. */
  preview: boolean;
  /** Keeps the chosen language from page to page. */
  search: string;
  /** Language of one passage: the original's where the translation lacks it. */
  langOf: (item: Translatable, key: string) => Locale | undefined;
}

/**
 * In which language to read a course or path: the interface's, unless the address asks for
 * another (`?in=en`). Authors can also ask for a version that isn't published yet.
 */
export function useReading(id: string, editable: (state: StateView) => boolean): Reading {
  const { locale } = useI18n();
  const [params] = useSearchParams();
  const asked = params.get('in');
  return useRuntimeState((r) => {
    const s = catalogOf(r.state);
    const x = s.courses[id] ?? s.paths[id];
    const original = x?.language;
    const allowed =
      !!x &&
      isLocale(asked) &&
      (languagesOf(x).includes(asked) || (!!original && editable(r.state)));
    const wanted = allowed ? (asked as Locale) : locale;
    const published = !!x && isPublishedIn(x, wanted);
    const preview = allowed && !published && wanted !== original;
    const shown = published || preview ? wanted : original;
    const other = x && languagesOf(x).find((l) => l !== shown);
    return {
      state: readerState(r.state, wanted, preview ? id : undefined),
      ...(shown ? { shown } : {}),
      ...(original ? { original } : {}),
      ...(other ? { other } : {}),
      preview,
      search: allowed ? `?in=${wanted}` : '',
      langOf: (item, key) => {
        const text = shown && s.translations?.[item.id]?.[shown]?.[key];
        return shown !== original && !(text && !text.suggested) ? original : shown;
      },
    };
  });
}

/** Language of the title of a card or a link, when it isn't the interface's. */
export function useTitleLanguage(id: string): Locale | undefined {
  const { locale } = useI18n();
  return useRuntimeState((r) => {
    const s = catalogOf(r.state);
    const x = itemOf(s, id);
    if (!x || !('language' in x) || !x.language) return undefined;
    const title = s.translations?.[id]?.[locale]?.title;
    return isPublishedIn(x, locale) && title && !title.suggested ? locale : x.language;
  });
}
