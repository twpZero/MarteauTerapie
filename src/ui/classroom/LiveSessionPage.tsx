import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { assessmentDrafts as a, focusOf, ratingsIn, RATINGS } from '@/modules/assessment';
import {
  ATTENDANCE,
  canRunSession,
  classroomDrafts as c,
  classroomOf,
  latestEvaluation,
  learnersOf,
  sessionOf,
  type AttendanceRecord,
  type AttendanceStatus,
  type LiveSession,
  type Rubric,
} from '@/modules/classroom';
import { useRatingLabel } from '../assessment/ratingLabel';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { keyProblem } from './keys';
import { EvaluationForm } from './Rubrics';
import { formatSlot } from './time';

const pinKey = (session: string) => `mt.live.pins.${session}`;

function readPins(session: string): string[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(pinKey(session)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** One screen for the teacher during a session: a card per learner, everything one tap away. */
export function LiveSessionPage() {
  const { sessionId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const session = useRuntimeState((r) => {
    const s = sessionOf(r.state, tenantId, sessionId);
    return s && !s.cancelled && canRunSession(r.state, tenantId, userId, s) ? s : undefined;
  });
  if (!session) return <NotFound />;
  return <Live key={session.id} session={session} />;
}

function Live({ session }: { session: LiveSession }) {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const learners = useRuntimeState((r) => learnersOf(r.state, session));
  const records = useRuntimeState(
    (r) => classroomOf(r.state, tenantId).attendance[session.id] ?? {},
  );
  const rubric = useRuntimeState((r) =>
    session.rubric ? classroomOf(r.state, tenantId).rubrics[session.rubric] : undefined,
  );
  const focus = useRuntimeState((r) => focusOf(r.state, tenantId, session));
  const [pins, setPins] = useState(() => readPins(session.id));
  const [opened] = useState(() => Date.now());
  const started = opened >= Date.parse(session.start);
  const cards = useRef(new Map<string, HTMLElement>());

  const togglePin = (u: string) => {
    const next = pins.includes(u) ? pins.filter((x) => x !== u) : [...pins, u];
    setPins(next);
    localStorage.setItem(pinKey(session.id), JSON.stringify(next));
  };
  const ordered = [...learners].sort(
    (x, y) =>
      Number(pins.includes(y)) - Number(pins.includes(x)) || name(x).localeCompare(name(y), locale),
  );
  const unmarked = learners.filter((u) => !records[u]).length;

  return (
    <section className="stack">
      <p>
        <Link to={`/sessions/${session.id}`}>← {session.title}</Link>
      </p>
      <h1>{t('live.title', { session: session.title })}</h1>
      <p className="muted">
        {formatSlot(session.start, session.end, locale)} ·{' '}
        {ATTENDANCE.map(
          (s) =>
            `${t(`attendance.${s}`)}: ${learners.filter((u) => records[u]?.status === s).length}`,
        ).join(' · ')}{' '}
        · {tn('live.unmarked', unmarked)}
      </p>
      <p className="inline">
        <Link className="button secondary" to={`/sessions/${session.id}/sign-in`}>
          {t('signin.open')}
        </Link>
        {started && (
          <Link className="button secondary" to={`/sessions/${session.id}/wrap-up`}>
            {t('wrapUp.open')}
          </Link>
        )}
      </p>
      {learners.length === 0 ? (
        <p className="hint">{t('register.noLearners')}</p>
      ) : (
        <div className="live">
          <nav className="live-list card" aria-label={t('live.learners')}>
            <ul className="plain">
              {ordered.map((u) => {
                const status = records[u]?.status;
                return (
                  <li key={u}>
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        const card = cards.current.get(u);
                        card?.scrollIntoView?.({ block: 'start' });
                        card?.focus();
                      }}
                    >
                      {pins.includes(u) && <span aria-hidden="true">★ </span>}
                      {name(u)}
                    </button>{' '}
                    <span className={`tag status-${status ?? 'none'}`}>
                      {status ? t(`attendance.short.${status}`) : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="live-cards">
            {ordered.map((u) => (
              <LearnerCard
                key={u}
                ref={(el) => {
                  if (el) cards.current.set(u, el);
                  else cards.current.delete(u);
                }}
                session={session}
                learner={u}
                record={records[u]}
                rubric={rubric}
                focus={focus}
                started={started}
                now={opened}
                pinned={pins.includes(u)}
                onPin={() => togglePin(u)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

interface CardProps {
  ref: (el: HTMLElement | null) => void;
  session: LiveSession;
  learner: string;
  record: AttendanceRecord | undefined;
  rubric: Rubric | undefined;
  focus: string[];
  started: boolean;
  now: number;
  pinned: boolean;
  onPin: () => void;
}

function LearnerCard({
  ref,
  session,
  learner,
  record,
  rubric,
  focus,
  started,
  now,
  pinned,
  onPin,
}: CardProps) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const framework = useFramework();
  const loc = useLocalized();
  const label = useRatingLabel();
  const who = name(learner);
  const evaluation = useRuntimeState((r) =>
    latestEvaluation(classroomOf(r.state, tenantId).evaluations, session.id, learner),
  );
  const ratings = useRuntimeState((r) => ratingsIn(r.state, tenantId, session.id, learner));
  const [note, setNote] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const noteText = note ?? record?.note ?? '';

  // One at a time, each starting from what the last one saved: a tap on the attendance
  // while the note is being saved must not put the old note back.
  const runtime = useRuntime();
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const mark = (change: { status?: AttendanceStatus; text?: string }) => {
    const next = queue.current.catch(() => {}).then(() => markNow(change));
    queue.current = next;
    return next;
  };
  const markNow = (change: { status?: AttendanceStatus; text?: string }) => {
    const record = classroomOf(runtime.state, tenantId).attendance[session.id]?.[learner];
    const status = change.status ?? record!.status;
    const text = change.text ?? record?.note ?? '';
    const late = status === 'late' ? (record?.minutesLate ?? minutesSinceStart()) : undefined;
    const attended = status === 'present' || status === 'late';
    return dispatch(
      c.mark(userId, tenantId, session.id, {
        learner,
        status,
        ...(late && late > 0 ? { minutesLate: late } : {}),
        ...(attended && record?.minutesLeftEarly
          ? { minutesLeftEarly: record.minutesLeftEarly }
          : {}),
        ...(text.trim() ? { note: text.trim() } : {}),
      }),
    );
  };
  /** Late by the clock, only while the session is on: a register filled afterwards has no clock. */
  const minutesSinceStart = () =>
    now >= Date.parse(session.start) && now <= Date.parse(session.end)
      ? Math.max(1, Math.round((now - Date.parse(session.start)) / 60_000))
      : undefined;
  const attend = useAction((status: AttendanceStatus) => mark({ status }));
  const saveNote = useAction(async () => {
    await mark({ text: noteText });
    // What was typed while saving stays
    setNote((now) => (now === noteText ? null : now));
  });
  const rate = useAction((item: string, rating: number) =>
    dispatch(
      a.rate(userId, tenantId, session.id, {
        learner,
        ratings: { [item]: rating as 0 | 1 | 2 | 3 | 4 },
      }),
    ),
  );
  const error = attend.error ?? saveNote.error ?? rate.error;
  const problem = keyProblem(error);

  return (
    <article
      ref={ref}
      tabIndex={-1}
      className={`card stack live-card${pinned ? ' pinned' : ''}`}
      aria-label={who}
    >
      <div className="row">
        <h2>{who}</h2>
        <span className="inline">
          {evaluation && (
            <span className="tag">
              {t('evaluation.score', { score: Math.round(evaluation.score * 100) })}
            </span>
          )}
          <button
            type="button"
            className="secondary"
            aria-pressed={pinned}
            aria-label={t('live.pin', { name: who })}
            onClick={onPin}
          >
            {pinned ? '★' : '☆'}
          </button>
        </span>
      </div>
      <div className="inline" role="group" aria-label={t('register.statusOf', { name: who })}>
        {ATTENDANCE.map((s) => (
          <button
            key={s}
            type="button"
            className={record?.status === s ? '' : 'secondary'}
            aria-pressed={record?.status === s}
            disabled={attend.pending}
            onClick={() => void attend.run(s)}
          >
            {t(`attendance.${s}`)}
          </button>
        ))}
        {record?.minutesLate && (
          <span className="muted">{t('register.minutes', { n: record.minutesLate })}</span>
        )}
      </div>
      <div className="inline">
        <label className="grow">
          {t('register.noteOf', { name: who })}
          <input value={noteText} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button
          type="button"
          className="secondary"
          disabled={!record || note === null || saveNote.pending}
          onClick={() => void saveNote.run()}
        >
          {t('live.saveNote')}
        </button>
      </div>
      {!record && note !== null && <p className="hint">{t('live.noteNeedsStatus')}</p>}
      {rubric &&
        (evaluating ? (
          <EvaluationForm
            rubric={rubric}
            label={t('evaluation.of', { name: who })}
            {...(evaluation ? { initial: evaluation } : {})}
            onCancel={() => setEvaluating(false)}
            onSave={async (scores, comment) => {
              await dispatch(
                c.evaluate(userId, tenantId, evaluation?.id ?? newId('eval'), {
                  learner,
                  rubric: rubric.id,
                  session: session.id,
                  scores,
                  ...(comment.trim() ? { comment: comment.trim() } : {}),
                }),
              );
              setEvaluating(false);
            }}
          />
        ) : (
          <p>
            <button type="button" className="secondary" onClick={() => setEvaluating(true)}>
              {t('evaluation.evaluate', { name: who })}
            </button>
          </p>
        ))}
      {focus.length > 0 && started && (
        <ul className="plain live-ratings" aria-label={t('live.ratingsOf', { name: who })}>
          {focus.map((id) => {
            const item = loc.name(framework.competencies[id], id);
            const current = ratings[id]?.rating ?? 0;
            return (
              <li key={id} className="row">
                <span>{item}</span>
                <span className="inline tight">
                  {RATINGS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`rating-cell r${current >= n ? n : 0}`}
                      aria-pressed={current === n}
                      aria-label={t('live.rate', { item, rating: label(n) })}
                      title={label(n)}
                      disabled={rate.pending}
                      onClick={() => void rate.run(id, current === n ? 0 : n)}
                    >
                      {n}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {problem ? (
        <p role="alert" className="error">
          {t(problem)}
        </p>
      ) : (
        <ErrorText error={error} />
      )}
    </article>
  );
}
