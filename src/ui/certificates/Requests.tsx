import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  requestsBy,
  requestsToSign,
  timekeepingDrafts as d,
  type CertificateRequest,
  type OpenRequest,
} from '@/modules/timekeeping';
import { keyProblem } from '../classroom/keys';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useTimeRights } from '../time/parts';
import { longDay } from '../time/period';

/** An error, in plain words when a key hasn't reached this device yet. */
export function KeyError({ error }: { error: string | null }) {
  const { t } = useI18n();
  const problem = keyProblem(error);
  return <ErrorText error={problem ? t(problem) : error} />;
}

/** What waits for a signature: to sign, or sent by the viewer. */
export function Requests() {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const rights = useTimeRights();
  const name = useDisplayNames();
  const { toSign, sent } = useRuntimeState((r) => ({
    toSign: rights.certifies ? requestsToSign(r.state, tenantId) : [],
    sent: rights.certifies ? [] : requestsBy(r.state, tenantId, userId),
  }));
  const line = ({ request, left }: OpenRequest, action: string, about: string) => (
    <li key={request.id} className="card cert-todo">
      <span>
        <strong>{request.title}</strong>{' '}
        <span className="muted">
          {tn('certs.people', left.length)} · {about}
        </span>
      </span>
      <Link
        className={`button${request.returned || rights.certifies ? '' : ' secondary'}`}
        to={`/certificates/new?request=${request.id}`}
        aria-label={`${action}: ${request.title}`}
      >
        {action}
      </Link>
    </li>
  );
  return (
    <>
      {toSign.length > 0 && (
        <section className="stack" aria-labelledby="to-sign">
          <h2 id="to-sign">{t('certs.toSign')}</h2>
          <ul className="plain stack">
            {toSign.map((x) =>
              line(x, t('certs.checkSign'), t('certs.by', { name: name(x.request.by) })),
            )}
          </ul>
        </section>
      )}
      {sent.length > 0 && (
        <section className="stack" aria-labelledby="sent-to-sign">
          <h2 id="sent-to-sign">{t('certs.sentToSign')}</h2>
          <ul className="plain stack">
            {sent.map((x) =>
              x.request.returned
                ? line(x, t('certs.fix'), t('certs.returned', { note: x.request.returned.note }))
                : line(x, t('certs.open'), t('certs.waiting')),
            )}
          </ul>
        </section>
      )}
    </>
  );
}

/** Who prepared it, and what was asked for when it came back. */
export function RequestNote({ request }: { request: CertificateRequest }) {
  const { t, locale } = useI18n();
  const name = useDisplayNames();
  return (
    <p role="note" className={request.returned ? 'callout' : 'muted'}>
      {request.returned
        ? t('certs.returnedBy', { name: name(request.returned.by), note: request.returned.note })
        : t('certs.preparedBy', {
            name: name(request.by),
            date: longDay(locale, request.at),
          })}
    </p>
  );
}

/** Sends a request back to whoever prepared it, with a word on what to change. */
export function SendBack({ request }: { request: CertificateRequest }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const sendBack = useAction(async () => {
    await dispatch(d.sendBack(userId, tenantId, request.id, note));
    await navigate('/certificates', { replace: true });
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void sendBack.run();
  };
  if (request.returned) return null;
  return (
    <details className="menu">
      <summary className="button secondary">{t('certs.sendBackMenu')}</summary>
      <form className="card stack" onSubmit={submit}>
        <label>
          {t('certs.whatToChange')}
          <input required maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" disabled={!note.trim() || sendBack.pending}>
          {t('certs.sendBack')}
        </button>
        <KeyError error={sendBack.error} />
      </form>
    </details>
  );
}

/** Takes back a request nobody has signed yet. */
export function Withdraw({ request }: { request: CertificateRequest }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const withdraw = useAction(async () => {
    await dispatch(d.withdraw(userId, tenantId, request.id));
    await navigate('/certificates', { replace: true });
  });
  return (
    <>
      <button
        type="button"
        className="secondary"
        disabled={withdraw.pending}
        onClick={() => void withdraw.run()}
      >
        {t('certs.withdraw')}
      </button>
      <ErrorText error={withdraw.error} />
    </>
  );
}
