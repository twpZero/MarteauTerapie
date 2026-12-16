import { useEffect, useState, type FormEvent } from 'react';
import { catalogOf, progressOf, type Exercise } from '@/modules/catalog';
import {
  labProgressOf,
  labScore,
  openLab,
  pointsFor,
  rangeDrafts as r,
  type Lab,
  type LabObjective,
  type LabSession,
  type LabSpec,
  type RangeConnector,
  type StopReason,
} from '@/modules/range';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useConnector } from './RangesProvider';
import { Terminal } from './Terminal';
import { useLearningActivity } from '../time/LearningClock';

/** Current time, ticking every second while `on`. */
function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [on]);
  return now;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Live state of the lab on its range; undefined while asking. */
function useSession(connector: RangeConnector | undefined, lab: Lab | undefined) {
  // Kept with the session id it belongs to, so a new lab never shows an old answer.
  const [known, setKnown] = useState<LabSession | undefined>();
  const id = lab?.session;
  useEffect(() => {
    if (!connector || !id) return;
    let live = true;
    const gone: LabSession = { id, scenario: '', state: 'gone', access: { kind: 'url', url: '' } };
    connector
      .status(id)
      .then((s) => live && setKnown({ ...s, id }))
      .catch(() => live && setKnown(gone));
    return () => {
      live = false;
    };
  }, [connector, id]);
  return [known?.id === id ? known : undefined, setKnown] as const;
}

export function LabPlayer({ exercise, disabled }: { exercise: Exercise; disabled: boolean }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const spec = exercise.spec as LabSpec;
  const connector = useConnector(tenantId, spec.range);
  const lab = useRuntimeState((x) => openLab(x.state, tenantId, userId, exercise.id));
  const progress = useRuntimeState((x) => labProgressOf(x.state, tenantId, userId, exercise.id));
  const passed = useRuntimeState(
    (x) => progressOf(x.state, tenantId, userId).exercises[exercise.id]?.passed ?? false,
  );
  const [session, setSession] = useSession(connector, lab);
  const now = useNow(!!lab);
  const score = labScore(spec, progress);
  const expired = !!lab && now >= Date.parse(lab.expiresAt);
  const running = !!lab && !expired && session?.state === 'running';
  const course = useRuntimeState((x) => catalogOf(x.state).lessons[exercise.lesson]?.course);
  useLearningActivity(
    running && course
      ? { activity: 'lab', course, lesson: exercise.lesson, exercise: exercise.id }
      : undefined,
  );

  const start = useAction(async (reason?: StopReason) => {
    if (!connector) return;
    if (lab && reason) await dispatch(r.stop(userId, tenantId, lab.id, reason));
    const s = await connector.startLab({
      scenario: spec.scenario,
      tenant: tenantId,
      user: userId,
      minutes: spec.timeLimit,
    });
    try {
      await dispatch(
        r.start(userId, tenantId, newId('lab'), {
          exercise: exercise.id,
          range: spec.range,
          scenario: spec.scenario,
          session: s.id,
          minutes: spec.timeLimit,
        }),
      );
      setSession(s);
    } catch (error) {
      await connector.stopLab(s.id).catch(() => undefined);
      throw error;
    }
  });
  const stop = useAction(async () => {
    if (!lab) return;
    await connector?.stopLab(lab.session).catch(() => undefined);
    await dispatch(r.stop(userId, tenantId, lab.id));
  });

  const titleId = `x-${exercise.id}`;
  return (
    <article className="card stack lab" aria-labelledby={titleId}>
      <h3 id={titleId}>
        {exercise.title} {passed && <span className="tag">{t('exercise.passed')}</span>}
      </h3>
      {spec.briefing && <p className="lab__briefing">{spec.briefing}</p>}
      <p className="hint">
        {t('lab.rules', {
          pass: Math.round(spec.passScore * 100),
          minutes: spec.timeLimit,
        })}
      </p>
      <p>
        <strong>{t('lab.score', { earned: score.earned, total: score.total })}</strong>
      </p>

      <Objectives
        spec={spec}
        exercise={exercise.id}
        lab={running ? lab : undefined}
        connector={connector}
      />

      {!connector && <p className="error">{t('lab.noRange')}</p>}
      {connector && !lab && (
        <div className="inline">
          <button
            type="button"
            onClick={() => void start.run()}
            disabled={disabled || start.pending}
          >
            {start.pending ? t('lab.starting') : t('lab.start')}
          </button>
        </div>
      )}
      {connector &&
        lab &&
        (expired || session?.state === 'gone' || session?.state === 'stopped') && (
          <div className="stack">
            <p role="status">{expired ? t('lab.expired') : t('lab.lost')}</p>
            <div className="inline">
              <button
                type="button"
                onClick={() => void start.run(expired ? 'expired' : 'lost')}
                disabled={disabled || start.pending}
              >
                {start.pending ? t('lab.starting') : t('lab.restart')}
              </button>
            </div>
          </div>
        )}
      {connector && lab && !expired && !session && <p aria-busy="true">{t('lab.connecting')}</p>}
      {connector && lab && running && session && (
        <section className="stack" aria-label={t('lab.machine')}>
          <div className="row">
            <span role="timer" aria-label={t('lab.timeLeft')}>
              {t('lab.left', { time: clock(Date.parse(lab.expiresAt) - now) })}
            </span>
            <button
              type="button"
              className="secondary"
              onClick={() => void stop.run()}
              disabled={stop.pending}
            >
              {t('lab.stop')}
            </button>
          </div>
          {session.access.kind === 'terminal' ? (
            <Terminal
              connector={connector}
              session={session.id}
              prompt={session.access.prompt}
              motd={session.access.motd}
            />
          ) : (
            <a href={session.access.url} target="_blank" rel="noreferrer">
              {t('lab.open')}
            </a>
          )}
        </section>
      )}
      <ErrorText error={start.error ?? stop.error} />
    </article>
  );
}

