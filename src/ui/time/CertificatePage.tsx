import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { memberOf } from '@/modules/tenancy';
import {
  learnerTime,
  modalityOf,
  timekeepingDrafts as d,
  timekeepingOf,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useTimeRights } from './parts';
import { decimalHours, longDay, usePeriod } from './period';

/**
 * A certificate of completion, laid out like the French model (certificat de réalisation):
 * who provides the training, who followed it, the course, the period and the hours actually
 * followed. Owners and admins sign it, which records it; anyone may print a signed one.
 */
export function CertificatePage() {
  const { learnerId = '', courseId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { tenantId, userId, tenant, dispatch } = useOrg();
  const rights = useTimeRights(learnerId);
  const name = useDisplayNames();
  const [period] = usePeriod();
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const course = useRuntimeState((r) => catalogOf(r.state).courses[courseId]);
  const external = useRuntimeState(
    (r) => memberOf(r.state, tenantId, learnerId)?.affiliation === 'external',
  );
  const signed = useRuntimeState((r) => {
    const id = params.get('id');
    const c = id ? timekeepingOf(r.state, tenantId).certificates[id] : undefined;
    return c && c.learner === learnerId && c.course === courseId ? c : undefined;
  });
  const draft = useRuntimeState((r): CertificatePayload | undefined => {
    const time = learnerTime(r.state, tenantId, learnerId, period).courses.find(
      (c) => c.course === courseId,
    );
    if (!time || time.realised === 0) return undefined;
    return {
      course: courseId,
      from: time.first ?? period.from,
      to: time.last ?? period.to,
      minutes: time.realised,
      modality: modalityOf(time),
    };
  });
  const [employer, setEmployer] = useState(external ? '' : (provider.name ?? tenant.name));
  const sign = useAction(async () => {
    if (!draft) return;
    const event = await dispatch(
      d.certify(userId, tenantId, learnerId, {
        ...draft,
        ...(employer.trim() ? { employer: employer.trim() } : {}),
      }),
    );
    navigate(`/time/${learnerId}/certificate/${courseId}?id=${event.id}`, { replace: true });
  });

  if (!rights.sees || !course) return <NotFound />;
  const certificate = signed ?? draft;
  const blank = '……………';
  const ready = !!(provider.name && provider.signatory);

  return (
    <section className="stack">
      <p className="no-print">
        <Link to={`/time/${learnerId}?from=${period.from}&to=${period.to}`}>
          ← {t('time.of', { name: name(learnerId) })}
        </Link>
      </p>
      {!certificate ? (
        <p>{t('time.nothingToCertify')}</p>
      ) : (
        <>
          {!signed && (
            <div className="no-print stack">
              <p className="hint" role="note">
                {t('time.draftNote')}
              </p>
              {rights.certifies && !ready && <p role="alert">{t('time.providerMissing')}</p>}
              {!rights.certifies && <p className="hint">{t('time.onlyCertifiers')}</p>}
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
              <dd>{name(learnerId)}</dd>
              <dt>{t('time.cert.employer')}</dt>
              <dd>{(signed ? signed.employer : employer.trim()) || blank}</dd>
              <dt>{t('time.cert.action')}</dt>
              <dd>{course.title}</dd>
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
                disabled={!ready || sign.pending}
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
      )}
    </section>
  );
}
