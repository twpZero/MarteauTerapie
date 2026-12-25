import type { Locale } from '@/core';
import type { Passage } from './types';

/** Translates text between two languages; adapters implement it with what the device has. */
export interface TextTranslator {
  /** `download`: works, once a language model is downloaded. */
  availability(from: Locale, to: Locale): Promise<'unavailable' | 'download' | 'ready'>;
  /** To call from a click: browsers only allow the download then. `onProgress` gets 0 to 1. */
  open(
    from: Locale,
    to: Locale,
    options: { signal: AbortSignal; onProgress: (ratio: number) => void },
  ): Promise<TranslationSession>;
}

export interface TranslationSession {
  translate(text: string): Promise<string>;
  close(): void;
}

/** For devices that can't translate. */
export const noTranslator: TextTranslator = {
  availability: async () => 'unavailable',
  open: async () => {
    throw new Error('No translator on this device');
  },
};

/** Quotes, headings, list and task markers: what comes before the words of a line. */
const MARKER = /^(\s*(?:>\s?)*\s*(?:#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+[.)]\s+)?)(.*?)(\s*)$/;
/** Must come out as it went in: code, link targets, tags, addresses, bold marks. */
const FIXED = /`+[^`]+`+|\]\([^)]*\)|<[^>]+>|https?:\/\/[^\s)>\]]+|\*\*|__/g;

const fixedParts = (text: string) => (text.match(FIXED) ?? []).sort().join('\n');

/**
 * Translates Markdown line by line. Code blocks stay as they are, and so does a line whose
 * code or links don't come out intact. Undefined when nothing could be translated.
 */
export async function translateMarkdown(
  text: string,
  translate: (text: string) => Promise<string>,
): Promise<string | undefined> {
  let failed = false;
  const words = async (original: string): Promise<string> => {
    // Nothing to say in another language: a rule, a number, code alone
    if (!/\p{L}/u.test(original.replace(FIXED, ''))) return original;
    const result = (await translate(original)).replace(/\s*\n\s*/g, ' ').trim();
    if (result && fixedParts(result) === fixedParts(original)) return result;
    failed = true;
    return original;
  };
  const out: string[] = [];
  let fence: string | undefined;
  for (const line of text.split('\n')) {
    const mark = /^\s*(?:>\s?)*(?:[-*+]\s+|\d+[.)]\s+)?(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      // A closing fence is at least as long as the opening one, with nothing after it
      if (mark?.[1]!.startsWith(fence) && !mark[2]!.trim()) fence = undefined;
      out.push(line);
      continue;
    }
    if (mark && !(mark[1]!.startsWith('`') && mark[2]!.includes('`'))) {
      fence = mark[1];
      out.push(line);
      continue;
    }
    const [, before = '', middle = '', after = ''] = MARKER.exec(line) ?? [];
    // Indented code; deeper list entries have a marker
    if (/^(?: {4}|\t)\s*$/.test(before)) {
      out.push(line);
    } else if (middle.startsWith('|')) {
      const cells: string[] = [];
      for (const cell of middle.split(/(?<!\\)\|/)) {
        const [, left = '', inside = '', right = ''] = /^(\s*)(.*?)(\s*)$/.exec(cell) ?? [];
        cells.push(left + (await words(inside)) + right);
      }
      out.push(before + cells.join('|') + after);
    } else {
      out.push(before + (await words(middle)) + after);
    }
  }
  const result = out.join('\n');
  return failed && result === text ? undefined : result;
}

/** A proposal for the passage, or undefined when it is better left to a person. */
export async function suggestText(
  passage: Passage,
  session: TranslationSession,
): Promise<string | undefined> {
  if (passage.kind === 'url' || passage.kind === 'html' || passage.kind === 'pdf') return undefined;
  const text = await translateMarkdown(passage.text, (x) => session.translate(x));
  return text && text.trim().length <= passage.max ? text : undefined;
}
