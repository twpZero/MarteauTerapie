import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  APTITUDE_DIMENSION,
  foundationsOf,
  levelInfo,
  type Competency,
  type DimensionValue,
  type TenantCompetencies,
} from '@/modules/competency';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { useFramework, useLocalized } from '../common';
import { NoSkills, SkillsHeader, useManagesSkills } from '../SkillsHeader';
import { useTarget } from '../TargetJob';
import { groupTile, itemsOf, valuesUnder, type TileInfo } from './branches';
import { layoutBranch, routeLink } from './layout';
import { Emblem, KeystoneShape, TileShape, type TileState } from './tiles';

/**
 * Ways to split the forge into branches: ECSF role profiles, aptitude types, or NICE
 * categories, whose work roles narrow a branch and borrow ECSF items through the crosswalk.
 */
const MODES = [
  { id: 'roles', dimension: 'ecsf', crosswalk: false },
  { id: 'aptitudes', dimension: APTITUDE_DIMENSION, crosswalk: false },
  { id: 'nice', dimension: 'nice', crosswalk: true },
] as const;
type Mode = (typeof MODES)[number]['id'];

const X = 80;
/** Between rows of a tier, and the extra gap that sets tiers apart */
const ROW = 88;
const TIER_GAP = 28;
const R = 30;
const PAD = 40;
const SPACING = { half: X / 2, radius: R, bend: (ROW - 2 * R) / 2 };
/** Columns before the board is measured, and in tests */
const UNMEASURED = 10;

