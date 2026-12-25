import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { isLocale, LOCALES, type Locale, type StateView } from '@/core';
import { gameErrors, GAME_HEIGHT, jsonBytes, MAX_CONTENT_BYTES } from './games';
import { attachmentOf, catalogOf } from './state';
import type {
  Block,
  CatalogState,
  Course,
  Exercise,
  LearningPath,
  Lesson,
  Passage,
  TranslatedText,
} from './types';

// A passage's key is its path in the item, with list entries named by their id:
// `title`, `blocks/b1/markdown`, `questions/q1/choices/c2/text`.
const part = encodeURIComponent;
const leafOf = (key: string) => key.slice(key.lastIndexOf('/') + 1);

export type Translatable = Course | LearningPath | Lesson | Exercise;

/** Everything in an item that can be said in another language, in reading order. */
export function passagesOf(item: Translatable): Passage[] {
  const all: Passage[] = [{ key: 'title', kind: 'line', text: item.title, max: 120 }];
  if ('summary' in item) {
    all.push({ key: 'summary', kind: 'text', text: item.summary, max: 1000 });
  }
  if ('sections' in item) {
    for (const s of item.sections) {
      all.push({ key: `sections/${part(s.id)}/title`, kind: 'line', text: s.title, max: 120 });
    }
  }
  if ('blocks' in item) {
    for (const b of item.blocks) {
      const at = `blocks/${part(b.id)}`;
      if (b.type === 'text') {
        all.push({ key: `${at}/markdown`, kind: 'markdown', text: b.markdown, max: 20000 });
        continue;
      }
      all.push({ key: `${at}/title`, kind: 'line', text: b.title ?? '', max: 120 });
      if (b.type === 'video') all.push({ key: `${at}/url`, kind: 'url', text: b.url, max: 500 });
      if (b.type === 'pdf') {
        all.push({ key: `${at}/attachment`, kind: 'pdf', text: b.attachment, max: 200 });
      }
      if (b.type === 'game') {
        all.push({ key: `${at}/html`, kind: 'html', text: b.html, max: MAX_CONTENT_BYTES });
      }
    }
  }
  if ('spec' in item) all.push(...(item.passages ?? []));
  return all.filter((p) => p.text.trim());
}

/** The passage that says what language a block is in. */
export const blockKey = (b: Block) =>
  `blocks/${part(b.id)}/${{ text: 'markdown', video: 'title', pdf: 'title', game: 'html' }[b.type]}`;

/** Media may be the same in both languages: translating them is a choice, never a gap. */
export const isOptional = (p: Passage) => p.kind === 'url' || p.kind === 'html' || p.kind === 'pdf';

/** Identifies the original text a translation was made from. */
export const fingerprint = (text: string) => bytesToHex(sha256(utf8ToBytes(text))).slice(0, 16);

/** A copy of `node` with the text at `path` replaced; unknown paths change nothing. */
function put(node: unknown, path: string[], text: string): unknown {
  const [head, ...rest] = path;
  if (head === undefined) return typeof node === 'string' ? text : node;
  if (Array.isArray(node)) {
    return node.map((x: { id?: string }) => (part(x?.id ?? '') === head ? put(x, rest, text) : x));
  }
  if (typeof node !== 'object' || node === null || !Object.hasOwn(node, head)) return node;
  const fields = node as Record<string, unknown>;
  return { ...fields, [head]: put(fields[head], rest, text) };
}

/** The item with these texts in place of its own; only its passages can change. */
export function applyTexts<T extends Translatable>(item: T, texts: Record<string, string>): T {
  let next: Translatable = item;
  for (const { key } of passagesOf(item)) {
    const text = texts[key];
    if (!text) continue;
    const path = key.split('/');
    next =
      'spec' in next && key !== 'title'
        ? { ...next, spec: put(next.spec, path, text) }
        : (put(next, path, text) as Translatable);
  }
  return next as T;
}

// ---- payloads ---------------------------------------------------------------

/** Most passages in one save. */
export const MAX_PASSAGES = 500;

/** Only the passages that change. An empty text removes the translation. */
export interface TranslationPayload {
  locale: Locale;
  texts: Record<string, { text: string; from: string; suggested?: boolean }>;
}

