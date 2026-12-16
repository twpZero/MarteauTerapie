import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  attachmentOf,
  canEditCourse,
  catalogDrafts as c,
  exerciseOf,
  flagSpec,
  GAME_HEIGHT,
  lessonOf,
  type Block,
  type GameSpec,
  type Lesson,
  type QuizSpec,
} from '@/modules/catalog';
import { ErrorText } from '../common/ErrorText';
import { GameFrame } from './GameFrame';
import { fileSize, readPdf, type PdfFile } from './pdf';
import { GameSource } from './GameSource';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { LabBuilder } from '../range/LabBuilder';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { AlignmentPanel } from '../competency/AlignmentPanel';
import { RequirementBuilder } from '../requirements/RequirementBuilder';
import { useOrg } from '../session/RequireOrg';

export function LessonEditor() {
  const { courseId = '', lessonId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const lesson = useRuntimeState((r) => {
    const l = lessonOf(r.state, tenantId, lessonId);
    return l && l.course === courseId && canEditCourse(r.state, tenantId, userId, courseId)
      ? l
      : undefined;
  });
  if (!lesson) return <NotFound />;
  return <Editor key={lesson.id} lesson={lesson} />;
}

function Editor({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [title, setTitle] = useState(lesson.title);
  const [blocks, setBlocks] = useState<Block[]>(lesson.blocks);
  const [requires, setRequires] = useState(lesson.requires ?? null);
  const [minutes, setMinutes] = useState(lesson.minutes ? String(lesson.minutes) : '');
  const [saved, setSaved] = useState(false);
  // PDFs chosen but not saved yet: they reach the shared log only with the lesson.
  const [uploads, setUploads] = useState<Record<string, PdfFile>>({});
  const [pdfError, setPdfError] = useState<string>();
  const save = useAction(async () => {
    const m = Number.parseInt(minutes, 10);
    for (const b of blocks) {
      const file = b.type === 'pdf' ? uploads[b.attachment] : undefined;
      if (b.type === 'pdf' && file) {
        await dispatch(
          c.addAttachment(userId, tenantId, b.attachment, { lesson: lesson.id, ...file }),
        );
      }
    }
    setUploads({});
    await dispatch(
      c.updateLesson(userId, tenantId, lesson.id, {
        title,
        blocks,
        requires,
        ...(m > 0 ? { minutes: m } : {}),
      }),
    );
    setSaved(true);
  });

  const update = (i: number, patch: Partial<Block>) => {
    setSaved(false);
    setBlocks((b) => b.map((x, j) => (j === i ? ({ ...x, ...patch } as Block) : x)));
  };
  const move = (i: number, by: number) =>
    setBlocks((b) => {
      const next = [...b];
      const [item] = next.splice(i, 1);
      next.splice(i + by, 0, item!);
      return next;
    });
  const add = (block: Block) => {
    setSaved(false);
    setBlocks((b) => [...b, block]);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  const choosePdf = async (file: File | undefined) => {
    if (!file) return;
    const read = await readPdf(file);
    if (typeof read === 'string') {
      setPdfError(t(read === 'too-large' ? 'pdf.tooLarge' : 'pdf.notPdf', { name: file.name }));
      return;
    }
    setPdfError(undefined);
    const attachment = newId('file');
    setUploads((u) => ({ ...u, [attachment]: read }));
    add({
      id: newId('b'),
      type: 'pdf',
      attachment,
      title: read.name.replace(/\.pdf$/i, ''),
    });
  };

  return (
    <section className="stack">
      <p>
        <Link to={`/courses/${lesson.course}/edit`}>← {t('editor.course')}</Link> ·{' '}
        <Link to={`/courses/${lesson.course}/lessons/${lesson.id}`}>{t('common.preview')}</Link>
      </p>
      <h1>{t('editor.lesson')}</h1>
      <form className="stack" onSubmit={submit} aria-label={t('editor.lesson')}>
        <label>
          {t('common.title')}
          <input
            value={title}
            onChange={(e) => {
              setSaved(false);
              setTitle(e.target.value);
            }}
            required
            maxLength={120}
          />
        </label>
        <label>
          {t('editor.minutes')}
          <input
            type="number"
            min={1}
            max={1440}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => {
              setSaved(false);
              setMinutes(e.target.value);
            }}
            aria-describedby="minutes-hint"
          />
        </label>
        <p id="minutes-hint" className="hint">
          {t('editor.minutesHint')}
        </p>
        <RequirementBuilder
          legend={t('editor.requires')}
          value={requires}
          onChange={(r) => {
            setSaved(false);
            setRequires(r);
          }}
          exclude={lesson.id}
        />
        <h2>{t('editor.blocks')}</h2>
        {blocks.map((block, i) => (
          <fieldset key={block.id} className="card stack">
            <legend className="visually-hidden">
              {t('editor.blocks')} {i + 1}
            </legend>
            <BlockFields
              block={block}
              upload={block.type === 'pdf' ? uploads[block.attachment] : undefined}
              onChange={(patch) => update(i, patch)}
            />
            <span className="inline">
              <button
                type="button"
                className="secondary"
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                {t('common.moveUp')}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={i === blocks.length - 1}
                onClick={() => move(i, 1)}
              >
                {t('common.moveDown')}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setBlocks((b) => b.filter((_, j) => j !== i))}
              >
                {t('common.delete')}
              </button>
            </span>
          </fieldset>
        ))}
        <div className="inline">
          <button
            type="button"
            className="secondary"
            onClick={() => add({ id: newId('b'), type: 'text', markdown: '' })}
          >
            {t('editor.addText')}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => add({ id: newId('b'), type: 'video', url: '' })}
          >
            {t('editor.addVideo')}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              add({
                id: newId('b'),
                type: 'game',
                title: '',
                html: '',
                height: GAME_HEIGHT.initial,
              })
            }
          >
            {t('gameBlock.addBlock')}
          </button>
          <label className="button secondary file-button">
            {t('pdf.add')}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="visually-hidden"
              onChange={(e) => {
                void choosePdf(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <button type="submit" disabled={save.pending}>
            {t('editor.saveLesson')}
          </button>
          {saved && <span role="status">{t('common.saved')}</span>}
        </div>
        <p className="hint">{t('pdf.hint')}</p>
        {pdfError && (
          <p className="error" role="alert">
            {pdfError}
          </p>
        )}
        <ErrorText error={save.error} />
      </form>
      <Exercises lesson={lesson} />
      <AlignmentPanel target={{ kind: 'lesson', id: lesson.id }} />
    </section>
  );
}

function BlockFields({
  block,
  upload,
  onChange,
}: {
  block: Block;
  upload?: PdfFile | undefined;
  onChange: (patch: Partial<Block>) => void;
}) {
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const saved = useRuntimeState((r) =>
    block.type === 'pdf' ? attachmentOf(r.state, tenantId, block.attachment) : undefined,
  );
  switch (block.type) {
    case 'pdf': {
      const file = upload ?? saved;
      return (
        <>
          <label>
            {t('pdf.title')}
            <input
              value={block.title}
              onChange={(e) => onChange({ title: e.target.value })}
              required
              maxLength={120}
            />
          </label>
          {file && (
            <p className="hint">
              {file.name} · {fileSize(file.size, locale)}
              {upload && ` · ${t('pdf.pending')}`}
            </p>
          )}
        </>
      );
    }
    case 'text':
      return (
        <label>
          {t('editor.text')}
          <textarea
            rows={8}
            value={block.markdown}
            onChange={(e) => onChange({ markdown: e.target.value })}
            maxLength={20000}
          />
        </label>
      );
    case 'video':
      return (
        <>
          <label>
            {t('editor.videoUrl')}
            <input
              type="url"
              pattern="https://.*"
              value={block.url}
              onChange={(e) => onChange({ url: e.target.value })}
              required
            />
          </label>
          <label>
            {t('editor.videoTitle')}
            <input
              value={block.title ?? ''}
              onChange={(e) => onChange({ title: e.target.value })}
            />
          </label>
        </>
      );
    case 'game':
      return (
        <>
          <label>
            {t('gameBlock.title')}
            <input
              value={block.title}
              onChange={(e) => onChange({ title: e.target.value })}
              required
              maxLength={120}
            />
          </label>
          <GameSource
            html={block.html}
            height={block.height}
            onHtml={(html) => onChange({ html })}
            onHeight={(height) => onChange({ height })}
          />
          {block.html.trim() && (
            <details>
              <summary>{t('gameBlock.tryIt')}</summary>
              <GameFrame
                title={block.title || t('gameBlock.untitled')}
                html={block.html}
                height={block.height}
              />
            </details>
          )}
        </>
      );
  }
}

function Exercises({ lesson }: { lesson: Lesson }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const exercises = useRuntimeState((r) =>
    lesson.exercises.map((id) => exerciseOf(r.state, tenantId, id)!),
  );
  const [adding, setAdding] = useState<'quiz' | 'flag' | 'game' | 'lab' | null>(null);
  const remove = useAction(dispatch);
  return (
    <section className="stack" aria-labelledby="exercises-title">
      <h2 id="exercises-title">{t('lesson.exercises')}</h2>
      <ul className="plain">
        {exercises.map((x) => (
          <li key={x.id} className="row card">
            <span>
              {x.title} <span className="muted">({x.kind})</span>
            </span>
            <button
              type="button"
              className="secondary"
              onClick={() => void remove.run(c.removeExercise(userId, tenantId, x.id))}
            >
              {t('common.delete')}
            </button>
          </li>
        ))}
      </ul>
      <ErrorText error={remove.error} />
      <div className="inline">
        <button type="button" className="secondary" onClick={() => setAdding('quiz')}>
          {t('editor.addQuiz')}
        </button>
        <button type="button" className="secondary" onClick={() => setAdding('flag')}>
          {t('editor.addFlag')}
        </button>
        <button type="button" className="secondary" onClick={() => setAdding('game')}>
          {t('gameBlock.addExercise')}
        </button>
        <button type="button" className="secondary" onClick={() => setAdding('lab')}>
          {t('lab.add')}
        </button>
      </div>
      {adding === 'quiz' && <QuizBuilder lesson={lesson} onDone={() => setAdding(null)} />}
      {adding === 'flag' && <FlagBuilder lesson={lesson} onDone={() => setAdding(null)} />}
      {adding === 'game' && <GameBuilder lesson={lesson} onDone={() => setAdding(null)} />}
      {adding === 'lab' && <LabBuilder lesson={lesson} onDone={() => setAdding(null)} />}
    </section>
  );
}

/** "*Correct answer" lines mark the right choices. */
export function parseChoices(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const choices = lines.map((l, i) => ({ id: `c${i + 1}`, text: l.replace(/^\*\s*/, '') }));
  const correct = lines.flatMap((l, i) => (l.startsWith('*') ? [`c${i + 1}`] : []));
  return { choices, correct };
}

function QuizBuilder({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [title, setTitle] = useState('');
  const [passScore, setPassScore] = useState(100);
  const [questions, setQuestions] = useState([{ prompt: '', choices: '' }]);
  const save = useAction(async () => {
    const spec: QuizSpec = {
      passScore: passScore / 100,
      questions: questions.map((q, i) => ({
        id: `q${i + 1}`,
        prompt: q.prompt,
        ...parseChoices(q.choices),
      })),
    };
    await dispatch(
      c.createExercise(userId, tenantId, lesson.id, newId('ex'), { title, kind: 'quiz', spec }),
    );
    onDone();
  });
  const set = (i: number, patch: Partial<{ prompt: string; choices: string }>) =>
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('editor.addQuiz')}>
      <label>
        {t('editor.exerciseTitle')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('editor.passScore')}
        <input
          type="number"
          min={0}
          max={100}
          value={passScore}
          onChange={(e) => setPassScore(Number(e.target.value))}
        />
      </label>
      {questions.map((q, i) => (
        <fieldset key={i} className="stack">
          <legend>
            {t('editor.question')} {i + 1}
          </legend>
          <label>
            {t('editor.question')}
            <input value={q.prompt} onChange={(e) => set(i, { prompt: e.target.value })} required />
          </label>
          <label>
            {t('editor.choices')}
            <textarea
              rows={4}
              value={q.choices}
              onChange={(e) => set(i, { choices: e.target.value })}
              required
            />
          </label>
        </fieldset>
      ))}
      <div className="inline">
        <button
          type="button"
          className="secondary"
          onClick={() => setQuestions((qs) => [...qs, { prompt: '', choices: '' }])}
        >
          {t('editor.addQuestion')}
        </button>
        <button type="submit" disabled={save.pending}>
          {t('editor.saveExercise')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function FlagBuilder({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [flag, setFlag] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const save = useAction(async () => {
    const spec = flagSpec(prompt, flag, newId('salt', 16), caseSensitive);
    await dispatch(
      c.createExercise(userId, tenantId, lesson.id, newId('ex'), { title, kind: 'flag', spec }),
    );
    onDone();
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('editor.addFlag')}>
      <label>
        {t('editor.exerciseTitle')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('editor.prompt')}
        <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} required />
      </label>
      <label>
        {t('editor.flagValue')}
        <input value={flag} onChange={(e) => setFlag(e.target.value)} required autoComplete="off" />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={caseSensitive}
          onChange={(e) => setCaseSensitive(e.target.checked)}
        />
        {t('editor.caseSensitive')}
      </label>
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {t('editor.saveExercise')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function GameBuilder({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [height, setHeight] = useState<number>(GAME_HEIGHT.initial);
  const [passScore, setPassScore] = useState(100);
  const save = useAction(async () => {
    const spec: GameSpec = { html, height, passScore };
    await dispatch(
      c.createExercise(userId, tenantId, lesson.id, newId('ex'), { title, kind: 'game', spec }),
    );
    onDone();
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('gameBlock.addExercise')}>
      <label>
        {t('editor.exerciseTitle')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <GameSource html={html} height={height} onHtml={setHtml} onHeight={setHeight} scored />
      <label>
        {t('editor.passScore')}
        <input
          type="number"
          min={0}
          max={100}
          value={passScore}
          onChange={(e) => setPassScore(Number(e.target.value))}
          aria-describedby="game-pass-hint"
        />
      </label>
      <p id="game-pass-hint" className="hint">
        {t('gameBlock.passHint')}
      </p>
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {t('editor.saveExercise')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}
