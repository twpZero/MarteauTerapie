import { useState } from 'react';
import type { Locale } from '@/core';
import { downloadText, fileSlug } from '../common/csv';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { useOrg } from '../session/RequireOrg';
import { translationEvents } from './save';
import {
  fromXliff,
  MAX_XLIFF_BYTES,
  toXliff,
  type Row,
  type XliffError,
  type XliffImport,
} from './xliff';

const ERRORS: Record<XliffError, MessageKey> = {
  'too-large': 'xliff.tooLarge',
  'not-xliff': 'xliff.notXliff',
  'other-content': 'xliff.otherContent',
  'other-language': 'xliff.otherLanguage',
};

/** Hands the texts to a translator who works in another tool, and takes them back. */
export function TranslationFile({
  id,
  title,
  original,
  target,
  rows,
}: {
  id: string;
  title: string;
  original: Locale;
  target: Locale;
  rows: Row[];
}) {
  const { t, tn } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array }>();
  const [saved, setSaved] = useState<number>();
  // Read again on each change, so the summary always tells what would happen now
  const read = file && fromXliff(file.bytes, { id, from: original, to: target, rows });
  const found = typeof read === 'object' ? read : undefined;

  const save = useAction(async (result: XliffImport) => {
    for (const event of translationEvents(userId, tenantId, target, rows, result.drafts)) {
      await dispatch(event);
    }
    setFile(undefined);
    setSaved(result.count);
  });
  const choose = async (chosen: File | undefined) => {
    if (!chosen) return;
    setSaved(undefined);
    // One byte over is enough to refuse it
    const bytes = new Uint8Array(await chosen.slice(0, MAX_XLIFF_BYTES + 1).arrayBuffer());
    setFile({ name: chosen.name, bytes });
  };
  const download = () =>
    downloadText(
      `${fileSlug(title, original, target)}.xlf`,
      toXliff({
        id,
        title,
        from: original,
        to: target,
        rows,
        markdownNote: t('xliff.markdownNote'),
      }),
      'application/xliff+xml;charset=utf-8',
    );

  return (
    <details>
      <summary>{t('xliff.title')}</summary>
      <div className="stack translation-file">
        <p className="hint">{t('xliff.hint')}</p>
        <div className="inline">
          <button type="button" className="secondary" onClick={download}>
            {t('xliff.download')}
          </button>
          <label className="button secondary file-button">
            {t('xliff.choose')}
            <input
              type="file"
              accept=".xlf,.xliff,application/xliff+xml"
              className="visually-hidden"
              onChange={(e) => {
                void choose(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {typeof read === 'string' && (
          <p className="error" role="alert">
            {t(ERRORS[read], { name: file!.name, language: t(`language.${target}`) })}
          </p>
        )}
        {found && (
          <div className="stack" role="group" aria-label={file!.name}>
            <p role="status">
              <strong>{tn('xliff.count', found.count, { name: file!.name })}</strong>
            </p>
            <ul>
              {(['suggested', 'outdated', 'replaced', 'unknown', 'tooLong'] as const).map(
                (what) => found[what] > 0 && <li key={what}>{tn(`xliff.${what}`, found[what])}</li>,
              )}
            </ul>
            <div className="inline">
              {found.count > 0 && (
                <button type="button" disabled={save.pending} onClick={() => void save.run(found)}>
                  {t('xliff.import')}
                </button>
              )}
              <button type="button" className="secondary" onClick={() => setFile(undefined)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
        {saved !== undefined && <p role="status">{tn('xliff.saved', saved)}</p>}
        <ErrorText error={save.error} />
      </div>
    </details>
  );
}
