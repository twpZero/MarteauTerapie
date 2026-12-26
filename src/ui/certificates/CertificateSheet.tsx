import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  NATURES,
  timekeepingDrafts as d,
  timekeepingOf,
  type CertificatePayload,
  type Nature,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LegalNameForm, useLegalName, useOfficialName } from '../people/legalName';
import { useTimeRights } from '../time/parts';
import { CertificateDocument } from './CertificateDocument';

/**
 * A certificate before it is signed. Owners and admins sign it, which records it with
 * everything it prints; the signed certificate then has a page of its own. The same sheet
 * serves a course, a training path and a group's sessions.
 */
export function CertificateSheet({
  learner,
  action,
  draft,
  before,
}: {
  learner: string;
  /** The training as printed */
  action: string;
  draft?: CertificatePayload;
  /** Settings shown above the draft, such as the training's title */
  before?: ReactNode;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { tenantId, userId, tenant, dispatch } = useOrg();
  const rights = useTimeRights(learner);
  const official = useOfficialName();
  const legal = useLegalName(learner);
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  // A certificate to correct starts from what it said
  const replaces = params.get('replaces') ?? undefined;
  const old = useRuntimeState((r) => {
    const c = replaces ? timekeepingOf(r.state, tenantId).certificates[replaces] : undefined;
    return c?.learner === learner ? c : undefined;
  });
  const [employer, setEmployer] = useState(old?.employer ?? provider.name ?? tenant.name);
  const [nature, setNature] = useState<Nature>(old?.nature ?? 'training');
  const ready = !!(provider.name && provider.signatory);
  const certificate = draft && {
    ...draft,
    title: action.trim(),
    nature,
    ...(employer.trim() ? { employer: employer.trim() } : {}),
    ...(old ? { replaces: old.id } : {}),
  };
  const sign = useAction(async () => {
    if (!certificate) return;
    const event = await dispatch(
      d.certify(userId, tenantId, learner, {
        ...certificate,
        learnerName: official(learner),
        signatoryName: official(userId),
        provider,
      }),
    );
    await navigate(`/certificates/${event.id}`, { replace: true });
  });

  if (!certificate) return <p>{t('time.nothingToCertify')}</p>;
  return (
    <>
      <div className="no-print stack">
        <p className="hint" role="note">
          {t('time.draftNote')}
        </p>
        {rights.certifies && !ready && (
          <p role="alert">
            {t('time.providerMissing')} <Link to="/certificates">{t('certs.fillProvider')}</Link>
          </p>
        )}
        {!rights.certifies && <p className="hint">{t('time.onlyCertifiers')}</p>}
        {before}
        {rights.certifies && !legal && (
          <>
            <p role="note">{t('legal.missing')}</p>
            <LegalNameForm person={learner} compact />
          </>
        )}
        {rights.certifies && (
          <>
            <label>
              {t('time.employer')}
              <input
                value={employer}
                maxLength={200}
                onChange={(e) => setEmployer(e.target.value)}
              />
            </label>
            <details>
              <summary>{t('certs.moreSettings')}</summary>
              <label>
                {t('time.cert.nature')}
                <select value={nature} onChange={(e) => setNature(e.target.value as Nature)}>
                  {NATURES.map((n) => (
                    <option key={n} value={n}>
                      {t(`certs.nature.${n}`)}
                    </option>
                  ))}
                </select>
              </label>
            </details>
          </>
        )}
      </div>
      <CertificateDocument learner={learner} action={action} certificate={certificate} />
      <div className="inline no-print">
        {rights.certifies && (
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
