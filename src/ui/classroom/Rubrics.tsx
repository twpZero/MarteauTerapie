import { useState, type FormEvent } from 'react';
import {
  classroomDrafts as c,
  classroomOf,
  rubricScore,
  type Criterion,
  type Rubric,
  type RubricInput,
} from '@/modules/classroom';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { keyProblem } from './keys';

/** Criteria and their levels, as learners and teachers see them. */
export function RubricView({
  rubric,
  scores,
}: {
  rubric: RubricInput;
  scores?: Record<string, string>;
}) {
  const { t } = useI18n();
  return (
    <table className="table rubric">
      <caption>{rubric.title}</caption>
      <thead>
        <tr>
          <th scope="col">{t('rubrics.criterion')}</th>
          <th scope="col">{t('rubrics.weight')}</th>
          <th scope="col">{t('rubrics.levels')}</th>
        </tr>
      </thead>
      <tbody>
        {rubric.criteria.map((cr) => (
          <tr key={cr.id}>
            <th scope="row">
              {cr.title}
              {cr.description && <div className="hint">{cr.description}</div>}
            </th>
            <td>{cr.weight}</td>
            <td>
              <ul className="plain">
                {cr.levels.map((l) => (
                  <li key={l.id} className={scores?.[cr.id] === l.id ? 'chosen' : undefined}>
                    {scores?.[cr.id] === l.id && <span className="visually-hidden">✓ </span>}
                    {l.label} ({l.points})
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** "4 Rigorous" lines -> levels. */
export function parseLevels(text: string) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      const m = /^(-?\d+(?:[.,]\d+)?)\s+(.+)$/.exec(line);
      return {
        id: `l${i + 1}`,
        label: (m ? m[2]! : line).trim(),
        points: m ? Number(m[1]!.replace(',', '.')) : Number.NaN,
      };
    });
}

const levelsText = (cr: Criterion) => cr.levels.map((l) => `${l.points} ${l.label}`).join('\n');

interface Draft {
  id: string;
  title: string;
  description: string;
  weight: number;
  levels: string;
}

function RubricEditor({ rubric, onDone }: { rubric?: Rubric; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [title, setTitle] = useState(rubric?.title ?? '');
  const [description, setDescription] = useState(rubric?.description ?? '');
  const [criteria, setCriteria] = useState<Draft[]>(
    rubric?.criteria.map((cr) => ({
      id: cr.id,
      title: cr.title,
      description: cr.description ?? '',
      weight: cr.weight,
      levels: levelsText(cr),
    })) ?? [
      { id: 'c1', title: '', description: '', weight: 1, levels: t('rubrics.levelsExample') },
    ],
  );
  const save = useAction(async () => {
    const input: RubricInput = {
      title,
      ...(description.trim() ? { description } : {}),
      criteria: criteria.map((cr) => ({
        id: cr.id,
        title: cr.title,
        ...(cr.description.trim() ? { description: cr.description } : {}),
        weight: cr.weight,
        levels: parseLevels(cr.levels),
      })),
    };
    await dispatch(c.saveRubric(userId, tenantId, rubric?.id ?? newId('rubric'), input));
    onDone();
  });
  const set = (i: number, patch: Partial<Draft>) =>
    setCriteria((all) => all.map((cr, j) => (j === i ? { ...cr, ...patch } : cr)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('rubrics.editor')}>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('sessions.description')}
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      {criteria.map((cr, i) => (
        <fieldset key={cr.id} className="stack">
          <legend>{t('rubrics.criterionN', { n: i + 1 })}</legend>
          <label>
            {t('rubrics.criterion')}
            <input
              value={cr.title}
              onChange={(e) => set(i, { title: e.target.value })}
              required
              maxLength={200}
            />
          </label>
          <label>
            {t('rubrics.weight')}
            <input
              type="number"
              min={0.5}
              max={100}
              step={0.5}
              value={cr.weight}
              onChange={(e) => set(i, { weight: Number(e.target.value) })}
            />
          </label>
          <label>
            {t('rubrics.levels')}
            <textarea
              rows={4}
              value={cr.levels}
              onChange={(e) => set(i, { levels: e.target.value })}
              aria-describedby="levels-hint"
              required
            />
          </label>
          <label>
            {t('rubrics.criterionHelp')}
            <input
              value={cr.description}
              onChange={(e) => set(i, { description: e.target.value })}
              maxLength={1000}
            />
          </label>
          {criteria.length > 1 && (
            <button
              type="button"
              className="secondary"
              onClick={() => setCriteria((all) => all.filter((_, j) => j !== i))}
            >
              {t('rubrics.removeCriterion')}
            </button>
          )}
        </fieldset>
      ))}
      <p id="levels-hint" className="hint">
        {t('rubrics.levelsHint')}
      </p>
      <div className="inline">
        <button
          type="button"
          className="secondary"
          onClick={() =>
            setCriteria((all) => [
              ...all,
              { id: newId('c', 6), title: '', description: '', weight: 1, levels: '' },
            ])
          }
        >
          {t('rubrics.addCriterion')}
        </button>
        <button type="submit" disabled={save.pending}>
          {t('rubrics.save')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

export function RubricsPage() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const rubrics = useRuntimeState((r) =>
    Object.values(classroomOf(r.state, tenantId).rubrics).filter((x) => !x.archived),
  );
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'tenant.manage'));
  const author = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  const archive = useAction((id: string) => dispatch(c.archiveRubric(userId, tenantId, id)));
  const current = rubrics.find((x) => x.id === editing);
  return (
    <section className="stack">
      <h1>{t('rubrics.title')}</h1>
      <p className="hint">{t('rubrics.intro')}</p>
      {author && editing === null && (
        <p>
          <button type="button" onClick={() => setEditing('new')}>
            {t('rubrics.new')}
          </button>
        </p>
      )}
      {editing === 'new' && <RubricEditor onDone={() => setEditing(null)} />}
      {current && (
        <RubricEditor key={current.id} rubric={current} onDone={() => setEditing(null)} />
      )}
      {rubrics.length === 0 && <p className="hint">{t('rubrics.none')}</p>}
      {rubrics.map((r) => (
        <article key={r.id} className="card stack">
          <RubricView rubric={r} />
          {r.description && <p>{r.description}</p>}
          {(r.createdBy === userId || manager) && (
            <div className="inline">
              <button type="button" className="secondary" onClick={() => setEditing(r.id)}>
                {t('rubrics.edit', { title: r.title })}
              </button>
              <button type="button" className="secondary" onClick={() => void archive.run(r.id)}>
                {t('rubrics.archive', { title: r.title })}
              </button>
            </div>
          )}
        </article>
      ))}
      <ErrorText error={archive.error} />
    </section>
  );
}

/** Choosing a level per criterion; the score follows the rubric's weights. */
export function EvaluationForm({
  rubric,
  initial,
  label,
  onSave,
  onCancel,
}: {
  rubric: Rubric;
  initial?: { scores: Record<string, string>; comment?: string };
  label: string;
  onSave: (scores: Record<string, string>, comment: string) => Promise<unknown>;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [scores, setScores] = useState<Record<string, string>>(initial?.scores ?? {});
  const [comment, setComment] = useState(initial?.comment ?? '');
  const save = useAction(() => onSave(scores, comment));
  const problem = keyProblem(save.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack" onSubmit={submit} aria-label={label}>
      {rubric.criteria.map((cr) => (
        <fieldset key={cr.id} className="stack">
          <legend>
            {cr.title} <span className="hint">×{cr.weight}</span>
          </legend>
          {cr.levels.map((l) => (
            <label key={l.id} className="check">
              <input
                type="radio"
                name={`${label}-${cr.id}`}
                checked={scores[cr.id] === l.id}
                onChange={() => setScores((s) => ({ ...s, [cr.id]: l.id }))}
                required
              />
              {l.label} ({l.points})
            </label>
          ))}
        </fieldset>
      ))}
      <p className="hint">
        {t('evaluation.score', { score: Math.round(rubricScore(rubric, scores) * 100) })}
      </p>
      <label>
        {t('evaluation.comment')}
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={2000}
        />
      </label>
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {t('evaluation.save')}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
      {problem ? (
        <p role="alert" className="error">
          {t(problem)}
        </p>
      ) : (
        <ErrorText error={save.error} />
      )}
    </form>
  );
}
