import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ATTENDANCE,
  canRunSession,
  classroomDrafts as c,
  classroomOf,
  sessionOf,
  signInSheet,
  type AttendanceStatus,
  type LiveSession,
} from '@/modules/classroom';
import { groupByAptitude } from '@/modules/competency';
import {
  activeTrainer,
  carriedOver,
  localDay,
  trainersDrafts as d,
  type Trainer,
  type TrainerFramework,
} from '@/modules/trainers';
import { RatingGrid } from '../assessment/RatingGrid';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useFramework } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { personPath } from '../people/access';
import { useProgramme, useText } from '../trainers/useTrainers';
import { CheckinResults } from './checkin/CheckinResults';
import { FollowUp } from './FollowUp';
import { keyProblem } from './keys';
import { Evaluations } from './SessionPage';
import { formatSlot } from './time';
import { wrapUpOf } from './wrapUp';

/** After a session, everything left to record on one screen. */
export function WrapUpPage() {
  const { sessionId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const session = useRuntimeState((r) => {
    const s = sessionOf(r.state, tenantId, sessionId);
    return s && !s.cancelled && canRunSession(r.state, tenantId, userId, s) ? s : undefined;
  });
  if (!session) return <NotFound />;
  return <WrapUp key={session.id} session={session} />;
}

function WrapUp({ session }: { session: LiveSession }) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const framework = useFramework();
  const { framework: programme } = useProgramme();
  const w = useRuntimeState((r) => wrapUpOf(r.state, tenantId, session));
  const me = useRuntimeState((r) => activeTrainer(r.state, tenantId, userId));
  const [opened] = useState(() => Date.now());
  const started = opened >= Date.parse(session.start);
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, opened));
  const problems = sheet.rows.filter((r) => r.problem);

  // Ratings and evaluations count once everyone present is known.
  const registered = w.unmarked.length === 0;
  const steps = [
    {
      id: 'register',
      label: t('wrapUp.register', {
        marked: w.learners.length - w.unmarked.length,
        of: w.learners.length,
      }),
      done: registered,
    },
    // Only where people signed in: other sessions have nothing to complete
    ...(sheet.used
      ? [
          {
            id: 'sheet',
            label: t(problems.length ? 'wrapUp.sheetProblems' : 'wrapUp.sheet', {
              n: problems.length,
            }),
            done: problems.length === 0 && !!sheet.trainers[userId],
          },
        ]
      : []),
    ...(w.focus.length
      ? [
          {
            id: 'ratings',
            label: t('wrapUp.ratings', { rated: w.rated.length, of: w.attended.length }),
            done: registered && w.rated.length === w.attended.length,
          },
        ]
      : []),
    ...(w.evaluated
      ? [
          {
            id: 'evaluations',
            label: t('wrapUp.evaluations', { done: w.evaluated.length, of: w.attended.length }),
            done: registered && w.evaluated.length === w.attended.length,
          },
        ]
      : []),
    ...(me && programme
      ? [
          {
            id: 'logbook',
            label: t('wrapUp.logbook'),
            done: me.flights.some((f) => f.session === session.id),
          },
        ]
      : []),
  ];
  const left = steps.filter((s) => !s.done).length;

  return (
    <section className="stack wrap-up">
      <p>
        <Link to={`/sessions/${session.id}`}>← {session.title}</Link>
      </p>
      <h1>{t('wrapUp.title', { session: session.title })}</h1>
      <p className="muted">{formatSlot(session.start, session.end, locale)}</p>
      {!started ? (
        <p className="hint">{t('wrapUp.notStarted')}</p>
      ) : (
        <>
          <ol className="plain wrap-steps" aria-label={t('wrapUp.steps')}>
            {steps.map((s) => (
              <li key={s.id} className={s.done ? 'done' : ''}>
                <span aria-hidden="true">{s.done ? '✓' : '○'}</span> {s.label}
                <span className="visually-hidden">
                  {' '}
                  · {s.done ? t('wrapUp.done') : t('wrapUp.toDo')}
                </span>
              </li>
            ))}
          </ol>
          <p role="status" className={left ? 'hint' : 'callout'}>
            {left ? tn('wrapUp.left', left) : t('wrapUp.allDone')}
          </p>
          {registered && w.learners.length > 0 && (
            <p>
              <Link className="button" to={`/certificates/new?session=${session.id}`}>
                {t('certs.prepare')}
              </Link>{' '}
              <Link to={`/certificates/file?session=${session.id}`}>{t('file.open')}</Link>
            </p>
          )}
          <Attendance session={session} unmarked={w.unmarked} />
          <FollowUp session={session} />
          {sheet.used && (
            <p>
              <Link className="button secondary" to={`/sessions/${session.id}/sheet`}>
                {t('wrapUp.openSheet')}
              </Link>
            </p>
          )}
          {w.focus.length > 0 && w.attended.length > 0 && (
            <section className="card stack" aria-labelledby="wrap-ratings">
              <h2 id="wrap-ratings">{t('wrapUp.ratingsTitle')}</h2>
              <RatingGrid
                session={session}
                learners={w.attended}
                groups={groupByAptitude(
                  framework,
                  w.focus.flatMap((id) => framework.competencies[id] ?? []),
                )}
              />
            </section>
          )}
          {session.rubric && <RubricPart session={session} />}
          <CheckinResults session={session} />
          {me && programme && <LogbookPart framework={programme} trainer={me} session={session} />}
        </>
      )}
    </section>
  );
}

