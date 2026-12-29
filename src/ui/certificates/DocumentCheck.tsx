import { issuerOf } from '@/modules/credentials';
import {
  inForce,
  unproven,
  type Certificate,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { QrCode } from '../common/QrCode';
import { useIssuerSetup } from '../credentials/IssuerSection';
import { downloadJson } from '../credentials/proofs';
import { fileSlug } from '../common/csv';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useTimeRights } from '../time/parts';

const checkLink = (token: string) =>
  `${window.location.origin}${window.location.pathname}#/verify?d=${token}`;

/** The code anyone can scan to check the printed document, once the organisation signed it. */
export function CheckCode({ certificate }: { certificate: CertificatePayload | Certificate }) {
  const { t } = useI18n();
  if (!('id' in certificate) || !certificate.proof || !inForce(certificate)) return null;
  const link = checkLink(certificate.proof.token);
  return (
    <div className="certificate__check">
      <QrCode value={link} label={t('verify.qr')} light />
      <p className="certificate__small">
        {t('verify.scan')}
        <a className="no-print" href={link} target="_blank" rel="noreferrer">
          {t('verify.open')}
        </a>
      </p>
    </div>
  );
}

/**
 * For those who sign: turns checkable documents on, in one click. The organisation's key is
 * made on this device, which then signs every certificate, past ones included.
 */
export function CheckSetup() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const rights = useTimeRights();
  const wanted = useRuntimeState(
    (r) => !issuerOf(r.state, tenantId) && unproven(r.state, tenantId).length > 0,
  );
  const setUp = useIssuerSetup(tenantId, userId);
  if (!rights.certifies || !wanted) return null;
  return (
    <div className="card stack">
      <p>{t('verify.setUpHint')}</p>
      <p>
        <button
          type="button"
          className="secondary"
          disabled={setUp.pending}
          onClick={() => void setUp.run()}
        >
          {t('verify.setUp')}
        </button>
      </p>
      <ErrorText error={setUp.error} />
    </div>
  );
}

/** The document as an Open Badges credential, to keep or put in a skills wallet. */
export function CredentialDownload({
  certificate,
  title,
}: {
  certificate: Certificate;
  title: string;
}) {
  const { t } = useI18n();
  const { proof } = certificate;
  if (!proof || !inForce(certificate)) return null;
  return (
    <button
      type="button"
      className="secondary"
      onClick={() => downloadJson(`${fileSlug(title)}.json`, proof.credential)}
    >
      {t('verify.download')}
    </button>
  );
}