export const localeErrors = (p: unknown): string[] =>
  isLocale((p as { locale?: unknown }).locale) ? [] : ['unknown language'];

export function translationErrors(p: unknown): string[] {
  const { texts } = p as { texts?: unknown };
  if (typeof texts !== 'object' || texts === null || Array.isArray(texts)) {
    return [...localeErrors(p), 'texts must be an object'];
  }
  const entries = Object.entries(texts as Record<string, Partial<TranslatedText> | null>);
  if (entries.length === 0 || entries.length > MAX_PASSAGES) {
    return [`a translation has 1 to ${MAX_PASSAGES} passages`];
  }
  if (jsonBytes(texts) > MAX_CONTENT_BYTES) {
    return [`a translation is at most ${MAX_CONTENT_BYTES / 1000} KB at a time`];
  }
  return [
    ...localeErrors(p),
    ...entries.flatMap(([key, v]) => {
      if (key.length > 500) return ['a passage key is too long'];
      if (typeof v?.text !== 'string') return [`${key} needs a text`];
      if (typeof v.from !== 'string' || !/^[0-9a-f]{16}$/.test(v.from)) {
        return [`${key} must say which original it translates`];
      }
      if (v.suggested !== undefined && typeof v.suggested !== 'boolean') {
        return [`${key}: suggested must be true or false`];
      }
      if (!v.text) return [];
      const leaf = leafOf(key);
      if (leaf === 'html') return gameErrors(v.text, GAME_HEIGHT.initial, key);
      if (leaf === 'url' && !/^https:\/\/\S{1,500}$/.test(v.text)) {
        return [`${key} must be an https URL`];
      }
      return v.text.length > 20000 ? [`${key} is too long`] : [];
    }),
  ];
}

/** Texts fit where they go, and documents belong to the lesson they are shown in. */
export function translationFits(
  state: StateView,
  tenant: string,
  item: Translatable,
  texts: TranslationPayload['texts'],
): boolean {
  const passages = new Map(passagesOf(item).map((p) => [p.key, p]));
  return Object.entries(texts).every(([key, { text }]) => {
    const p = passages.get(key);
    if (!text) return true;
    if (leafOf(key) === 'attachment') {
      return attachmentOf(state, tenant, text)?.lesson === item.id;
    }
    return !p || p.kind === 'html' || text.length <= p.max;
  });
}

// ---- reading ----------------------------------------------------------------

export function itemOf(s: CatalogState, id: string): Translatable | undefined {
  return s.courses[id] ?? s.lessons[id] ?? s.exercises[id] ?? s.paths[id];
}

/** Written in another language than `locale`, with a published version in it. */
export const isPublishedIn = (x: Course | LearningPath, locale: Locale): boolean =>
  !!x.language && x.language !== locale && !!x.languages?.includes(locale);

/** The language a reader of `locale` gets; unknown for content that never said its own. */
export const shownLanguage = (x: Course | LearningPath, locale: Locale): Locale | undefined =>
  isPublishedIn(x, locale) ? locale : x.language;

/** Languages a course or path can be read in, its own first. */
export const languagesOf = (x: Course | LearningPath): Locale[] =>
  x.language ? [x.language, ...LOCALES.filter((l) => isPublishedIn(x, l))] : [];

type Texts = Record<string, TranslatedText>;
const textsOf = (s: CatalogState, id: string, locale: Locale): Texts | undefined =>
  s.translations?.[id]?.[locale];

const translated = new WeakMap<Translatable, Map<Texts, Translatable>>();

/** The item in `locale`, passage by passage; what isn't checked yet stays in the original. */
function itemIn<T extends Translatable>(s: CatalogState, item: T, locale: Locale): T {
  const texts = textsOf(s, item.id, locale);
  if (!texts) return item;
  const known = translated.get(item)?.get(texts);
  if (known) return known as T;
  const checked = Object.entries(texts).filter(([, v]) => !v.suggested);
  const result = applyTexts(item, Object.fromEntries(checked.map(([k, v]) => [k, v.text])));
  // One entry per item is enough: older texts are never read again.
  translated.set(item, new Map([[texts, result]]));
  return result;
}

