import { useState, type ReactNode } from 'react';
import { memberOf } from '@/modules/tenancy';
import {
  timekeepingDrafts as d,
  timekeepingOf,
  type Certificate,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useTimeRights } from './parts';
import { decimalHours, longDay } from './period';

/** The employer a certificate names by default: the organisation, for its own staff. */
export function useDefaultEmployer(learner: string): string {
  const { tenantId, tenant } = useOrg();
  return useRuntimeState((r) =>
    memberOf(r.state, tenantId, learner)?.affiliation === 'external'
      ? ''
      : (timekeepingOf(r.state, tenantId).provider.name ?? tenant.name),
  );
}

/**
 * A certificate of completion, laid out like the French model (certificat de réalisation):
 * who provides the training, who followed it, the training, the period and the hours
 * actually followed. Owners and admins sign the draft, which records it; anyone may print
 * a signed one. The same sheet serves a course, a training path and a group's sessions.
 */
export function CertificateSheet({
  learner,
  action,
  draft,
  signed,
  onSigned,
  before,
}: {
  learner: string;
  /** The training as printed */
  action: string;
  draft?: CertificatePayload;
  signed?: Certificate;
  onSigned: (id: string) => void;
  /** Settings shown above a draft, such as the training's title */
  before?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const { tenantId, userId, tenant, dispatch } = useOrg();
  const rights = useTimeRights(learner);
  const name = useDisplayNames();
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const byDefault = useDefaultEmployer(learner);
  const [employer, setEmployer] = useState(byDefault);
  const sign = useAction(async () => {
    if (!draft) return;
    const event = await dispatch(
      d.certify(userId, tenantId, learner, {
        ...draft,
        ...(employer.trim() ? { employer: employer.trim() } : {}),
      }),
    );
    onSigned(event.id);
  });

  const certificate = signed ?? draft;
  if (!certificate) return <p>{t('time.nothingToCertify')}</p>;
  const blank = '……………';
  const ready = !!(provider.name && provider.signatory);
  return (
    <>
      {!signed && (
        <div className="no-print stack">
          <p className="hint" role="note">
            {t('time.draftNote')}
          </p>
          {rights.certifies && !ready && <p role="alert">{t('time.providerMissing')}</p>}
          {!rights.certifies && <p className="hint">{t('time.onlyCertifiers')}</p>}
          {before}
          {rights.certifies && (
            <label>
              {t('time.employer')}
              <input value={employer} onChange={(e) => setEmployer(e.target.value)} />
            </label>
          )}
        </div>
      )}
      <article className="certificate" aria-label={t('time.certificateTitle')}>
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
          <dd>{name(learner)}</dd>
          <dt>{t('time.cert.employer')}</dt>
          <dd>{(signed ? signed.employer : employer.trim()) || blank}</dd>
          <dt>{t('time.cert.action')}</dt>
          <dd>{action || blank}</dd>
          <dt>{t('time.cert.nature')}</dt>
          <dd>{t('time.cert.training')}</dd>
          <dt>{t('time.cert.period')}</dt>
          <dd>
            {t('time.cert.fromTo', {
              from: longDay(locale, certificate.from),
              to: longDay(locale, certificate.to),
            })}
          </dd>
          <dt>{t('time.cert.duration')}</dt>
          <dd>
            {t('time.cert.hours', {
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
                name: name(signed.by),
                at: longDay(locale, signed.at),
                id: signed.id,
              })}
            </p>
          )}
        </div>
      </article>
      <div className="inline no-print">
        {!signed && rights.certifies && (
          <button
            type="button"
            disabled={!ready || !action.trim() || sign.pending}
            onClick={() => void sign.run()}
          >
            {t('time.sign')}
          </button>
        )}
        <button type="button" className="secondary" onClick={() => window.print()}>
          {t('time.print')}
        </button>
      </div>
      <ErrorText error={sign.error} />
    </>
  );
}
