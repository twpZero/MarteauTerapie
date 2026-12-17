import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ATTENDANCE,
  canRunSession,
  classroomDrafts as c,
  classroomOf,
  sessionOf,
  type AttendanceStatus,
  type LiveSession,
} from '@/modules/classroom';
import { groupByAptitude } from '@/modules/competency';
import { taughtBetween } from '@/modules/stats';
import {
  activeTrainer,
  carriedOver,
  localDay,
  mondayOf,
  trainersDrafts as d,
  weekSpan,
  type LogEntryPayload,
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
import { useProgramme, useText } from '../trainers/useTrainers';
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
  const week = mondayOf(localDay(Date.parse(session.start)));
  const [opened] = useState(() => Date.now());
  const started = opened >= Date.parse(session.start);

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
      ? [{ id: 'logbook', label: t('wrapUp.logbook'), done: !!me.log[week]?.actionPoint }]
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
          <Attendance session={session} unmarked={w.unmarked} />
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
          {me && programme && <LogbookPart framework={programme} trainer={me} week={week} />}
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

/** What to change next time, written into the logbook week of the session. */
function LogbookPart({
  framework,
  trainer,
  week,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
  week: string;
}) {
  const { t, tn, locale } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const entry = trainer.log[week];
  const taught = useRuntimeState((r) => {
    const [from, to] = weekSpan(week);
    return taughtBetween(r.state, tenantId, userId, from, to, Date.now());
  });
  const carry = entry ? undefined : carriedOver(trainer, week);
  const [actionPoint, setActionPoint] = useState(entry?.actionPoint ?? carry?.actionPoint ?? '');
  const [skill, setSkill] = useState(entry?.skill ?? carry?.skill ?? '');
  const [saved, setSaved] = useState(false);
  const save = useAction(() => {
    const kept: LogEntryPayload = entry
      ? {
          week,
          teaching: entry.teaching,
          deliberate: entry.deliberate,
          ...(entry.evidence ? { evidence: entry.evidence } : {}),
          ...(entry.measures ? { measures: entry.measures } : {}),
          ...(entry.note ? { note: entry.note } : {}),
        }
      : { week, teaching: Math.round(taught.hours * 100) / 100, deliberate: 0 };
    return dispatch(
      d.log(userId, tenantId, {
        ...kept,
        ...(skill ? { skill } : {}),
        ...(actionPoint.trim() ? { actionPoint: actionPoint.trim() } : {}),
      }),
    );
  });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    if (await save.run()) setSaved(true);
  };
  return (
    <section className="card stack" aria-labelledby="wrap-logbook">
      <h2 id="wrap-logbook">{t('trainers.logbook')}</h2>
      <form className="stack" aria-label={t('wrapUp.logbookForm')} onSubmit={(e) => void submit(e)}>
        <p className="hint">
          {entry
            ? t('wrapUp.logbookExisting', { week })
            : tn('wrapUp.logbookNew', taught.sessions, {
                week,
                hours: taught.hours.toLocaleString(locale, { maximumFractionDigits: 2 }),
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
          <p className="hint">{t('trainers.carriedOver', { week: carry.week })}</p>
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
          <Link to={`/trainers/${userId}`}>{t('wrapUp.openLogbook')}</Link>
        </p>
        {saved && <p role="status">{t('common.saved')}</p>}
        <ErrorText error={save.error} />
      </form>
    </section>
  );
}