function RubricPart({ session }: { session: LiveSession }) {
  const { tenantId } = useOrg();
  const rubric = useRuntimeState((r) =>
    session.rubric ? classroomOf(r.state, tenantId).rubrics[session.rubric] : undefined,
  );
  return rubric ? <Evaluations session={session} rubric={rubric} /> : null;
}

/** The learners not marked yet, one tap each, or all present at once. */
function Attendance({ session, unmarked }: { session: LiveSession; unmarked: string[] }) {
  const { t, tn } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const mark = useAction(async (learners: string[], status: AttendanceStatus) => {
    for (const learner of learners) {
      await dispatch(c.mark(userId, tenantId, session.id, { learner, status }));
    }
  });
  const problem = keyProblem(mark.error);
  return (
    <section className="card stack" aria-labelledby="wrap-register">
      <h2 id="wrap-register">{t('wrapUp.registerTitle')}</h2>
      {unmarked.length === 0 ? (
        <p className="muted">
          {t('wrapUp.registerDone')}{' '}
          <Link to={`/sessions/${session.id}`}>{t('wrapUp.editRegister')}</Link>
        </p>
      ) : (
        <>
          <ul className="plain stack">
            {unmarked.map((u) => (
              <li key={u} className="row">
                <span>{name(u)}</span>
                <span
                  className="inline tight"
                  role="group"
                  aria-label={t('register.statusOf', { name: name(u) })}
                >
                  {ATTENDANCE.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="secondary"
                      disabled={mark.pending}
                      onClick={() => void mark.run([u], s)}
                    >
                      {t(`attendance.${s}`)}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p>
            <button
              type="button"
              disabled={mark.pending}
              onClick={() => void mark.run(unmarked, 'present')}
            >
              {tn('wrapUp.allPresent', unmarked.length)}
            </button>
          </p>
        </>
      )}
      {problem ? (
        <p role="alert" className="error">
          {t(problem)}
        </p>
      ) : (
        <ErrorText error={mark.error} />
      )}
    </section>
  );
}

/**
 * What to change next time, as a flight record dated on the session's day. The session's
 * hours count in the logbook on their own, so the record adds none.
 */
function LogbookPart({
  framework,
  trainer,
  session,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  session: LiveSession;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const date = localDay(Date.parse(session.start));
  const recorded = trainer.flights.find((f) => f.session === session.id);
  const carry = carriedOver(trainer);
  const [actionPoint, setActionPoint] = useState(carry?.actionPoint ?? '');
  const [skill, setSkill] = useState(carry?.skill ?? '');
  const hours = (Date.parse(session.end) - Date.parse(session.start)) / 3_600_000;
  const save = useAction(() =>
    dispatch(
      d.flight(userId, tenantId, {
        date,
        teaching: 0,
        deliberate: 0,
        session: session.id,
        ...(skill ? { skill } : {}),
        ...(actionPoint.trim() ? { actionPoint: actionPoint.trim() } : {}),
      }),
    ),
  );
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await save.run();
  };
  if (recorded)
    return (
      <section className="card stack" aria-labelledby="wrap-logbook">
        <h2 id="wrap-logbook">{t('trainers.logbook')}</h2>
        <p role="status">
          {t('wrapUp.logbookSaved', { date: recorded.date })} {recorded.actionPoint}
        </p>
        <p>
          <Link to={personPath(userId, 'coaching')}>{t('wrapUp.openLogbook')}</Link>
        </p>
      </section>
    );
  return (
    <section className="card stack" aria-labelledby="wrap-logbook">
      <h2 id="wrap-logbook">{t('trainers.logbook')}</h2>
      <form className="stack" aria-label={t('wrapUp.logbookForm')} onSubmit={(e) => void submit(e)}>
        <p className="hint">
          {t('wrapUp.logbookNew', {
            date,
            hours: hours.toLocaleString(locale, { maximumFractionDigits: 2 }),
          })}
        </p>
        <label>
          {t('trainers.actionPoint')}
          <input
            required
            maxLength={500}
            value={actionPoint}
            onChange={(e) => setActionPoint(e.target.value)}
          />
        </label>
        {carry && actionPoint === (carry.actionPoint ?? '') && (
          <p className="hint">{t('trainers.carriedOver', { date: carry.date })}</p>
        )}
        <label>
          {t('trainers.skillWorked')}
          <select value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">{t('trainers.noSkill')}</option>
            {framework.skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {text(s.title)}
              </option>
            ))}
          </select>
        </label>
        <p>
          <button type="submit" disabled={save.pending}>
            {t('wrapUp.saveLogbook')}
          </button>{' '}
          <Link to={personPath(userId, 'coaching')}>{t('wrapUp.openLogbook')}</Link>
        </p>
        <ErrorText error={save.error} />
      </form>
    </section>
  );
}
