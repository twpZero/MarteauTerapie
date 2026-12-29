import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { learnersInScope } from '@/modules/stats';
import {
  batchOf,
  certificateReference,
  certificateTitle,
  inForce,
  timekeepingDrafts as d,
  timekeepingOf,
  type Certificate,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useReaderState } from '../translate/useReading';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { useTimeRights } from '../time/parts';
import { CertificateDocuments, ShownPicker, useShownDocuments } from './CertificateDocument';
import { CheckSetup, CredentialDownload } from './DocumentCheck';
import { correctionLink } from './registry';

/** One signed certificate: read it, print it, and for those who sign, correct or withdraw it. */
export function SignedCertificatePage() {
  const { certificateId = '' } = useParams();
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const certificate = useRuntimeState(
    (r) => timekeepingOf(r.state, tenantId).certificates[certificateId],
  );
  const title = useReaderState((r) => (certificate ? certificateTitle(r.state, certificate) : ''));
  const rights = useTimeRights(certificate?.learner);
  const all = useStatsScope().all;
  const [shown, setShown] = useShownDocuments();
  if (!certificate || !(rights.sees || all)) return <NotFound />;
  const mine = certificate.learner === userId;
  return (
    <section className="stack">
      <p className="no-print">
        <Link to={rights.team && !mine ? '/certificates' : '/certificates/me'}>
          ← {t(rights.team && !mine ? 'certs.title' : 'certs.mine')}
        </Link>{' '}
        <span className="muted">{certificateReference(certificate.id)}</span>
      </p>
      {certificate.results && <ShownPicker shown={shown} onChange={setShown} />}
      <CertificateDocuments
        learner={certificate.learner}
        action={title}
        certificate={certificate}
        shown={shown}
      />
      <div className="no-print">
        <CheckSetup />
      </div>
      <div className="inline no-print">
        <button type="button" onClick={() => window.print()}>
          {t('time.print')}
        </button>
        <CredentialDownload certificate={certificate} title={title} />
        {(rights.team || rights.certifies) && (
          <Link
            className="button secondary"
            to={`/time/${certificate.learner}?from=${certificate.from}&to=${certificate.to}`}
          >
            {t('certs.evidence')}
          </Link>
        )}
        {rights.certifies && inForce(certificate) && (
          <>
            <Link className="button secondary" to={correctionLink(certificate)}>
              {t('certs.correct')}
            </Link>
            <Revoke certificate={certificate} />
          </>
        )}
      </div>
    </section>
  );
}

function Revoke({ certificate }: { certificate: Certificate }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [reason, setReason] = useState('');
  const revoke = useAction(() =>
    dispatch(
      d.revoke(userId, tenantId, certificate.learner, { certificate: certificate.id, reason }),
    ),
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void revoke.run();
  };
  return (
    <details className="menu">
      <summary className="button secondary">{t('certs.revokeMenu')}</summary>
      <form className="card stack" onSubmit={submit}>
        <p className="hint">{t('certs.revokeHint')}</p>
        <label>
          {t('certs.revokeReason')}
          <input
            required
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <button type="submit" className="danger" disabled={!reason.trim() || revoke.pending}>
          {t('certs.revoke')}
        </button>
        <ErrorText error={revoke.error} />
      </form>
    </details>
  );
}

/** Every certificate of a training, one per page, to print or save as a single PDF. */
export function PrintCertificatesPage() {
  const [params] = useSearchParams();
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const [shown, setShown] = useShownDocuments();
  const official = useOfficialName();
  const nameOf = (c: Certificate) => c.learnerName ?? official(c.learner);
  const sheets = useReaderState((r) => {
    const seen = learnersInScope(r.state, tenantId, scope);
    return batchOf(r.state, tenantId, params.get('of') ?? '')
      .filter((c) => inForce(c) && (scope.all || seen.includes(c.learner)))
      .map((c) => ({ certificate: c, title: certificateTitle(r.state, c) }));
  }).sort((a, b) => nameOf(a.certificate).localeCompare(nameOf(b.certificate), locale));
  if (!rights.team || sheets.length === 0) return <NotFound />;
  return (
    <section className="stack">
      <p className="no-print">
        <Link to="/certificates">← {t('certs.title')}</Link>
      </p>
      <div className="inline no-print">
        <h1>{sheets[0]!.title}</h1>
        <button type="button" onClick={() => window.print()}>
          {tn('certs.printAll', sheets.length)}
        </button>
        {sheets.some((s) => s.certificate.results) && (
          <ShownPicker shown={shown} onChange={setShown} />
        )}
      </div>
      {sheets.map(({ certificate, title }) => (
        <CertificateDocuments
          key={certificate.id}
          shown={shown}
          learner={certificate.learner}
          action={title}
          certificate={certificate}
        />
      ))}
    </section>
  );
}
