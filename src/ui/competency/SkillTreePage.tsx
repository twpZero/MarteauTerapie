import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  levelInfo,
  type Competency,
  type DimensionValue,
  type LevelInfo,
  type TenantCompetencies,
} from '@/modules/competency';
import { can } from '@/modules/tenancy';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LevelPips, useFramework, useLocalized, useSortedCompetencies } from './common';
import { useTarget } from './TargetJob';

const HIERARCHY = '__tree__';

export function SkillTreePage() {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const framework = useFramework();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'competencies.manage'));
  const staff = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  const levels = useRuntimeState((r) => {
    const map = new Map<string, LevelInfo>();
    for (const id of Object.keys(framework.competencies)) {
      map.set(id, levelInfo(r.state, tenantId, userId, id));
    }
    return map;
  });
  const dimensions = Object.values(framework.dimensions);
  const [groupBy, setGroupBy] = useState(HIERARCHY);
  const [query, setQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const target = useTarget();
  const [onlyTarget, setOnlyTarget] = useState(true);
  const focusTarget = !!target && onlyTarget;
  const dimension = framework.dimensions[groupBy] ? groupBy : HIERARCHY;
  const { name, label, describe } = useLocalized();

  const q = query.trim().toLowerCase();
  const has = (text: string) => text.toLowerCase().includes(q);
  const visible = useSortedCompetencies(framework).filter(
    (c) =>
      (!onlyMine || (levels.get(c.id)?.earned ?? 0) > 0) &&
      (!focusTarget || c.tags.includes(target.id)) &&
      (!q ||
        has(name(c)) ||
        has(c.name) ||
        has(describe(c)) ||
        c.tags.some((tag) => has(label(framework.values[tag])))),
  );

  const row = (c: Competency) => (
    <SkillRow key={c.id} competency={c} info={levels.get(c.id)} framework={framework} />
  );

  return (
    <section className="stack">
      <header className="page-head">
        <h1>{t('skills.title')}</h1>
        <p className="lead">{t('skills.intro')}</p>
        <p className="inline page-links">
          <Link className="button" to="/competencies/forge">
            {t('forge.title')}
          </Link>
          <Link to="/competencies/profiles">{t('profiles.title')}</Link>
          {staff && <Link to="/competencies/coverage">{t('coverage.title')}</Link>}
          {staff && <Link to="/catalog/gaps">{t('gaps.link')}</Link>}
          {manager && <Link to="/competencies/manage">{t('skills.manage')}</Link>}
        </p>
      </header>
      {Object.keys(framework.competencies).length === 0 ? (
        <div className="card stack">
          <p>{t('skills.empty')}</p>
          {manager && (
            <p>
              {t('skills.emptyManager')} <Link to="/competencies/manage">{t('skills.manage')}</Link>
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="card inline" role="search">
            <label>
              {t('skills.groupBy')}
              <select value={dimension} onChange={(e) => setGroupBy(e.target.value)}>
                <option value={HIERARCHY}>{t('skills.hierarchy')}</option>
                {dimensions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {name(d)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('skills.search')}
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={onlyMine}
                onChange={(e) => setOnlyMine(e.target.checked)}
              />
              {t('skills.onlyMine')}
            </label>
            {target && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={onlyTarget}
                  onChange={(e) => setOnlyTarget(e.target.checked)}
                />
                {t('target.only', { name: label(framework.values[target.id], target.id) })}
              </label>
            )}
            <span className="muted">{tn('skills.count', visible.length)}</span>
          </div>
          {dimension === HIERARCHY ? (
            <Tree items={visible} row={row} />
          ) : (
            <ByDimension
              framework={framework}
              dimension={dimension}
              items={visible}
              row={row}
              untagged={t('skills.untagged')}
            />
          )}
        </>
      )}
    </section>
  );
}

function SkillRow({
  competency: c,
  info,
  framework,
}: {
  competency: Competency;
  info: LevelInfo | undefined;
  framework: TenantCompetencies;
}) {
  const { t } = useI18n();
  const { name, label } = useLocalized();
  return (
    <span className="skill">
      <Link to={`/competencies/${c.id}`}>{name(c)}</Link>
      <LevelPips level={info?.level ?? 0} levels={c.levels} />
      {info?.locked && <span className="tag muted-tag">{t('skills.locked')}</span>}
      <span className="skill__tags">
        {c.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag">
            {label(framework.values[tag], tag)}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Competencies nested by their parent; orphans of a filtered parent show at the top. */
function Tree({ items, row }: { items: Competency[]; row: (c: Competency) => ReactNode }) {
  const ids = new Set(items.map((c) => c.id));
  const children = (parent: string | undefined) =>
    items.filter((c) => (parent ? c.parent === parent : !c.parent || !ids.has(c.parent)));
  const render = (list: Competency[], depth: number): ReactNode => (
    <ul className={depth === 0 ? 'tree card' : 'tree'}>
      {list.map((c) => {
        const kids = children(c.id);
        return (
          <li key={c.id}>
            {row(c)}
            {kids.length > 0 && render(kids, depth + 1)}
          </li>
        );
      })}
    </ul>
  );
  return render(children(undefined), 0);
}

/** One open section per dimension value (nested for hierarchical dimensions). */
function ByDimension({
  framework,
  dimension,
  items,
  row,
  untagged,
}: {
  framework: TenantCompetencies;
  dimension: string;
  items: Competency[];
  row: (c: Competency) => ReactNode;
  untagged: string;
}) {
  const { label } = useLocalized();
  const values = Object.values(framework.values).filter((v) => v.dimension === dimension);
  const tagged = (v: DimensionValue) => items.filter((c) => c.tags.includes(v.id));
  const descendants = (v: DimensionValue): DimensionValue[] =>
    values.filter((x) => x.parent === v.id).flatMap((x) => [x, ...descendants(x)]);
  const count = (v: DimensionValue) =>
    new Set([v, ...descendants(v)].flatMap((x) => tagged(x).map((c) => c.id))).size;

  const section = (v: DimensionValue): ReactNode => {
    const total = count(v);
    if (total === 0) return null;
    const subs = values.filter((x) => x.parent === v.id);
    return (
      <li key={v.id}>
        <details open>
          <summary>
            {label(v)} <span className="muted">({total})</span>
          </summary>
          {tagged(v).length > 0 && (
            <ul className="tree">
              {tagged(v).map((c) => (
                <li key={c.id}>{row(c)}</li>
              ))}
            </ul>
          )}
          {subs.length > 0 && <ul className="tree">{subs.map(section)}</ul>}
        </details>
      </li>
    );
  };
  const others = items.filter(
    (c) => !c.tags.some((tag) => framework.values[tag]?.dimension === dimension),
  );
  return (
    <ul className="tree card">
      {values.filter((v) => !v.parent).map(section)}
      {others.length > 0 && (
        <li>
          <details>
            <summary>
              {untagged} <span className="muted">({others.length})</span>
            </summary>
            <ul className="tree">
              {others.map((c) => (
                <li key={c.id}>{row(c)}</li>
              ))}
            </ul>
          </details>
        </li>
      )}
    </ul>
  );
}
