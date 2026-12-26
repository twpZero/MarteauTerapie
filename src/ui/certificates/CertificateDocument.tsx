import { Link } from 'react-router-dom';
import {
  certificateReference,
  timekeepingOf,
  type Certificate,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useOfficialName } from '../people/legalName';
import { decimalHours, longDay } from '../time/period';

const isSigned = (c: CertificatePayload | Certificate): c is Certificate => 'id' in c;

/** Months of an apprenticeship: the model counts it in months rather than hours. */
const monthsBetween = (from: string, to: string) =>
  Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000 / 30.44));

/**
 * A certificate of completion as printed, laid out like the French ministry's model
 * (certificat de réalisation). It shows a signed certificate, or a draft before signing.
 */
export function CertificateDocument({
  learner,
  action,
  certificate,
}: {
  learner: string;
  /** The training as printed */
  action: string;
  certificate: CertificatePayload | Certificate;
}) {
  const { t, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const official = useOfficialName();
  const current = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const provider = certificate.provider ?? current;
  const signed = isSigned(certificate) ? certificate : undefined;
  const blank = '……………';
  const nature = certificate.nature ?? 'training';
  return (
    <article className="certificate" aria-label={t('time.certificateTitle')}>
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
      <h1>{t('time.certificateTitle')}</h1>
      <p className="certificate__subtitle">{t('time.certificateSubtitle')}</p>
      <p>
        {t('time.cert.undersigned', {
          signatory: provider.signatory ?? blank,
          role: provider.signatoryRole ?? blank,
          provider: provider.name ?? tenant.name,
        })}
      </p>
      <dl className="certificate__facts">
        <dt>{t('time.cert.attests')}</dt>
        <dd>{signed?.learnerName ?? official(learner)}</dd>
        <dt>{t('time.cert.employer')}</dt>
        <dd>{certificate.employer || blank}</dd>
        <dt>{t('time.cert.action')}</dt>
        <dd>{action || blank}</dd>
        <dt>{t('time.cert.nature')}</dt>
        <dd>{t(`certs.nature.${nature}`)}</dd>
        <dt>{t('time.cert.period')}</dt>
        <dd>
          {t('time.cert.fromTo', {
            from: longDay(locale, certificate.from),
            to: longDay(locale, certificate.to),
          })}
        </dd>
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
      </dl>
      <p className="certificate__small">{t('time.cert.howCounted')}</p>
      <p className="certificate__small">{t('time.cert.keepEvidence')}</p>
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
          city: provider.city ?? blank,
          date: signed ? longDay(locale, signed.at) : blank,
        })}
      </p>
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
    </article>
  );
}
