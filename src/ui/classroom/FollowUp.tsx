import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  classroomDrafts as c,
  departureOf,
  DEPARTURES,
  learnersOf,
  missedBy,
  sessionOf,
  type DepartureReason,
  type LiveSession,
} from '@/modules/classroom';
import { localDay } from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { longDay } from '../time/period';
import { keyProblem } from './keys';

/** The session this one completes, for a catch-up, a one-to-one or a look back. */
export function Completes({ session }: { session: LiveSession }) {
  const { t } = useI18n();
  const before = useRuntimeState((r) =>
    session.follows ? sessionOf(r.state, session.tenant, session.follows) : undefined,
  );
  if (!session.purpose) return null;
  return (
    <p>
      <span className="tag">{t(`sessions.purpose.${session.purpose}`)}</span>{' '}
      {before && (
        <Link to={`/sessions/${before.id}`}>
          {t('sessions.completes', { session: before.title })}
        </Link>
      )}
    </p>
  );
}

/** For the session's trainers: who missed it and what is planned, and who left the training. */
export function FollowUp({ session }: { session: LiveSession }) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const { missed, here, gone } = useRuntimeState((r) => {
    const people = learnersOf(r.state, session).map((learner) => ({
      learner,
      departure: departureOf(r.state, session, learner),
    }));
    return {
      missed: missedBy(r.state, session),
      here: people.flatMap((p) => (p.departure ? [] : [p.learner])),
      gone: people.flatMap((p) => (p.departure ? [{ ...p.departure, learner: p.learner }] : [])),
    };
  });
  const back = useAction((learner: string, noted: string) =>
    dispatch(c.comeBack(userId, tenantId, noted, learner)),
  );
  const [opened] = useState(() => Date.now());
  if (session.cancelled || Date.parse(session.start) > opened || here.length + gone.length === 0)
    return null;
  const waiting = missed.filter((m) => !m.catchUp).map((m) => m.learner);
  return (
    <section className="card stack" aria-labelledby="follow-up">
      <h2 id="follow-up">{t('followUp.title')}</h2>
      {missed.length > 0 && (
        <>
          <h3>{t('followUp.missed')}</h3>
          <ul className="plain">
            {missed.map(({ learner, catchUp }) => (
              <li key={learner}>
                {name(learner)}
                {catchUp && (
                  <>
                    {' · '}
                    <Link to={`/sessions/${catchUp.id}`}>
                      {t('followUp.planned', { date: longDay(locale, catchUp.start) })}
                    </Link>
                  </>
                )}
              </li>
            ))}
          </ul>
          {waiting.length > 0 && (
            <p>
              <Link
                className="button"
                to={`/sessions?as=catchUp&after=${session.id}&with=${waiting.join(',')}`}
              >
                {tn('followUp.plan', waiting.length)}
              </Link>
            </p>
          )}
        </>
      )}
      {gone.length > 0 && (
        <ul className="plain">
          {gone.map((d) => (
            <li key={d.learner} className="row">
              <span>
                {name(d.learner)}{' '}
                <span className="tag">{t('followUp.leftOn', { date: longDay(locale, d.on) })}</span>{' '}
                <span className="muted">
                  {t(`followUp.reason.${d.reason}`)}
                  {d.note && ` · ${d.note}`}
                </span>
              </span>
              <button
                type="button"
                className="secondary"
                disabled={back.pending}
                aria-label={t('followUp.back', { name: name(d.learner) })}
                onClick={() => void back.run(d.learner, d.session)}
              >
                {t('followUp.undo')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={back.error} />
      {here.length > 0 && <Leave key={here.join()} session={session} people={here} />}
    </section>
  );
}

function Leave({ session, people }: { session: LiveSession; people: string[] }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const [learner, setLearner] = useState('');
  const [on, setOn] = useState(() => localDay(Date.now()));
  const [reason, setReason] = useState<DepartureReason | ''>('');
  const [note, setNote] = useState('');
  const save = useAction(() =>
    dispatch(
      c.leave(userId, tenantId, session.id, {
        learner,
        on,
        reason: reason as DepartureReason,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    ),
  );
  const problem = keyProblem(save.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <details>
      <summary>{t('followUp.leave')}</summary>
      <form className="stack" onSubmit={submit} aria-label={t('followUp.leave')}>
        <p className="hint">{t('followUp.leaveHint')}</p>
        <label>
          {t('followUp.who')}
          <select required value={learner} onChange={(e) => setLearner(e.target.value)}>
            <option value="" />
            {people.map((u) => (
              <option key={u} value={u}>
                {name(u)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('followUp.on')}
          <input type="date" required value={on} onChange={(e) => setOn(e.target.value)} />
        </label>
        <label>
          {t('followUp.reason')}
          <select
            required
            value={reason}
            onChange={(e) => setReason(e.target.value as DepartureReason)}
          >
            <option value="" />
            {DEPARTURES.map((x) => (
              <option key={x} value={x}>
                {t(`followUp.reason.${x}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('followUp.note')}
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </label>
        <p>
          <button type="submit" disabled={save.pending}>
            {t('followUp.save')}
          </button>
        </p>
        {problem ? (
          <p role="alert" className="error">
            {t(problem)}
          </p>
        ) : (
          <ErrorText error={save.error} />
        )}
      </form>
    </details>
  );
}
