import type { EventDraft, Locale } from '@/core';
import {
  catalogDrafts as c,
  jsonBytes,
  MAX_CONTENT_BYTES,
  MAX_PASSAGES,
  type Translatable,
  type TranslatedPassage,
  type TranslationPayload,
} from '@/modules/catalog';
import type { PdfFile } from '../catalog/pdf';

/** A translation being written. */
export interface Draft {
  text: string;
  /** Proposed, not checked yet. */
  suggested?: boolean;
  /** Fingerprint of the original it was made from, when it isn't the current one. */
  from?: string;
  /** A document chosen for the passage: `text` is the id it will get. */
  file?: PdfFile;
}
/** item id -> passage key -> draft */
export type Drafts = Record<string, Record<string, Draft>>;

const kindOf = (item: Translatable) =>
  'blocks' in item
    ? 'lesson'
    : 'spec' in item
      ? 'exercise'
      : 'sections' in item
        ? 'path'
        : 'course';

/** The events that save these drafts: documents first, then texts in pieces that sync. */
export function translationEvents(
  user: string,
  tenant: string,
  locale: Locale,
  rows: { item: Translatable; passages: TranslatedPassage[] }[],
  drafts: Drafts,
): EventDraft[] {
  const events: EventDraft[] = [];
  for (const { item, passages } of rows) {
    const mine = drafts[item.id] ?? {};
    let texts: TranslationPayload['texts'] = {};
    const flush = () => {
      if (Object.keys(texts).length === 0) return;
      events.push(
        c.saveTranslation(user, tenant, { kind: kindOf(item), id: item.id }, { locale, texts }),
      );
      texts = {};
    };
    for (const p of passages) {
      const draft = mine[p.key];
      if (!draft) continue;
      if (draft.file) {
        events.push(c.addAttachment(user, tenant, draft.text, { lesson: item.id, ...draft.file }));
      }
      const entry = {
        text: draft.text.trim(),
        from: draft.from ?? p.now,
        ...(draft.suggested ? { suggested: true } : {}),
      };
      const full = Object.keys(texts).length === MAX_PASSAGES;
      if (full || jsonBytes({ ...texts, [p.key]: entry }) > MAX_CONTENT_BYTES) flush();
      texts[p.key] = entry;
    }
    flush();
  }
  return events;
}
