import { useSearchParams } from 'react-router-dom';
import type { Certificate, CertificatePayload } from '@/modules/timekeeping';
import { useI18n } from '../i18n/I18nProvider';
import { AttestationDocument } from './AttestationDocument';
import { SheetFacts, SheetFoot, SheetIntro, SheetVoid } from './sheet';

interface DocumentProps {
  learner: string;
  /** The training as printed */
  action: string;
  certificate: CertificatePayload | Certificate;
}

/**
 * A certificate of completion as printed, laid out like the French ministry's model
 * (certificat de réalisation). It shows a signed certificate, or a draft before signing.
 */
export function CertificateDocument({ learner, action, certificate }: DocumentProps) {
  const { t } = useI18n();
  return (
    <article className="certificate" aria-label={t('time.certificateTitle')}>
      <SheetVoid certificate={certificate} />
      <h1>{t('time.certificateTitle')}</h1>
      <p className="certificate__subtitle">{t('time.certificateSubtitle')}</p>
      <SheetIntro certificate={certificate} />
      <SheetFacts learner={learner} action={action} certificate={certificate} official />
      <p className="certificate__small">{t('time.cert.howCounted')}</p>
      <p className="certificate__small">{t('time.cert.keepEvidence')}</p>
      <SheetFoot certificate={certificate} />
    </article>
  );
}

const SHOWN = ['both', 'certificate', 'attestation'] as const;
type Shown = (typeof SHOWN)[number];

/** Which documents to show and print: both, or one of them (`?show=`). */
export function useShownDocuments(): [Shown, (shown: Shown) => void] {
  const [params, setParams] = useSearchParams();
  const shown = SHOWN.find((s) => s === params.get('show')) ?? 'both';
  const set = (next: Shown) =>
    setParams(
      (old) => {
        const q = new URLSearchParams(old);
        if (next === 'both') q.delete('show');
        else q.set('show', next);
        return q;
      },
      { replace: true },
    );
  return [shown, set];
}

export function ShownPicker({ shown, onChange }: { shown: Shown; onChange: (s: Shown) => void }) {
  const { t } = useI18n();
  return (
    <label className="no-print">
      {t('attest.show')}
      <select value={shown} onChange={(e) => onChange(e.target.value as Shown)}>
        {SHOWN.map((s) => (
          <option key={s} value={s}>
            {t(`attest.show.${s}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The certificate and its attestation. Those signed before attestations existed have none. */
export function CertificateDocuments({ shown, ...props }: DocumentProps & { shown: Shown }) {
  const { results } = props.certificate;
  return (
    <>
      {(shown !== 'attestation' || !results) && <CertificateDocument {...props} />}
      {results && shown !== 'certificate' && <AttestationDocument {...props} results={results} />}
    </>
  );
}
