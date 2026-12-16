import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  competencyDrafts as d,
  defaultThresholds,
  RELATIONS,
  SEED_FRAMEWORKS,
  type Competency,
  type Dimension,
  type MappingRef,
  type Relation,
  type TenantCompetencies,
} from '@/modules/competency';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { activeCompetencies, useFramework, useLocalized } from './common';
import { RequirementBuilder } from '../requirements/RequirementBuilder';

export function ManagePage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'competencies.manage'));
  if (!manager) return <NotFound />;
  return (
    <section className="stack">
      <p>
        <Link to="/competencies">← {t('skills.title')}</Link>
      </p>
      <h1>{t('manage.title')}</h1>
      <Frameworks />
      <Competencies />
      <Dimensions />
      <Mappings />
    </section>
  );
}

function Frameworks() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const action = useAction(dispatch);
  const importAll = useAction(async () => {
    for (const f of SEED_FRAMEWORKS) {
      if (!framework.frameworks[f.id]) await dispatch(d.importFramework(userId, tenantId, f));
    }
  });
  const missing = SEED_FRAMEWORKS.filter((f) => !framework.frameworks[f.id]);
  return (
    <section className="card stack" aria-labelledby="frameworks-title">
      <h2 id="frameworks-title">{t('manage.frameworks')}</h2>
      <p className="muted">{t('manage.frameworksIntro')}</p>
      <ul className="plain stack">
        {SEED_FRAMEWORKS.map((f) => {
          const imported = framework.frameworks[f.id];
          const needs = (f.requires ?? []).filter((r) => !framework.frameworks[r]);
          const outdated = !!imported && imported.version !== f.version;
          const verb = outdated
            ? t('manage.update')
            : imported
              ? t('manage.reimport')
              : t('manage.import');
          return (
            <li key={f.id} className="row framework">
              <div>
                <strong>{f.name}</strong> <span className="muted">{f.version}</span>
                {f.note && <p className="hint">{f.note}</p>}
              </div>
              <span className="inline">
                {imported &&
                  (outdated ? (
                    <span className="hint">
                      {t('manage.newVersion', { version: imported.version })}
                    </span>
                  ) : (
                    <span className="tag">{t('manage.imported')}</span>
                  ))}
                {needs.length > 0 ? (
                  <span className="muted">{t('manage.needs', { names: needs.join(', ') })}</span>
                ) : (
                  <button
                    type="button"
                    className={imported && !outdated ? 'secondary' : undefined}
                    disabled={action.pending}
                    onClick={() => void action.run(d.importFramework(userId, tenantId, f))}
                    aria-label={`${verb}: ${f.name}`}
                  >
                    {verb}
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {missing.length > 1 && (
        <p>
          <button type="button" disabled={importAll.pending} onClick={() => void importAll.run()}>
            {t('manage.importAll')}
          </button>
        </p>
      )}
      <ErrorText error={action.error ?? importAll.error} />
    </section>
  );
}

function Competencies() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const [editing, setEditing] = useState<string | null>(null);
  const action = useAction(dispatch);
  const all = Object.values(framework.competencies).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="card stack" aria-labelledby="competencies-title">
      <div className="row">
        <h2 id="competencies-title">{t('manage.competencies')}</h2>
        <button type="button" onClick={() => setEditing('')}>
          {t('manage.new')}
        </button>
      </div>
      {editing !== null && (
        <CompetencyForm
          key={editing}
          competency={editing ? framework.competencies[editing] : undefined}
          onDone={() => setEditing(null)}
        />
      )}
      <ul className="plain">
        {all.map((c) => (
          <li key={c.id} className="row">
            <span>
              <Link to={`/competencies/${c.id}`}>{c.name}</Link>{' '}
              {c.archived && <span className="tag muted-tag">{t('skills.archived')}</span>}
            </span>
            <span className="inline">
              <button
                type="button"
                className="secondary"
                onClick={() => setEditing(c.id)}
                aria-label={`${t('common.edit')}: ${c.name}`}
              >
                {t('common.edit')}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  void action.run(
                    c.archived
                      ? d.restore(userId, tenantId, c.id)
                      : d.archive(userId, tenantId, c.id),
                  )
                }
                aria-label={`${c.archived ? t('manage.restore') : t('manage.archive')}: ${c.name}`}
              >
                {c.archived ? t('manage.restore') : t('manage.archive')}
              </button>
            </span>
          </li>
        ))}
      </ul>
      <ErrorText error={action.error} />
    </section>
  );
}

/** "10, 30, 60" -> [10, 30, 60] */
export const parseThresholds = (text: string) =>
  text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);

/** What a competency is best learnt after, besides its parent: recommended, never locking. */
function BuildsOnPicker({
  value,
  onChange,
  candidates,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  candidates: Competency[];
}) {
  const { t } = useI18n();
  const framework = useFramework();
  const { name } = useLocalized();
  const left = candidates.filter((c) => !value.includes(c.id));
  return (
    <fieldset className="stack">
      <legend>{t('skills.buildsOn')}</legend>
      <p className="hint">{t('manage.buildsOnHelp')}</p>
      {value.length > 0 && (
        <ul className="plain badges">
          {value.map((id) => (
            <li key={id} className="tag">
              {name(framework.competencies[id], id)}{' '}
              <button
                type="button"
                className="link"
                aria-label={t('manage.buildsOnRemove', {
                  name: name(framework.competencies[id], id),
                })}
                onClick={() => onChange(value.filter((x) => x !== id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {value.length < 10 && left.length > 0 && (
        <label>
          {t('manage.buildsOnAdd')}
          <select value="" onChange={(e) => e.target.value && onChange([...value, e.target.value])}>
            <option value="">{t('manage.none')}</option>
            {left.map((c) => (
              <option key={c.id} value={c.id}>
                {name(c)}
              </option>
            ))}
          </select>
        </label>
      )}
    </fieldset>
  );
}

function CompetencyForm({ competency, onDone }: { competency?: Competency; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const [name, setName] = useState(competency?.name ?? '');
  const [description, setDescription] = useState(competency?.description ?? '');
  const [parent, setParent] = useState(competency?.parent ?? '');
  const [levels, setLevels] = useState(competency?.levels ?? 3);
  const [thresholds, setThresholds] = useState(
    (competency?.thresholds ?? defaultThresholds(3)).join(', '),
  );
  const [tags, setTags] = useState(competency?.tags ?? []);
  const [requires, setRequires] = useState(competency?.requires ?? null);
  const [buildsOn, setBuildsOn] = useState(competency?.buildsOn ?? []);
  const save = useAction(async () => {
    const id = competency?.id ?? newId('skill');
    await dispatch(
      d.save(userId, tenantId, {
        id,
        name,
        description,
        parent: parent || null,
        levels,
        thresholds: parseThresholds(thresholds),
        tags,
        requires,
        buildsOn: buildsOn.length ? buildsOn : null,
      }),
    );
    onDone();
  });
  const changeLevels = (n: number) => {
    setLevels(n);
    setThresholds(defaultThresholds(n).join(', '));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  const candidates = activeCompetencies(framework).filter((c) => c.id !== competency?.id);
  return (
    <form
      className="stack bordered"
      onSubmit={submit}
      aria-label={competency ? t('manage.edit', { name: competency.name }) : t('manage.new')}
    >
      <h3>{competency ? t('manage.edit', { name: competency.name }) : t('manage.new')}</h3>
      <label>
        {t('manage.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('manage.description')}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={4000}
        />
      </label>
      <div className="inline">
        <label>
          {t('manage.parent')}
          <select value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">{t('manage.none')}</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('manage.levels')}
          <input
            type="number"
            min={1}
            max={10}
            value={levels}
            onChange={(e) => changeLevels(Number(e.target.value))}
          />
        </label>
        <label>
          {t('manage.thresholds')}
          <input value={thresholds} onChange={(e) => setThresholds(e.target.value)} />
        </label>
      </div>
      {Object.values(framework.dimensions).map((dim) => (
        <TagPicker
          key={dim.id}
          dimension={dim}
          framework={framework}
          tags={tags}
          onChange={setTags}
        />
      ))}
      <BuildsOnPicker
        value={buildsOn}
        onChange={setBuildsOn}
        candidates={candidates.filter((c) => c.id !== parent)}
      />
      <RequirementBuilder
        legend={t('editor.requires')}
        value={requires}
        onChange={setRequires}
        exclude={competency?.id}
      />
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {t('common.save')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('manage.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function TagPicker({
  dimension,
  framework,
  tags,
  onChange,
}: {
  dimension: Dimension;
  framework: TenantCompetencies;
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const values = Object.values(framework.values).filter((v) => v.dimension === dimension.id);
  if (values.length === 0) return null;
  const mine = tags.filter((tag) => framework.values[tag]?.dimension === dimension.id);
  return (
    <label>
      {dimension.name}
      <select
        multiple
        size={Math.min(6, values.length)}
        value={mine}
        onChange={(e) => {
          const picked = Array.from(e.target.selectedOptions, (o) => o.value);
          onChange([...tags.filter((tag) => !mine.includes(tag)), ...picked]);
        }}
      >
        {values.map((v) => (
          <option key={v.id} value={v.id}>
            {v.parent ? `— ${v.label}` : v.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Dimensions() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const [name, setName] = useState('');
  const action = useAction(dispatch);
  const add = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(d.saveDimension(userId, tenantId, { id: newId('dim'), name }))
      .then((ok) => ok && setName(''));
  };
  return (
    <section className="card stack" aria-labelledby="dimensions-title">
      <h2 id="dimensions-title">{t('manage.dimensions')}</h2>
      {Object.values(framework.dimensions).map((dim) => (
        <DimensionEditor key={dim.id} dimension={dim} />
      ))}
      <form className="inline" onSubmit={add}>
        <label>
          {t('manage.dimensionName')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <button type="submit" disabled={action.pending}>
          {t('manage.addDimension')}
        </button>
      </form>
      <ErrorText error={action.error} />
    </section>
  );
}

function DimensionEditor({ dimension }: { dimension: Dimension }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const values = Object.values(framework.values).filter((v) => v.dimension === dimension.id);
  const [label, setLabel] = useState('');
  const [parent, setParent] = useState('');
  const action = useAction(dispatch);
  const add = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(
        d.saveValue(userId, tenantId, {
          id: newId('val'),
          dimension: dimension.id,
          label,
          ...(parent ? { parent } : {}),
        }),
      )
      .then((ok) => ok && setLabel(''));
  };
  return (
    <details>
      <summary>
        {dimension.name} <span className="muted">({values.length})</span>
      </summary>
      <div className="stack">
        {dimension.description && <p className="muted">{dimension.description}</p>}
        <ul className="plain">
          {values.map((v) => (
            <li key={v.id} className="row">
              <span>{v.parent ? `— ${v.label}` : v.label}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => void action.run(d.removeValue(userId, tenantId, v.id))}
                aria-label={`${t('common.delete')}: ${v.label}`}
              >
                {t('common.delete')}
              </button>
            </li>
          ))}
        </ul>
        <form className="inline" onSubmit={add}>
          <label>
            {t('manage.valueLabel')}
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
              maxLength={120}
            />
          </label>
          <label>
            {t('manage.parentValue')}
            <select value={parent} onChange={(e) => setParent(e.target.value)}>
              <option value="">{t('manage.none')}</option>
              {values.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={action.pending}>
            {t('manage.addValue')}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => void action.run(d.removeDimension(userId, tenantId, dimension.id))}
            aria-label={`${t('common.delete')}: ${dimension.name}`}
          >
            {t('common.delete')}
          </button>
        </form>
        <ErrorText error={action.error} />
      </div>
    </details>
  );
}

const encodeRef = (r: MappingRef) => `${r.kind}:${r.id}`;
const decodeRef = (s: string): MappingRef => {
  const i = s.indexOf(':');
  return { kind: s.slice(0, i) as MappingRef['kind'], id: s.slice(i + 1) };
};

function RefSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useI18n();
  const framework = useFramework();
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="" />
        <optgroup label={t('manage.competencies')}>
          {activeCompetencies(framework).map((c) => (
            <option key={c.id} value={encodeRef({ kind: 'competency', id: c.id })}>
              {c.name}
            </option>
          ))}
        </optgroup>
        {Object.values(framework.dimensions).map((dim) => (
          <optgroup key={dim.id} label={dim.name}>
            {Object.values(framework.values)
              .filter((v) => v.dimension === dim.id)
              .map((v) => (
                <option key={v.id} value={encodeRef({ kind: 'value', id: v.id })}>
                  {v.label}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

function Mappings() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [relation, setRelation] = useState<Relation>('related');
  const action = useAction(dispatch);
  const name = (r: MappingRef) =>
    r.kind === 'value'
      ? (framework.values[r.id]?.label ?? r.id)
      : (framework.competencies[r.id]?.name ?? r.id);
  const add = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(
        d.saveMapping(userId, tenantId, {
          id: newId('map'),
          from: decodeRef(from),
          to: decodeRef(to),
          relation,
        }),
      )
      .then((ok) => ok && setTo(''));
  };
  const mappings = Object.values(framework.mappings);
  return (
    <section className="card stack" aria-labelledby="mappings-title">
      <h2 id="mappings-title">{t('manage.mappings')}</h2>
      <details>
        <summary>
          {t('manage.mappings')} <span className="muted">({mappings.length})</span>
        </summary>
        <ul className="plain">
          {mappings.map((m) => (
            <li key={m.id} className="row">
              <span>
                {name(m.from)} <em>{t(`skills.relation.${m.relation}`)}</em> {name(m.to)}
              </span>
              <button
                type="button"
                className="secondary"
                onClick={() => void action.run(d.removeMapping(userId, tenantId, m.id))}
                aria-label={`${t('common.delete')}: ${name(m.from)} → ${name(m.to)}`}
              >
                {t('common.delete')}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <form className="inline" onSubmit={add}>
        <RefSelect label={t('manage.from')} value={from} onChange={setFrom} />
        <label>
          {t('manage.relation')}
          <select value={relation} onChange={(e) => setRelation(e.target.value as Relation)}>
            {RELATIONS.map((r) => (
              <option key={r} value={r}>
                {t(`skills.relation.${r}`)}
              </option>
            ))}
          </select>
        </label>
        <RefSelect label={t('manage.to')} value={to} onChange={setTo} />
        <button type="submit" disabled={action.pending}>
          {t('manage.addMapping')}
        </button>
      </form>
      <ErrorText error={action.error} />
    </section>
  );
}
