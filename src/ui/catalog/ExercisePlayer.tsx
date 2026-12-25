import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  catalogDrafts as c,
  catalogOf,
  progressOf,
  type Exercise,
  type FlagSpec,
  type GameResult,
  type GameSpec,
  type QuizSpec,
} from '@/modules/catalog';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { LabPlayer } from '../range/LabPlayer';
import { GameFrame } from './GameFrame';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

interface Props {
  exercise: Exercise;
  /** Language of its texts, when known */
  lang?: string | undefined;
  disabled: boolean;
}

export function ExercisePlayer(props: Props) {
  // Labs run on a range; other kinds are answered in one attempt.
  return props.exercise.kind === 'lab' ? <LabPlayer {...props} /> : <AnswerPlayer {...props} />;
}

function AnswerPlayer({ exercise, lang, disabled }: Props) {
  const { t, tn } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [lastAttempt, setLastAttempt] = useState<string | null>(null);
  const stats = useRuntimeState(
    (r) => progressOf(r.state, tenantId, userId).exercises[exercise.id],
  );
  const grade = useRuntimeState((r) =>
    lastAttempt ? catalogOf(r.state).grades[lastAttempt] : undefined,
  );
  const submit = useAction(async (answer: unknown) => {
    const event = await dispatch(c.attempt(userId, tenantId, exercise.id, answer));
    setLastAttempt(event.id);
  });

  return (
    <article className="card stack" aria-labelledby={`x-${exercise.id}`}>
      <h3 id={`x-${exercise.id}`}>
        <span lang={lang}>{exercise.title}</span>{' '}
        {stats?.passed && <span className="tag">{t('exercise.passed')}</span>}
      </h3>
      {exercise.kind === 'quiz' && (
        <QuizForm
          spec={exercise.spec as QuizSpec}
          lang={lang}
          disabled={disabled || submit.pending}
          onSubmit={submit.run}
        />
      )}
      {exercise.kind === 'flag' && (
        <FlagForm
          spec={exercise.spec as FlagSpec}
          lang={lang}
          disabled={disabled || submit.pending}
          onSubmit={submit.run}
        />
      )}
      {exercise.kind === 'game' && (
        <GamePlay
          title={exercise.title}
          spec={exercise.spec as GameSpec}
          disabled={disabled}
          pending={submit.pending}
          onResult={submit.run}
        />
      )}
      {grade && !grade.success && (
        <p role="status" className="error">
          {t('exercise.failed', { score: Math.round(grade.score * 100) })}
        </p>
      )}
      {grade?.success && (
        <p role="status" className="success">
          {t('exercise.passed')}
        </p>
      )}
      {stats && (
        <p className="hint">
          {tn('exercise.attempts', stats.attempts, { best: Math.round(stats.best * 100) })}
        </p>
      )}
      <ErrorText error={submit.error} />
    </article>
  );
}

/**
 * Each finished round the game reports becomes an attempt. Games often post the same
 * result more than once, so a repeat within one run is dropped, as is anything that
 * arrives while the previous attempt is being recorded.
 */
function GamePlay({
  title,
  spec,
  disabled,
  pending,
  onResult,
}: {
  title: string;
  spec: GameSpec;
  disabled: boolean;
  pending: boolean;
  onResult: (answer: unknown) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const last = useRef('');
  const latest = useRef({ blocked: true, onResult });
  useEffect(() => {
    latest.current = { blocked: pending || disabled, onResult };
  });
  const report = useCallback((result: GameResult, run: number) => {
    const key = `${run}:${JSON.stringify(result)}`;
    if (latest.current.blocked || key === last.current) return;
    last.current = key;
    latest.current.blocked = true;
    void latest.current.onResult(result);
  }, []);
  return (
    <>
      <GameFrame title={title} html={spec.html} height={spec.height} onResult={report} />
      <p className="hint">{t('gameBlock.goal', { score: spec.passScore })}</p>
    </>
  );
}

function QuizForm({
  spec,
  lang,
  disabled,
  onSubmit,
}: {
  spec: QuizSpec;
  lang?: string | undefined;
  disabled: boolean;
  onSubmit: (answer: unknown) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const toggle = (q: string, choice: string, multiple: boolean, on: boolean) =>
    setAnswers((a) => {
      const current = a[q] ?? [];
      const next = multiple
        ? on
          ? [...current, choice]
          : current.filter((x) => x !== choice)
        : [choice];
      return { ...a, [q]: next };
    });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void onSubmit({ answers });
  };
  return (
    <form className="stack" onSubmit={submit}>
      {spec.questions.map((q) => {
        const multiple = q.correct.length > 1;
        return (
          <fieldset key={q.id} className="question" lang={lang}>
            <legend>{q.prompt}</legend>
            {q.choices.map((choice) => (
              <label key={choice.id} className="choice">
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={q.id}
                  checked={(answers[q.id] ?? []).includes(choice.id)}
                  onChange={(e) => toggle(q.id, choice.id, multiple, e.target.checked)}
                />
                {choice.text}
              </label>
            ))}
          </fieldset>
        );
      })}
      <button type="submit" disabled={disabled}>
        {t('exercise.submit')}
      </button>
    </form>
  );
}

function FlagForm({
  spec,
  lang,
  disabled,
  onSubmit,
}: {
  spec: FlagSpec;
  lang?: string | undefined;
  disabled: boolean;
  onSubmit: (answer: unknown) => Promise<boolean>;
}) {
  const { t } = useI18n();
  const [flag, setFlag] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void onSubmit({ flag });
  };
  return (
    <form className="stack" onSubmit={submit}>
      <p lang={lang}>{spec.prompt}</p>
      <label>
        {t('exercise.flag')}
        <input
          value={flag}
          onChange={(e) => setFlag(e.target.value)}
          required
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <button type="submit" disabled={disabled}>
        {t('exercise.submit')}
      </button>
    </form>
  );
}
