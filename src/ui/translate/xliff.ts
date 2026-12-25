import type { Locale } from '@/core';
import {
  fingerprint,
  isOptional,
  type Translatable,
  type TranslatedPassage,
} from '@/modules/catalog';
import type { Draft, Drafts } from './save';

// XLIFF 1.2, the exchange format translation tools read best.
// https://docs.oasis-open.org/xliff/v1.2/os/xliff-core.html

export interface Row {
  item: Translatable;
  passages: TranslatedPassage[];
}

export const MAX_XLIFF_BYTES = 5_000_000;

/** What XML can hold, with the line ends it gives back. */
const clean = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    // Half of a character
    .replace(/\p{Surrogate}/gu, '');

const escape = (text: string) =>
  clean(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const unitId = (item: Translatable, p: TranslatedPassage) =>
  `${encodeURIComponent(item.id)}/${p.key}`;

const STATE = { done: 'final', suggested: 'needs-review-translation', review: 'needs-translation' };

/** The texts of a course or path, for a translator: games and PDFs are left out. */
export function toXliff(options: {
  id: string;
  title: string;
  from: Locale;
  to: Locale;
  rows: Row[];
  /** Said on each Markdown text. */
  markdownNote: string;
}): string {
  const { id, title, from, to, rows, markdownNote } = options;
  const unit = (item: Translatable, p: TranslatedPassage) => {
    const state = p.status === 'missing' ? undefined : STATE[p.status];
    return [
      `<trans-unit id="${escape(unitId(item, p))}" maxwidth="${p.max}" size-unit="char"` +
        `${state === 'final' ? ' approved="yes"' : ''} xml:space="preserve">`,
      `<source>${escape(p.text)}</source>`,
      ...(p.translation && state
        ? [`<target state="${state}">${escape(p.translation.text)}</target>`]
        : []),
      ...(p.kind === 'markdown' ? [`<note>${escape(markdownNote)}</note>`] : []),
      '</trans-unit>',
    ].join('\n');
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2">',
    `<file original="${escape(id)}" source-language="${from}" target-language="${to}" datatype="plaintext">`,
    `<header><note>${escape(title)}</note></header>`,
    '<body>',
    ...rows.flatMap(({ item, passages }) => {
      const units = passages.filter((p) => !isOptional(p));
      if (units.length === 0) return [];
      return [
        `<group id="${escape(encodeURIComponent(item.id))}" resname="${escape(item.title)}">`,
        ...units.map((p) => unit(item, p)),
        '</group>',
      ];
    }),
    '</body>',
    '</file>',
    '</xliff>',
    '',
  ].join('\n');
}

export type XliffError = 'too-large' | 'not-xliff' | 'other-content' | 'other-language';

export interface XliffImport {
  drafts: Drafts;
  /** Passages to save. */
  count: number;
  /** Among them: marked as still to check in the file. */
  suggested: number;
  /** Among them: the original changed since the file was made. */
  outdated: number;
  /** Among them: another translation is there already. */
  replaced: number;
  /** Not in this course any more. */
  unknown: number;
  /** Longer than the passage allows. */
  tooLong: number;
}

/** Tools save in UTF-8, or in UTF-16 with a byte order mark. */
function decode(bytes: Uint8Array): string {
  const mark = `${bytes[0]},${bytes[1]}`;
  const encoding = { '255,254': 'utf-16le', '254,255': 'utf-16be' }[mark] ?? 'utf-8';
  return new TextDecoder(encoding).decode(bytes);
}

const child = (parent: Element, name: string) =>
  [...parent.children].find((x) => x.localName === name);
const sameLanguage = (tag: string | null, locale: Locale) =>
  tag?.toLowerCase().split(/[-_]/)[0] === locale;

/** Reads a file made by `toXliff` and filled in by a translation tool. Saves nothing. */
export function fromXliff(
  bytes: Uint8Array,
  expected: { id: string; from: Locale; to: Locale; rows: Row[] },
): XliffImport | XliffError {
  if (bytes.byteLength > MAX_XLIFF_BYTES) return 'too-large';
  const text = decode(bytes);
  // No tool needs entities of its own here, and they can make a small file huge
  if (/<!(?:DOCTYPE|ENTITY)/i.test(text)) return 'not-xliff';
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;
  if (
    doc.getElementsByTagName('parsererror').length > 0 ||
    root.localName !== 'xliff' ||
    !root.getAttribute('version')?.startsWith('1.')
  ) {
    return 'not-xliff';
  }
  const files = [...root.children].filter(
    (x) => x.localName === 'file' && x.getAttribute('original') === expected.id,
  );
  if (files.length === 0) return 'other-content';
  if (
    files.some(
      (x) =>
        !sameLanguage(x.getAttribute('source-language'), expected.from) ||
        !sameLanguage(x.getAttribute('target-language'), expected.to),
    )
  ) {
    return 'other-language';
  }

  const passages = new Map(
    expected.rows.flatMap(({ item, passages }) =>
      passages.filter((p) => !isOptional(p)).map((p) => [unitId(item, p), { item, p }] as const),
    ),
  );
  const result: XliffImport = {
    drafts: {},
    count: 0,
    suggested: 0,
    outdated: 0,
    replaced: 0,
    unknown: 0,
    tooLong: 0,
  };
  for (const unit of files.flatMap((x) => [...x.getElementsByTagNameNS('*', 'trans-unit')])) {
    const target = child(unit, 'target');
    const translated = clean(target?.textContent ?? '').trim();
    if (!target || !translated) continue;
    const source = clean(child(unit, 'source')?.textContent ?? '');
    const state = target.getAttribute('state') ?? '';
    // Some tools put the original in what nobody translated yet
    if ((state === 'new' || state === 'needs-translation') && translated === source.trim())
      continue;
    const found = passages.get(unit.getAttribute('id') ?? '');
    if (!found) {
      result.unknown++;
      continue;
    }
    const { item, p } = found;
    const suggested =
      state === 'new' || state.startsWith('needs-') || unit.getAttribute('approved') === 'no';
    const from = source.trim() === clean(p.text).trim() ? p.now : fingerprint(source);
    const saved = p.translation;
    if (saved && clean(saved.text).trim() === translated) {
      // The same text: news only if it says someone checked it
      if (suggested || (!saved.suggested && saved.from === from)) continue;
    }
    if (translated.length > p.max) {
      result.tooLong++;
      continue;
    }
    const draft: Draft = { text: translated, from, ...(suggested ? { suggested } : {}) };
    result.drafts[item.id] = { ...result.drafts[item.id], [p.key]: draft };
    result.count++;
    if (suggested) result.suggested++;
    if (from !== p.now) result.outdated++;
    if (saved && clean(saved.text).trim() !== translated) result.replaced++;
  }
  return result;
}
