import { Link } from 'react-router-dom';
import {
  certificateReference,
  timekeepingOf,
  validUntil,
  type Certificate,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { decimalHours, longDay } from '../time/period';
import { CheckCode } from './DocumentCheck';

/** Parts both printed documents share: the certificate of completion and the attestation. */
type Signable = CertificatePayload | Certificate;

const BLANK = '……………';
const signedOf = (c: Signable): Certificate | undefined => ('id' in c ? c : undefined);

/** Months of an apprenticeship: the model counts it in months rather than hours. */
const monthsBetween = (from: string, to: string) =>
  Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000 / 30.44));

/** The provider as it was when signed, or as it is now. */
function useProvider(c: Signable) {
  const { tenantId } = useOrg();
  const current = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  return c.provider ?? current;
}

/** Struck out: cancelled, or corrected by another. */
export function SheetVoid({ certificate }: { certificate: Signable }) {
  const { t, locale } = useI18n();
  const signed = signedOf(certificate);
  return (
    <>
      {signed?.revoked && (
        <p className="certificate__void" role="note">
          {t('certs.voidOn', {
            date: longDay(locale, signed.revoked.at),
            reason: signed.revoked.reason,
          })}
        </p>
      )}
      {signed?.replacedBy && (
        <p className="certificate__void" role="note">
          {t('certs.replacedBy')}{' '}
          <Link to={`/certificates/${signed.replacedBy}`}>
            {certificateReference(signed.replacedBy)}
          </Link>
        </p>
      )}
    </>
  );
}

/** Who signs, and for which provider. */
export function SheetIntro({ certificate }: { certificate: Signable }) {
  const { t } = useI18n();
  const { tenant } = useOrg();
  const provider = useProvider(certificate);
  return (
    <p>
      {t('time.cert.undersigned', {
        signatory: provider.signatory ?? BLANK,
        role: provider.signatoryRole ?? BLANK,
        provider: provider.name ?? tenant.name,
      })}
    </p>
  );
}

/** Who followed what, when, for how long and how. */
export function SheetFacts({
  learner,
  action,
  certificate,
  official: full,
}: {
  learner: string;
  action: string;
  certificate: Signable;
  /** Employer and nature of the action, which the ministry's model asks for */
  official?: boolean;
}) {
  const { t, locale } = useI18n();
  const official = useOfficialName();
  const nature = certificate.nature ?? 'training';
  const until = validUntil(certificate);
  return (
    <dl className="certificate__facts">
      <dt>{t('time.cert.attests')}</dt>
      <dd>{signedOf(certificate)?.learnerName ?? official(learner)}</dd>
      {full && (
        <>
          <dt>{t('time.cert.employer')}</dt>
          <dd>{certificate.employer || BLANK}</dd>
        </>
      )}
      <dt>{t('time.cert.action')}</dt>
      <dd>{action || BLANK}</dd>
      {full && (
        <>
          <dt>{t('time.cert.nature')}</dt>
          <dd>{t(`certs.nature.${nature}`)}</dd>
        </>
      )}
      <dt>{t('time.cert.period')}</dt>
      <dd>
        {t('time.cert.fromTo', {
          from: longDay(locale, certificate.from),
          to: longDay(locale, certificate.to),
        })}
      </dd>
      {certificate.left && (
        <>
          <dt>{t('time.cert.left')}</dt>
          <dd>{t('time.cert.leftOn', { date: longDay(locale, certificate.left) })}</dd>
        </>
      )}
      <dt>{t('time.cert.duration')}</dt>
      <dd>
        {nature === 'apprenticeship'
          ? t('certs.months', { n: monthsBetween(certificate.from, certificate.to) })
          : t('time.cert.hours', {
              hours: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
                decimalHours(certificate.minutes),
              ),
            })}
      </dd>
      <dt>{t('time.cert.modality')}</dt>
      <dd>{t(`time.modality.${certificate.modality}`)}</dd>
      {/* The ministry's model has no such lines: they go on the attestation */}
      {!full && certificate.certification && (
        <>
          <dt>{t('certs.preparesFor')}</dt>
          <dd>{certificate.certification}</dd>
        </>
      )}
      {!full && until && (
        <>
          <dt>{t('renewal.until')}</dt>
          <dd>{longDay(locale, until)}</dd>
        </>
      )}
    </dl>
  );
}

/** The provider's numbers, place and date, and the signature. */
export function SheetFoot({ certificate }: { certificate: Signable }) {
  const { t, locale } = useI18n();
  const official = useOfficialName();
  const provider = useProvider(certificate);
  const signed = signedOf(certificate);
  return (
    <>
      <p className="certificate__small">
        {[
          provider.declaration && t('time.cert.declaration', { n: provider.declaration }),
          provider.siret && `SIRET ${provider.siret}`,
          provider.address,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p>
        {t('time.cert.madeAt', {
          city: provider.city ?? BLANK,
          date: signed ? longDay(locale, signed.at) : BLANK,
        })}
      </p>
      <CheckCode certificate={certificate} />
      <div className="certificate__signature">
        <p>{t('time.cert.signature')}</p>
        {signed && (
          <p className="certificate__small">
            {t('time.cert.signedBy', {
              name: signed.signatoryName ?? official(signed.by),
              at: longDay(locale, signed.at),
              id: certificateReference(signed.id),
            })}
          </p>
        )}
      </div>
    </>
  );
}