const views = new WeakMap<CatalogState, Partial<Record<Locale, CatalogState>>>();

function buildView(s: CatalogState, locale: Locale, preview?: string): CatalogState {
  const inLocale = (x: Course | LearningPath | undefined) =>
    !!x && (isPublishedIn(x, locale) || (x.id === preview && x.language !== locale));
  const map = <T extends Translatable>(items: Record<string, T>, on: (x: T) => boolean) =>
    Object.fromEntries(
      Object.entries(items).map(([id, x]) => [id, on(x) ? itemIn(s, x, locale) : x]),
    );
  const lessonOn = (l: Lesson | undefined) => !!l && inLocale(s.courses[l.course]);
  return {
    ...s,
    courses: map(s.courses, inLocale),
    paths: map(s.paths, inLocale),
    lessons: map(s.lessons, lessonOn),
    exercises: map(s.exercises, (x) => lessonOn(s.lessons[x.lesson])),
  };
}

/**
 * The catalog as a reader of `locale` sees it: published translations in place of the
 * originals. Same ids, same progress. `preview` also translates one course or path that
 * isn't published in that language, for its authors.
 */
export function catalogIn(state: StateView, locale: Locale, preview?: string): CatalogState {
  const s = catalogOf(state);
  if (!s.translations || Object.keys(s.translations).length === 0) return s;
  if (preview !== undefined) return buildView(s, locale, preview);
  const known = views.get(s) ?? {};
  const view = known[locale] ?? buildView(s, locale);
  views.set(s, { ...known, [locale]: view });
  return view;
}

// ---- where a translation stands -----------------------------------------------

/** `review`: the original changed since. `suggested`: nobody checked it yet. */
export type PassageStatus = 'missing' | 'suggested' | 'review' | 'done';

export interface TranslatedPassage extends Passage {
  /** Fingerprint of the original as it is now. */
  now: string;
  status: PassageStatus;
  translation?: TranslatedText;
}

export function translationOf(
  state: StateView,
  item: Translatable,
  locale: Locale,
): TranslatedPassage[] {
  const texts = textsOf(catalogOf(state), item.id, locale) ?? {};
  return passagesOf(item).map((p) => {
    const now = fingerprint(p.text);
    const translation = Object.hasOwn(texts, p.key) ? texts[p.key] : undefined;
    if (!translation) return { ...p, now, status: isOptional(p) ? 'done' : 'missing' };
    const status = translation.suggested
      ? 'suggested'
      : translation.from === now
        ? 'done'
        : 'review';
    return { ...p, now, status, translation };
  });
}

/** A course with its lessons and exercises, or a path alone, in reading order. */
export function itemsToTranslate(state: StateView, id: string): Translatable[] {
  const s = catalogOf(state);
  const course = s.courses[id];
  if (!course) return s.paths[id] ? [s.paths[id]] : [];
  return [
    course,
    ...course.lessons.flatMap((l) => {
      const lesson = s.lessons[l];
      if (!lesson) return [];
      return [lesson, ...lesson.exercises.flatMap((x) => s.exercises[x] ?? [])];
    }),
  ];
}

export interface TranslationCount {
  total: number;
  done: number;
}

/** Passages to translate, and those done. Media left as in the original don't count. */
export const countPassages = (passages: TranslatedPassage[]): TranslationCount => {
  const counted = passages.filter((p) => p.translation || !isOptional(p));
  return { total: counted.length, done: counted.filter((p) => p.status === 'done').length };
};

export const countTranslation = (state: StateView, id: string, locale: Locale) =>
  countPassages(itemsToTranslate(state, id).flatMap((x) => translationOf(state, x, locale)));

/** Published versions of what this person owns that miss passages or fell behind. */
export function translationsToFinish(state: StateView, tenant: string, user: string) {
  const s = catalogOf(state);
  return [...Object.values(s.courses), ...Object.values(s.paths)]
    .filter((x) => x.tenant === tenant && x.owner === user && !x.archived && x.published)
    .flatMap((x) =>
      languagesOf(x)
        .slice(1)
        .flatMap((locale) => {
          const { total, done } = countTranslation(state, x.id, locale);
          return total > done ? [{ item: x, locale, left: total - done }] : [];
        }),
    );
}
