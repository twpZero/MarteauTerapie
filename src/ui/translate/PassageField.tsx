import { useId, useState } from 'react';
import type { Locale } from '@/core';
import { attachmentOf, type Translatable, type TranslatedPassage } from '@/modules/catalog';
import { fileSize, readPdf } from '../catalog/pdf';
import { newId } from '../common/ids';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import type { Draft } from './save';

const LABELS: Record<string, MessageKey> = {
  title: 'common.title',
  summary: 'common.summary',
  markdown: 'translate.text',
  url: 'editor.videoUrl',
  attachment: 'translate.document',
  html: 'gameBlock.html',
  prompt: 'editor.prompt',
  text: 'translate.choice',
  briefing: 'editor.prompt',
  hint: 'translate.hint',
};

const STATUS_CLASS = {
  missing: 'tag muted-tag',
  suggested: 'tag',
  review: 'tag',
  done: 'tag ok-tag',
};

interface Props {
  item: Translatable;
  passage: TranslatedPassage;
  original: Locale;
  target: Locale;
  draft: Draft | undefined;
  onChange: (draft: Draft | undefined) => void;
  /** Marks the saved translation as checked against the original as it is now. */
  onConfirm: () => void;
}

/** One passage: the original on the left, its translation on the right. */
export function PassageField({
  item,
  passage: p,
  original,
  target,
  draft,
  onChange,
  onConfirm,
}: Props) {
  const { t } = useI18n();
  const hint = useId();
  const saved = p.translation?.text ?? '';
  const value = draft?.text ?? saved;
  const leaf = p.key.slice(p.key.lastIndexOf('/') + 1);
  const label = t(LABELS[leaf] ?? 'translate.text');
  // The original this person is reading, even if it changes before they save
  const from = draft?.from ?? p.now;
  const media = p.kind === 'url' || p.kind === 'pdf' || p.kind === 'html';
  const excerpt = p.text.replace(/\s+/g, ' ').slice(0, 60);
  const field = {
    value,
    lang: target,
    'aria-label': media ? label : t('translate.field', { label, text: excerpt }),
    'aria-describedby': media ? hint : undefined,
    // Back to what is saved: nothing to save any more
    onChange: (e: { target: { value: string } }) =>
      onChange(e.target.value === saved ? undefined : { text: e.target.value, from }),
  };
  const rows = Math.min(16, Math.max(2, Math.ceil(p.text.length / 60) + p.text.split('\n').length));

  return (
    <div className="passage">
      <div className="passage__side">
        <p className="passage__label">
          <span>{label}</span>
          <span className={draft ? 'tag target-tag' : STATUS_CLASS[p.status]}>
            {media && !p.translation && !draft
              ? t('translate.status.same')
              : t(draft ? 'translate.status.unsaved' : `translate.status.${p.status}`)}
          </span>
        </p>
        {p.kind === 'pdf' ? (
          <DocumentName id={p.text} />
        ) : p.kind === 'html' ? (
          <pre className="passage__original passage__code">{p.text.slice(0, 2000)}</pre>
        ) : (
          <p className="passage__original" lang={media ? undefined : original}>
            {p.text}
          </p>
        )}
      </div>
      <div className="passage__side">
        {p.kind === 'pdf' ? (
          <DocumentField
            item={item}
            value={value}
            draft={draft}
            saved={saved}
            onChange={onChange}
          />
        ) : p.kind === 'line' || p.kind === 'url' ? (
          <input
            {...field}
            type={p.kind === 'url' ? 'url' : 'text'}
            pattern={p.kind === 'url' ? 'https://.*' : undefined}
            maxLength={p.max}
          />
        ) : (
          <textarea
            {...field}
            rows={p.kind === 'html' ? 6 : rows}
            maxLength={p.kind === 'html' ? undefined : p.max}
            spellCheck={p.kind !== 'html'}
          />
        )}
        {media && (
          <p id={hint} className="hint">
            {t('translate.mediaHint')}
          </p>
        )}
        {!draft && (p.status === 'review' || p.status === 'suggested') && (
          <p className="inline">
            <button
              type="button"
              className="secondary"
              onClick={onConfirm}
              aria-label={t('translate.confirmFor', { text: excerpt })}
            >
              {t(p.status === 'review' ? 'translate.stillRight' : 'translate.accept')}
            </button>
            {p.status === 'review' && <span className="hint">{t('translate.reviewHint')}</span>}
          </p>
        )}
        {!value && !media && (
          <p>
            <button
              type="button"
              className="link"
              onClick={() => onChange({ text: p.text, from })}
              aria-label={t('translate.copyFor', { text: excerpt })}
            >
              {t('translate.copy')}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function DocumentName({ id, file }: { id: string; file?: Draft['file'] }) {
  const { locale } = useI18n();
  const { tenantId } = useOrg();
  const known = useRuntimeState((r) => attachmentOf(r.state, tenantId, id));
  const shown = file ?? known;
  return (
    <p className="passage__original">
      {shown ? `${shown.name} · ${fileSize(shown.size, locale)}` : '—'}
    </p>
  );
}

function DocumentField({
  item,
  value,
  saved,
  draft,
  onChange,
}: {
  item: Translatable;
  value: string;
  saved: string;
  draft: Draft | undefined;
  onChange: (draft: Draft | undefined) => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState<string>();
  const choose = async (file: File | undefined) => {
    if (!file) return;
    const read = await readPdf(file);
    if (typeof read === 'string') {
      setError(t(read === 'too-large' ? 'pdf.tooLarge' : 'pdf.notPdf', { name: file.name }));
      return;
    }
    setError(undefined);
    onChange({ text: newId('file'), file: read });
  };
  return (
    <>
      {value && <DocumentName id={value} file={draft?.file} />}
      <p className="inline">
        <label className="button secondary file-button">
          {t('translate.choosePdf')}
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="visually-hidden"
            aria-label={`${t('translate.choosePdf')}: ${item.title}`}
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            className="secondary"
            onClick={() => onChange(saved ? { text: '' } : undefined)}
          >
            {t('common.remove')}
          </button>
        )}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