/** How many tiles fit across an element, following its size. */
function useColumns() {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(UNMEASURED);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (width > 0) setColumns(Math.max(2, Math.floor((width - 2 * PAD) / X)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, columns] as const;
}

/** Where the forge was before it became the first view of the skills. */
export function ForgeRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/competencies${search}`} replace />;
}

/**
 * The skill forge, the first view of the skills: competencies as octagonal tiles, in branches around a hub. A tile is
 * forged once earned and glows when everything it builds on is started.
 */
export function ForgePage() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  // Staff can draw the forge of a group: what its learners started.
  const groups = useRuntimeState((r) =>
    can(r.state, tenantId, userId, 'sessions.manage')
      ? Object.values(groupsState(r.state).groups)
          .filter((g) => g.tenant === tenantId && !g.archived)
          .sort((a, b) => a.name.localeCompare(b.name, locale))
      : [],
  );
  const [params, setParams] = useSearchParams();
  const group = groups.find((g) => g.id === params.get('group'));
  const framework = useFramework();
  if (Object.keys(framework.competencies).length === 0) {
    return (
      <section className="stack">
        <SkillsHeader view="forge" />
        <NoSkills />
      </section>
    );
  }

  return (
    <section className="stack">
      <SkillsHeader view="forge" />
      {groups.length > 0 && (
        <label className="forge-role">
          {t('forge.whose')}
          <select
            value={group?.id ?? ''}
            onChange={(e) => setParams(e.target.value ? { group: e.target.value } : {})}
          >
            <option value="">{t('forge.mine')}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <ForgeView
        person={userId}
        {...(group ? { group: { id: group.id, name: group.name } } : {})}
      />
    </section>
  );
}

/**
 * A person's forge, or a group's when one is given: the ways to arrange it, the branch
 * picker and the board. `nested` puts its headings one level down, inside another page.
 */
export function ForgeView({
  person,
  group,
  nested = false,
}: {
  person: string;
  group?: { id: string; name: string };
  nested?: boolean;
}) {
  const { t } = useI18n();
  const framework = useFramework();
  const target = useTarget(person);
  const { label } = useLocalized();
  const manager = useManagesSkills();
  const [wanted, setMode] = useState<Mode>();
  // Only the ways this framework can be split: one without ECSF may still have aptitudes
  const modes = MODES.filter((m) =>
    Object.values(framework.values).some((v) => v.dimension === m.dimension && !v.parent),
  );
  const {
    id: mode,
    dimension,
    crosswalk,
  } = modes.find((m) => m.id === wanted) ?? modes[0] ?? MODES[0];
  const branches = Object.values(framework.values)
    .filter((v) => v.dimension === dimension && !v.parent)
    .sort((a, b) => label(a).localeCompare(label(b)));
  const [chosen, setChosen] = useState<string>();
  // A target work role opens its category.
  const targetTop = target && framework.values[target.id];
  const targetBranch = targetTop?.parent ?? target?.id;
  const branch =
    branches.find((b) => b.id === chosen) ??
    branches.find((b) => b.id === targetBranch) ??
    branches[0];

  return (
    <>
      {modes.length > 0 && (
        <div className="inline" role="group" aria-label={t('forge.arrange')}>
          <span>{t('forge.arrange')}</span>
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              className={mode === m.id ? undefined : 'secondary'}
              aria-pressed={mode === m.id}
              onClick={() => {
                setMode(m.id);
                setChosen(undefined);
              }}
            >
              {t(`forge.mode.${m.id}`)}
            </button>
          ))}
        </div>
      )}
      {!branch ? (
        <p className="card">
          {t('forge.empty')}
          {manager && (
            <>
              {' '}
              <Link to="/competencies/manage">{t('skills.manage')}</Link>
            </>
          )}
        </p>
      ) : (
        <Forge
          framework={framework}
          branches={branches}
          branch={branch}
          target={target?.id}
          crosswalk={crosswalk}
          person={person}
          nested={nested}
          {...(group ? { group } : {})}
          onChoose={setChosen}
        />
      )}
    </>
  );
}

function Forge({
  framework,
  branches,
  branch,
  target,
  crosswalk,
  person,
  nested,
  group,
  onChoose,
}: {
  framework: TenantCompetencies;
  branches: DimensionValue[];
  branch: DimensionValue;
  target: string | undefined;
  crosswalk: boolean;
  person: string;
  nested: boolean;
  group?: { id: string; name: string };
  onChoose: (id: string) => void;
}) {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const { label } = useLocalized();
  const active = Object.values(framework.competencies).filter((c) => !c.archived);
  const learners = useRuntimeState((r) =>
    group
      ? Object.entries(groupsState(r.state).groups[group.id]?.members ?? {})
          .filter(([, role]) => role === 'member')
          .map(([u]) => u)
      : [],
  );
  const tiles = useRuntimeState((r) => {
    const map = new Map<string, TileInfo>();
    for (const c of active) {
      if (group) {
        const startedBy = learners.filter(
          (u) => levelInfo(r.state, tenantId, u, c.id).level > 0,
        ).length;
        map.set(c.id, groupTile(c, startedBy, learners.length));
      } else {
        const info = levelInfo(r.state, tenantId, person, c.id);
        map.set(c.id, { level: info.level, started: info.level > 0, locked: info.locked });
      }
    }
    return map;
  });
  const started = (id: string) => tiles.get(id)?.started ?? false;
  const of = (id: string) => itemsOf(framework, valuesUnder(framework, id), { crosswalk });
  const roles = Object.values(framework.values)
    .filter((v) => v.parent === branch.id)
    .sort((a, b) => label(a).localeCompare(label(b)));
  const [role, setRole] = useState<string>();
  const chosenRole =
    roles.find((r) => r.id === role) ??
    (role === undefined ? roles.find((r) => r.id === target) : undefined);
  const shown = chosenRole ?? branch;

  return (
    <div className="forge stack">
      <ul className="forge-wheel plain" aria-label={t('forge.branches')}>
        <li className="forge-wheel__hub" aria-hidden="true">
          <Emblem />
        </li>
        {branches.map((b, i) => {
          const items = of(b.id);
          const done = items.filter((c) => started(c.id)).length;
          const angle = (2 * Math.PI * i) / branches.length - Math.PI / 2;
          return (
            <li
              key={b.id}
              className="forge-wheel__spoke"
              style={{
                left: `calc(50% + ${(Math.cos(angle) * 38).toFixed(2)}% - 3.25rem)`,
                top: `calc(50% + ${(Math.sin(angle) * 37).toFixed(2)}% - 3.25rem)`,
              }}
            >
              <button
                type="button"
                className={`forge-keystone${b.id === branch.id ? ' is-chosen' : ''}${
                  b.id === target ? ' is-target' : ''
                }`}
                aria-pressed={b.id === branch.id}
                aria-label={t('forge.branchOf', {
                  name: label(b),
                  done,
                  total: items.length,
                })}
                onClick={() => {
                  onChoose(b.id);
                  setRole(undefined);
                }}
              >
                <KeystoneShape id={b.id} share={items.length ? done / items.length : 0} />
                <span className="forge-keystone__name" aria-hidden="true">
                  {label(b)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {roles.length > 0 && (
        <label className="forge-role">
          {t('forge.workRole')}
          <select value={chosenRole?.id ?? ''} onChange={(e) => setRole(e.target.value)}>
            <option value="">{t('forge.allRoles', { name: label(branch) })}</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {label(r)}
              </option>
            ))}
          </select>
        </label>
      )}
      {group && (
        <p className="hint">{tn('forge.groupHint', learners.length, { name: group.name })}</p>
      )}
      <Branch
        key={shown.id}
        framework={framework}
        branch={shown}
        items={of(shown.id)}
        tiles={tiles}
        isTarget={!group && shown.id === target}
        mine={person === userId}
        nested={nested}
        {...(group ? { group: { ...group, learners: learners.length } } : {})}
      />
      <Legend framework={framework} group={!!group} />
    </div>
  );
}

function Branch({
  framework,
  branch,
  items,
  tiles,
  isTarget,
  mine,
  nested,
  group,
}: {
  framework: TenantCompetencies;
  branch: DimensionValue;
  items: Competency[];
  tiles: Map<string, TileInfo>;
  isTarget: boolean;
  mine: boolean;
  nested: boolean;
  group?: { id: string; name: string; learners: number };
}) {
  const Title = nested ? 'h3' : 'h2';
  const Name = nested ? 'h4' : 'h3';
  const { t } = useI18n();
  const { name, label } = useLocalized();
  const [board, fit] = useColumns();
  const layout = useMemo(() => layoutBranch(items, name, fit), [items, name, fit]);
  const [inspected, setInspected] = useState<string>();
  // A touch has no hover: the first tap on a tile shows it and its links, the next opens it.
  const touched = useRef<string | undefined>(undefined);
  const look = (id: string) => {
    if (!touched.current) setInspected(id);
  };
  const level = (id: string) => tiles.get(id)?.level ?? 0;
  const started = (id: string) => tiles.get(id)?.started ?? false;
  const stateOf = (c: Competency): TileState => {
    if (tiles.get(c.id)?.locked) return 'locked';
    if (started(c.id)) return 'earned';
    const foundations = foundationsOf(c).filter((id) => framework.competencies[id]);
    return foundations.every(started) ? 'next' : 'idle';
  };
  const stateName = (s: TileState) => t(group ? `forge.groupState.${s}` : `forge.state.${s}`);
  /** "level 2 of 5" for a person, "3 of 8 learners" for a group */
  const standing = (c: Competency) =>
    group
      ? t('forge.startedBy', { count: tiles.get(c.id)?.count ?? 0, total: group.learners })
      : t('skills.level', { level: level(c.id), levels: c.levels });
  const kindOf = (c: Competency) =>
    c.tags
      .map((tag) => framework.values[tag])
      .find((v) => v?.dimension === APTITUDE_DIMENSION)
      ?.id.replace('aptitude.', '') ?? 'other';
  const pos = new Map(
    layout.tiles.map((p) => [
      p.id,
      { x: PAD + p.x * X + X / 2, y: PAD + p.row * ROW + p.tier * TIER_GAP, row: p.row },
    ]),
  );
  const links = layout.tiles.flatMap((p) => p.from.map((f) => ({ from: f, to: p.id })));
  const joins = (l: { from: string; to: string }) => l.from === inspected || l.to === inspected;
  // The links of the tile looked at are drawn last, over the others.
  const ordered = inspected ? [...links.filter((l) => !joins(l)), ...links.filter(joins)] : links;
  const byId = new Map(items.map((c) => [c.id, c]));
  const width = Math.max(1, layout.columns) * X + PAD * 2;
  const height =
    Math.max(0, layout.rows - 1) * ROW + Math.max(0, layout.tiers - 1) * TIER_GAP + PAD * 2;
  const shown = (inspected && byId.get(inspected)) || undefined;
  const done = items.filter((c) => started(c.id)).length;

  return (
    <section className="stack" aria-labelledby="forge-branch">
      <Title id="forge-branch">
        {label(branch)}{' '}
        <span className="muted">
          {t('forge.progress', { done, total: items.length })}
          {isTarget && ` · ${t(mine ? 'forge.target' : 'forge.theirTarget')}`}
        </span>
      </Title>
      {items.length === 0 ? (
        <p className="muted">{t('forge.noItems')}</p>
      ) : (
        <div className="forge-board">
          <div className="forge-board__scroll" ref={board}>
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={t('forge.tilesOf', { name: label(branch) })}
            >
              <g aria-hidden="true">
                {ordered.map((l) => (
                  <path
                    key={`${l.from}>${l.to}`}
                    d={routeLink(pos.get(l.from)!, pos.get(l.to)!, SPACING)}
                    className={[
                      'forge-link',
                      started(l.from) && 'forge-link--lit',
                      inspected && (joins(l) ? 'forge-link--focus' : 'forge-link--dim'),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                ))}
              </g>
              {layout.tiles.map((p) => {
                const c = byId.get(p.id)!;
                const { x, y } = pos.get(p.id)!;
                const state = stateOf(c);
                return (
                  <Link
                    key={c.id}
                    to={`/competencies/${c.id}`}
                    aria-label={
                      group
                        ? t('forge.tileOf', {
                            name: name(c),
                            standing: standing(c),
                            state: stateName(state),
                          })
                        : t('forge.tile', {
                            name: name(c),
                            level: level(c.id),
                            levels: c.levels,
                            state: stateName(state),
                          })
                    }
                    className={`forge-tile-link${c.id === inspected ? ' is-inspected' : ''}`}
                    onPointerDown={(e) => {
                      touched.current = e.pointerType === 'touch' ? c.id : undefined;
                    }}
                    onMouseEnter={() => look(c.id)}
                    onFocus={() => look(c.id)}
                    onClick={(e) => {
                      if (touched.current === c.id && inspected !== c.id) {
                        e.preventDefault();
                        setInspected(c.id);
                      }
                    }}
                  >
                    <TileShape
                      cx={x}
                      cy={y}
                      r={R}
                      id={c.id}
                      state={state}
                      level={level(c.id)}
                      levels={c.levels}
                      kind={kindOf(c)}
                    />
                  </Link>
                );
              })}
            </svg>
          </div>
          <aside className="forge-inspector" aria-live="polite">
            {shown ? (
              <>
                <Name>{name(shown)}</Name>
                <p>
                  {standing(shown)} · {stateName(stateOf(shown))}
                </p>
                <Linked
                  label={t('skills.buildsOn')}
                  ids={foundationsOf(shown).filter((id) => framework.competencies[id])}
                  framework={framework}
                />
                <Linked
                  label={t('forge.unlocks')}
                  ids={layout.tiles.filter((p) => p.from.includes(shown.id)).map((p) => p.id)}
                  framework={framework}
                />
                <Link to={`/competencies/${shown.id}`}>{t('forge.open')}</Link>
                {group && (
                  <Link
                    to={`/sessions?plan=${encodeURIComponent(group.id)}&focus=${encodeURIComponent(shown.id)}`}
                  >
                    {t('forge.plan', { name: group.name })}
                  </Link>
                )}
              </>
            ) : (
              <p className="hint">{t('forge.inspect')}</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

/** Skills a tile links to, as links to their pages */
function Linked({
  label,
  ids,
  framework,
}: {
  label: string;
  ids: string[];
  framework: TenantCompetencies;
}) {
  const { name } = useLocalized();
  if (ids.length === 0) return null;
  return (
    <p className="hint">
      {label}:{' '}
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ', '}
          <Link to={`/competencies/${id}`}>{name(framework.competencies[id], id)}</Link>
        </span>
      ))}
    </p>
  );
}

function Legend({ framework, group }: { framework: TenantCompetencies; group: boolean }) {
  const { t } = useI18n();
  const { label } = useLocalized();
  const states: TileState[] = group
    ? ['earned', 'next', 'idle']
    : ['earned', 'next', 'idle', 'locked'];
  const kinds = Object.values(framework.values).filter((v) => v.dimension === APTITUDE_DIMENSION);
  const sample = (key: string, state: TileState, kind: string, text: string) => (
    <li key={key}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <TileShape
          cx={14}
          cy={14}
          r={12}
          id={key}
          state={state}
          level={state === 'earned' ? 2 : 0}
          levels={0}
          kind={kind}
        />
      </svg>
      {text}
    </li>
  );
  return (
    <ul className="forge-legend plain" aria-label={t('forge.legend')}>
      {states.map((s) =>
        sample(`legend-${s}`, s, 'other', t(group ? `forge.groupState.${s}` : `forge.state.${s}`)),
      )}
      {kinds.map((v) =>
        sample(v.id, 'earned', v.id.replace('aptitude.', ''), t('forge.rim', { name: label(v) })),
      )}
    </ul>
  );
}
