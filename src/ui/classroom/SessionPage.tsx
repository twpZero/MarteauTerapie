import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  canRunSession,
  classroomDrafts as c,
  classroomOf,
  latestEvaluation,
  learnersOf,
  sessionOf,
  type LiveSession,
  type Rubric,
} from '@/modules/classroom';
import { focusOf } from '@/modules/assessment';
import { groupsState } from '@/modules/groups';
import { AptitudeRatings, MyAptitudeRatings } from '../assessment/AptitudeRatings';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useFramework, useLocalized } from '../competency/common';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { CheckinCard } from './checkin/CheckinCard';
import { CheckinResults } from './checkin/CheckinResults';
import { Completes, FollowUp } from './FollowUp';
import { MeetingPanel } from './MeetingPanel';
import { Register, useSealedCount } from './Register';
import { EvaluationForm, RubricView } from './Rubrics';
import { SessionForm } from './SessionForm';
import { SignInCard } from './signin/SignInCard';
import { formatSlot } from './time';
import { TrainerNames } from '../trainers/TrainerName';

export function SessionPage() {
  const { sessionId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const view = useRuntimeState((r) => {
    const session = sessionOf(r.state, tenantId, sessionId);
    if (!session) return undefined;
    const runs = canRunSession(r.state, tenantId, userId, session);
    const learner = learnersOf(r.state, session).includes(userId);
    return runs || learner ? { session, runs } : undefined;
  });
  if (!view) return <NotFound />;
  return <Session key={view.session.id} session={view.session} runs={view.runs} />;
}

function Session({ session, runs }: { session: LiveSession; runs: boolean }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const nameOf = useDisplayNames();
  const groups = useRuntimeState((r) => groupsState(r.state).groups);
  const rubric = useRuntimeState((r) =>
    session.rubric ? classroomOf(r.state, tenantId).rubrics[session.rubric] : undefined,
  );
  const cancel = useAction(() => dispatch(c.cancel(userId, tenantId, session.id, reason)));
  const focus = useRuntimeState((r) => focusOf(r.state, tenantId, session));
  const framework = useFramework();
  const loc = useLocalized();

  return (
    <section className="stack">
      <p>
        <Link to="/sessions">← {t('sessions.title')}</Link>
      </p>
      <h1>{session.title}</h1>
      {session.cancelled && (
        <p role="note" className="error">
          {t('sessions.cancelledBecause', { reason: session.cancelReason ?? '—' })}
        </p>
      )}
      <dl className="facts">
        <dt>{t('sessions.when')}</dt>
        <dd>{formatSlot(session.start, session.end, locale)}</dd>
        {session.location && (
          <>
            <dt>{t('sessions.location')}</dt>
            <dd>{session.location}</dd>
          </>
        )}
        <dt>{t('sessions.groups')}</dt>
        <dd>
          {[
            ...session.groups.map((g) => groups[g]?.name ?? g),
            ...(session.learners ?? []).map(nameOf),
          ].join(', ')}
        </dd>
        <dt>{t('sessions.teachers')}</dt>
        <dd>
          <TrainerNames people={session.teachers} />
        </dd>
        {focus.length > 0 && (
          <>
            <dt>{t('sessions.focus')}</dt>
            <dd>
              <ul className="plain inline-list">
                {focus.map((id) => (
                  <li key={id}>
                    <Link to={`/competencies/${id}`}>
                      {loc.name(framework.competencies[id], id)}
                    </Link>
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
      </dl>
      <Completes session={session} />
      {session.description && <p>{session.description}</p>}
      {!runs && !session.cancelled && (
        <p>
          <Link to={`/sessions/${session.id}/joining`}>{t('joining.mine')}</Link>
        </p>
      )}
      {!runs && <SignInCard session={session} />}
      {!runs && <CheckinCard session={session} />}
      <MeetingPanel session={session} />

      {runs && !session.cancelled && (
        <div className="inline">
          <Link className="button" to={`/sessions/${session.id}/live`}>
            {t('live.open')}
          </Link>
          <Link className="button secondary" to={`/sessions/${session.id}/sign-in`}>
            {t('signin.open')}
          </Link>
          <Link className="button secondary" to={`/sessions/${session.id}/wrap-up`}>
            {t('wrapUp.open')}
          </Link>
          <Link className="button secondary" to={`/sessions/${session.id}/joining`}>
            {t('joining.title')}
          </Link>
          <button type="button" className="secondary" onClick={() => setEditing(!editing)}>
            {t('sessions.edit')}
          </button>
          <details className="menu">
            <summary className="button secondary">{t('sessions.cancelMenu')}</summary>
            <div className="card stack">
              <label>
                {t('sessions.cancelReason')}
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </label>
              <button type="button" className="danger" onClick={() => void cancel.run()}>
                {t('sessions.cancel')}
              </button>
            </div>
          </details>
        </div>
      )}
      <ErrorText error={cancel.error} />
      {editing && (
        <SessionForm
          session={session}
          label={t('sessions.saveChanges')}
          onCancel={() => setEditing(false)}
          onSave={async (input) => {
            await dispatch(c.update(userId, tenantId, session.id, input));
            setEditing(false);
          }}
        />
      )}

      {runs ? (
        <>
          <Register session={session} />
          <FollowUp session={session} />
          {rubric && <Evaluations session={session} rubric={rubric} />}
          {!session.cancelled && <AptitudeRatings session={session} />}
          <CheckinResults session={session} />
        </>
      ) : (
        <>
          <MyRecord session={session} rubric={rubric} />
          <MyAptitudeRatings session={session} />
        </>
      )}
    </section>
  );
}

export function Evaluations({ session, rubric }: { session: LiveSession; rubric: Rubric }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const learners = useRuntimeState((r) => learnersOf(r.state, session));
  const evaluations = useRuntimeState((r) => classroomOf(r.state, tenantId).evaluations);
  const sealed = useSealedCount(session.id, 'classroom.evaluation.recorded');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="card stack" aria-labelledby="evaluations-title">
      <h2 id="evaluations-title">{t('evaluation.title')}</h2>
      <details>
        <summary>{t('evaluation.criteria')}</summary>
        <RubricView rubric={rubric} />
      </details>
      {sealed > 0 && <p className="hint">{t('register.sealed', { count: sealed })}</p>}
      <ul className="plain stack">
        {learners.map((u) => {
          const latest = latestEvaluation(evaluations, session.id, u);
          return (
            <li key={u} className="stack">
              <span className="row">
                <span>
                  {name(u)}{' '}
                  {latest && (
                    <span className="tag">
                      {t('evaluation.score', { score: Math.round(latest.score * 100) })}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setOpen(open === u ? null : u)}
                >
                  {t('evaluation.evaluate', { name: name(u) })}
                </button>
              </span>
              {open === u && (
                <EvaluationForm
                  rubric={rubric}
                  label={t('evaluation.of', { name: name(u) })}
                  {...(latest ? { initial: latest } : {})}
                  onCancel={() => setOpen(null)}
                  onSave={async (scores, comment) => {
                    await dispatch(
                      c.evaluate(userId, tenantId, latest?.id ?? newId('eval'), {
                        learner: u,
                        rubric: rubric.id,
                        session: session.id,
                        scores,
                        ...(comment.trim() ? { comment: comment.trim() } : {}),
                      }),
                    );
                    setOpen(null);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A learner's own attendance and evaluation for this session. */
function MyRecord({ session, rubric }: { session: LiveSession; rubric: Rubric | undefined }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const record = useRuntimeState(
    (r) => classroomOf(r.state, tenantId).attendance[session.id]?.[userId],
  );
  const evaluation = useRuntimeState((r) =>
    latestEvaluation(classroomOf(r.state, tenantId).evaluations, session.id, userId),
  );
  return (
    <section className="card stack" aria-labelledby="my-record-title">
      <h2 id="my-record-title">{t('sessions.myRecord')}</h2>
      <p data-testid="my-status">
        {record
          ? `${t(`attendance.${record.status}`)}${
              record.minutesLate ? ` (${t('register.minutes', { n: record.minutesLate })})` : ''
            }${record.note ? ` · ${record.note}` : ''}`
          : t('sessions.notRecorded')}
      </p>
      {evaluation && (
        <p>
          {t('evaluation.score', { score: Math.round(evaluation.score * 100) })}
          {evaluation.comment && ` · ${evaluation.comment}`}
        </p>
      )}
      {rubric && (
        <RubricView rubric={rubric} {...(evaluation ? { scores: evaluation.scores } : {})} />
      )}
      <p className="hint">{t('sessions.privacy')}</p>
    </section>
  );
}