function Objectives({
  spec,
  exercise,
  lab,
  connector,
}: {
  spec: LabSpec;
  exercise: string;
  lab: Lab | undefined;
  connector: RangeConnector | undefined;
}) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const progress = useRuntimeState((x) => labProgressOf(x.state, tenantId, userId, exercise));
  return (
    <section aria-label={t('lab.objectives')}>
      <h4>{t('lab.objectives')}</h4>
      <ol className="objectives">
        {spec.objectives.map((o) => (
          <ObjectiveItem
            key={o.id}
            objective={o}
            met={progress.passed[o.id]}
            hinted={o.id in progress.hints}
            lab={lab}
            connector={connector}
          />
        ))}
      </ol>
    </section>
  );
}

function ObjectiveItem({
  objective: o,
  met,
  hinted,
  lab,
  connector,
}: {
  objective: LabObjective;
  met: number | undefined;
  hinted: boolean;
  lab: Lab | undefined;
  connector: RangeConnector | undefined;
}) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const { tenantId, userId, dispatch } = useOrg();
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<'met' | 'wrong' | null>(null);
  const done = met !== undefined;
  const isMet = () =>
    lab ? o.id in labProgressOf(runtime.state, tenantId, userId, lab.exercise).passed : false;

  const submit = useAction(async () => {
    if (!lab) return;
    await dispatch(r.submit(userId, tenantId, lab, o.id, answer));
    const ok = isMet();
    setResult(ok ? 'met' : 'wrong');
    if (ok) setAnswer('');
  });
  const check = useAction(async () => {
    if (!lab || !connector) return;
    const verdict = await connector.check(lab.session, o.id);
    await dispatch(r.verdict(userId, tenantId, lab, o.id, verdict.correct));
    setResult(isMet() ? 'met' : 'wrong');
  });
  const hint = useAction(async () => {
    if (lab) await dispatch(r.revealHint(userId, tenantId, lab, o.id));
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit.run();
  };

  return (
    <li className={`objective${done ? ' is-done' : ''}`}>
      <div className="row">
        <span>
          {done && <span aria-hidden="true">✓ </span>}
          {o.title}
        </span>
        <span className="muted">
          {done
            ? t('lab.met', { points: met })
            : t('lab.points', { points: pointsFor(o.points, hinted) })}
        </span>
      </div>
      {o.hint && hinted && <p className="hint">{t('lab.hintText', { hint: o.hint })}</p>}
      {!done && lab && (
        <div className="inline">
          {o.check.kind === 'flag' ? (
            <form className="inline" onSubmit={onSubmit}>
              <input
                aria-label={t('lab.answerFor', { title: o.title })}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                required
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" disabled={submit.pending}>
                {t('exercise.submit')}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => void check.run()}
              disabled={check.pending}
              aria-label={t('lab.checkFor', { title: o.title })}
            >
              {t('lab.check')}
            </button>
          )}
          {o.hint && !hinted && (
            <button
              type="button"
              className="secondary"
              onClick={() => void hint.run()}
              disabled={hint.pending}
              aria-label={t('lab.hintFor', { title: o.title })}
            >
              {t('lab.hint')}
            </button>
          )}
        </div>
      )}
      {result && (
        <p role="status" className={result === 'met' ? 'success' : 'error'}>
          {result === 'met'
            ? t('lab.correct')
            : o.check.kind === 'flag'
              ? t('lab.wrong')
              : t('lab.notYet')}
        </p>
      )}
      <ErrorText error={submit.error ?? check.error ?? hint.error} />
    </li>
  );
}
