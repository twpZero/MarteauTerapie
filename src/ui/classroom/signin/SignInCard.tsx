import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  classroomDrafts as c,
  halfDayAt,
  readCode,
  signInSheet,
  type LiveSession,
} from '@/modules/classroom';
import { ErrorText } from '../../common/ErrorText';
import { useAction } from '../../common/useAction';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { keyProblem } from '../keys';
import { clockTime, useHalfLabel } from './half';
import { useNow } from './useNow';

/** A learner signs for themselves, with the code on the trainer's screen or its QR. */
export function SignInCard({ session }: { session: LiveSession }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [params, setParams] = useSearchParams();
  const scanned = readCode(params.get('code') ?? '');
  const [typed, setTyped] = useState('');
  const now = useNow(15_000);
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, now));
  const halfLabel = useHalfLabel(sheet.halves);
  const mine = sheet.rows.find((r) => r.learner === userId);
  const current = halfDayAt(session, now);
  const code = scanned ?? readCode(typed);
  const sign = useAction(async () => {
    // The clock may have moved on to the afternoon since the page was drawn
    const half = halfDayAt(session, Date.now());
    if (!half || !code) return;
    await dispatch(c.signIn(userId, tenantId, session.id, { half: half.id, code }));
    setTyped('');
    setParams({}, { replace: true });
  });
  const problem = keyProblem(sign.error);
  const known = sheet.halves.filter((h) => mine?.signed[h.id] || mine?.waiting[h.id]);
  const toSign = current && !mine?.signed[current.id];
  if (!mine || session.cancelled || (!toSign && known.length === 0)) return null;
  const complete = typed.replace(/\D/g, '').length === 6;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void sign.run();
  };
  return (
    <section className="card stack" aria-labelledby="signin-title">
      <h2 id="signin-title">{t('signin.mine')}</h2>
      {known.length > 0 && (
        <ul className="plain" role="status">
          {known.map((h) => {
            const done = mine.signed[h.id];
            return (
              <li key={h.id}>
                {halfLabel(h)} ·{' '}
                {done
                  ? `✓ ${t('signin.at', { time: clockTime(done.at, locale) })}`
                  : t('signin.waiting')}
              </li>
            );
          })}
        </ul>
      )}
      {toSign && (
        <form className="stack" onSubmit={submit} aria-label={t('signin.mine')}>
          <p>{t('signin.iAttend', { half: t(`signin.${current.part}`) })}</p>
          {!scanned && (
            <label className="signin__field">
              {t('signin.code')}
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength={7}
                placeholder="123 456"
                value={typed}
                aria-invalid={complete && !code}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
          )}
          {complete && !code && !scanned && (
            <p role="alert" className="error">
              {t('signin.typo')}
            </p>
          )}
          <p>
            <button type="submit" disabled={!code || sign.pending}>
              {t('signin.present')}
            </button>
          </p>
        </form>
      )}
      {problem ? (
        <p role="alert" className="error">
          {t('signin.noKey')}
        </p>
      ) : (
        <ErrorText error={sign.error} />
      )}
    </section>
  );
}
