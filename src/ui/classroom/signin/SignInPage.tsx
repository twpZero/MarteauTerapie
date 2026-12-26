import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  canRunSession,
  classroomDrafts as c,
  classroomOf,
  CODE_SECONDS,
  halfDayAt,
  newSignInSecret,
  sessionOf,
  signInCode,
  signInSheet,
  type LiveSession,
} from '@/modules/classroom';
import { ErrorText } from '../../common/ErrorText';
import { useDisplayNames } from '../../common/names';
import { NotFound } from '../../common/NotFound';
import { QrCode } from '../../common/QrCode';
import { useAction } from '../../common/useAction';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { signInLink } from '../../sync/links';
import { keyProblem } from '../keys';
import { formatSlot } from '../time';
import { clockTime, useHalfLabel } from './half';
import { HandSignature } from './HandSignature';
import { useNow } from './useNow';

/**
 * What a trainer shows the room: the code to sign with, and who has signed. It holds no
 * note or mark, so it can be projected.
 */
export function SignInPage() {
  const { sessionId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const session = useRuntimeState((r) => {
    const s = sessionOf(r.state, tenantId, sessionId);
    return s && !s.cancelled && canRunSession(r.state, tenantId, userId, s) ? s : undefined;
  });
  if (!session) return <NotFound />;
  return <SignIn key={session.id} session={session} />;
}

function SignIn({ session }: { session: LiveSession }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const now = useNow(1000);
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, now));
  const halfLabel = useHalfLabel(sheet.halves);
  const current = halfDayAt(session, now);
  const [chosen, setChosen] = useState('');
  const half =
    sheet.halves.find((h) => h.id === chosen) ??
    sheet.halves.find((h) => h.id === current?.id) ??
    sheet.halves.findLast((h) => Date.parse(h.start) <= now) ??
    sheet.halves[0]!;
  const [signing, setSigning] = useState<string>();
  const byHand = useAction(
    async (learner: string, signature: { drawn: string } | { typed: string }) => {
      await dispatch(
        c.signByHand(userId, tenantId, session.id, { learner, half: half.id, ...signature }),
      );
      setSigning(undefined);
    },
  );
  const vouch = useAction((learner: string, signature: string) =>
    dispatch(c.confirm(userId, tenantId, session.id, { learner, signature, vouched: true })),
  );
  const rows = [...sheet.rows].sort((a, b) =>
    name(a.learner).localeCompare(name(b.learner), locale),
  );
  const signed = rows.filter((r) => r.signed[half.id]).length;
  const error = byHand.error ?? vouch.error;
  const problem = keyProblem(error);

  return (
    <section className="stack signin">
      <p>
        <Link to={`/sessions/${session.id}`}>← {session.title}</Link>
      </p>
      <h1>{t('signin.title', { session: session.title })}</h1>
      <p className="muted">{formatSlot(session.start, session.end, locale)}</p>
      {current ? (
        <Code session={session} now={now} />
      ) : (
        <p className="hint">
          {t(now < Date.parse(session.start) ? 'signin.tooEarly' : 'signin.tooLate')}
        </p>
      )}
      <section className="card stack" aria-labelledby="signed-title">
        <div className="row">
          <h2 id="signed-title">{t('signin.signed', { n: signed, of: rows.length })}</h2>
          {sheet.halves.length > 1 ? (
            <label className="inline">
              {t('signin.half')}
              <select value={half.id} onChange={(e) => setChosen(e.target.value)}>
                {sheet.halves.map((h) => (
                  <option key={h.id} value={h.id}>
                    {halfLabel(h)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span>{halfLabel(half)}</span>
          )}
        </div>
        {rows.length === 0 && <p className="hint">{t('register.noLearners')}</p>}
        <ul className="plain signin__people">
          {rows.map(({ learner, ...row }) => {
            const done = row.signed[half.id];
            const waiting = row.waiting[half.id];
            return (
              <li key={learner}>
                <span className={done ? 'signin__name done' : 'signin__name'}>
                  <span aria-hidden="true">{done ? '✓' : '○'}</span> {name(learner)}
                </span>
                {done ? (
                  <span className="muted">
                    {t('signin.at', { time: clockTime(done.at, locale) })}
                  </span>
                ) : (
                  signing !== learner && (
                    <span className="inline tight">
                      {waiting && (
                        <button
                          type="button"
                          disabled={vouch.pending}
                          aria-label={t('signin.vouchFor', { name: name(learner) })}
                          onClick={() => void vouch.run(learner, waiting.id)}
                        >
                          {t('signin.vouch')}
                        </button>
                      )}
                      <button
                        type="button"
                        className="secondary"
                        aria-label={t('signin.hereFor', { name: name(learner) })}
                        onClick={() => setSigning(learner)}
                      >
                        {t('signin.here')}
                      </button>
                    </span>
                  )
                )}
                {!done && waiting && signing !== learner && (
                  <p className="hint">{t('signin.wrongCode')}</p>
                )}
                {!done && signing === learner && (
                  <HandSignature
                    name={name(learner)}
                    pending={byHand.pending}
                    onSign={(s) => void byHand.run(learner, s)}
                    onCancel={() => setSigning(undefined)}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {problem ? (
          <p role="alert" className="error">
            {t(problem)}
          </p>
        ) : (
          <ErrorText error={error} />
        )}
      </section>
      <p>
        <Link className="button secondary" to={`/sessions/${session.id}/sheet`}>
          {t('signin.sheet')}
        </Link>
      </p>
    </section>
  );
}

/** The code and its QR. Opening the page is what opens the sign-in. */
function Code({ session, now }: { session: LiveSession; now: number }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const secret = useRuntimeState((r) => classroomOf(r.state, tenantId).signIn[session.id]?.at(-1));
  const [code, setCode] = useState<string>();
  const window = Math.floor(now / 1000 / CODE_SECONDS);
  const left = CODE_SECONDS - (Math.floor(now / 1000) % CODE_SECONDS);

  const opened = useRef(false);
  const open = useAction(() =>
    dispatch(c.openSignIn(userId, tenantId, session.id, newSignInSecret())),
  );
  const { run } = open;
  useEffect(() => {
    if (secret || opened.current) return;
    opened.current = true;
    void run();
  }, [secret, run]);

  useEffect(() => {
    if (!secret) return;
    let stale = false;
    void signInCode(secret, session.id, window * CODE_SECONDS * 1000).then((next) => {
      if (!stale) setCode(next);
    });
    return () => {
      stale = true;
    };
  }, [secret, session.id, window]);

  const problem = keyProblem(open.error);
  if (open.error)
    return problem ? (
      <p role="alert" className="error">
        {t(problem)}
      </p>
    ) : (
      <ErrorText error={open.error} />
    );
  if (!code) return null;
  return (
    <section className="card signin__code" aria-label={t('signin.codeTitle')}>
      <QrCode value={signInLink(tenantId, session.id, code)} label={t('signin.qr')} />
      <div className="stack">
        <p>{t('signin.scan')}</p>
        <p className="signin__digits" data-testid="signin-code">
          {code.slice(0, 3)} {code.slice(3)}
        </p>
        <p className="muted">{t('signin.changes', { n: left })}</p>
      </div>
    </section>
  );
}
