import { useEffect, useMemo } from 'react';
import { attachmentOf } from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { fileSize, fromBase64 } from './pdf';

/** A lesson's PDF, shown in the page where the browser can, and always downloadable. */
export function PdfBlock({ attachment, title }: { attachment: string; title: string }) {
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const file = useRuntimeState((r) => attachmentOf(r.state, tenantId, attachment));
  // Typed as a PDF so the browser never reads it as anything else.
  const url = useMemo(
    () =>
      file
        ? URL.createObjectURL(new Blob([fromBase64(file.data)], { type: 'application/pdf' }))
        : undefined,
    [file],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  if (!file || !url) return <p className="hint">{t('pdf.missing', { title })}</p>;
  return (
    <figure className="pdf">
      <iframe src={url} title={title} />
      <figcaption>
        {title} ·{' '}
        <a href={url} download={file.name}>
          {t('pdf.download', { size: fileSize(file.size, locale) })}
        </a>
      </figcaption>
    </figure>
  );
}
