import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MAX_FOCUS } from '@/modules/classroom';
import { catalogOf } from '@/modules/catalog';
import { aptitudeGroups, levelInfo, profilesOf, tenantOf } from '@/modules/competency';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { levelsOf, pick, starProfile, STARS, trainersOf } from '@/modules/trainers';
import { useDisplayNames } from '../common/names';
import { PersonLink } from '../people/PersonLink';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { useFramework, useLocalized } from './common';

/** A row is a gap when fewer than half the people reached its first level. */
export const GAP = 0.5;
const TRAINERS = '@trainers';

interface Row {
  id: string;
  name: string;
  /** level per column */
  levels: number[];
  max: number;
  courses: { id: string; title: string }[];
}

/** Shade 0 to 4 for a level out of `max`. */
const shade = (level: number, max: number) => (level <= 0 ? 0 : Math.ceil((level / max) * 4));

/**
 * Who reached what, for a whole group: items of a job profile (or trainer skills) against
 * people, coloured by level. Gaps can become a session's focus in one click.
 */
export function CoveragePage() {
  const { tenantId, userId } = useOrg();
  const staff = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  if (!staff) return <NotFound />;
  return <Coverage />;
}

function Coverage() {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const navigate = useNavigate();
  const name = useDisplayNames();
  const loc = useLocalized();
  const framework = useFramework();
  const profiles = profilesOf(framework);
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived)
      .sort((a, b) => a.name.localeCompare(b.name, locale)),
  );
  const programme = useRuntimeState((r) => trainersOf(r.state, tenantId));
  const [group, setGroup] = useState(groups[0]?.id ?? '');
  const [view, setView] = useState(
    profiles[0]?.values[0]?.id ?? (programme.framework ? TRAINERS : ''),
  );
  const [selected, setSelected] = useState<string[]>([]);
  const trainerView = view === TRAINERS;

  const people = useRuntimeState((r) => {
    if (trainerView) {
      return Object.values(trainersOf(r.state, tenantId).trainers)
        .filter((tr) => !tr.withdrawn)
        .map((tr) => tr.id);
    }
    const g = groupsState(r.state).groups[group];
    return Object.entries(g?.members ?? {})
      .filter(([, role]) => role === 'member')
      .map(([u]) => u);
  });
  const sortedPeople = [...people].sort((a, b) => name(a).localeCompare(name(b), locale));

  const rows = useReaderState((r): Row[] => {
    if (trainerView) {
      const fw = trainersOf(r.state, tenantId).framework;
      if (!fw) return [];
      const levels = sortedPeople.map((u) => {
        const tr = trainersOf(r.state, tenantId).trainers[u]!;
        return levelsOf(starProfile(fw, tr));
      });
      return fw.skills.map((s) => ({
        id: s.id,
        name: `${s.id} · ${pick(s.title, locale)}`,
        levels: levels.map((l) => l[s.id] ?? 0),
        max: STARS,
        courses: [],
      }));
    }
    if (!view) return [];
    const t = tenantOf(r.state, tenantId);
    const courses = catalogOf(r.state).courses;
    return aptitudeGroups(t, view)
      .flatMap((g) => g.competencies)
      .map((c) => ({
        id: c.id,
        name: loc.name(c),
        levels: sortedPeople.map((u) => levelInfo(r.state, tenantId, u, c.id).level),
        max: c.levels,
        courses: Object.values(t.alignments)
          .filter((a) => a.competency === c.id && a.target.kind === 'course')
          .map((a) => courses[a.target.id])
          .filter((x) => !!x && x.tenant === tenantId)
          .map((x) => ({ id: x!.id, title: x!.title })),
      }));
  });

  const reached = (row: Row) => row.levels.filter((l) => l > 0).length;
  const isGap = (row: Row) => sortedPeople.length > 0 && reached(row) / sortedPeople.length < GAP;
  const gaps = rows.filter(isGap);
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const plan = () =>
    void navigate(
      `/sessions?plan=${encodeURIComponent(group)}&focus=${selected
        .slice(0, MAX_FOCUS)
        .map(encodeURIComponent)
        .join(',')}`,
    );

  return (
    <section className="stack">
      <p>
        <Link to="/competencies">← {t('skills.title')}</Link>
      </p>
      <h1>{t('coverage.title')}</h1>
      <p className="lead">{t('coverage.intro')}</p>
      <div className="inline">
        <label>
          {t('coverage.view')}
          <select
            value={view}
            onChange={(e) => {
              setView(e.target.value);
              setSelected([]);
            }}
          >
            {profiles.map((g) => (
              <optgroup key={g.dimension.id} label={loc.name(g.dimension)}>
                {g.values.map((v) => (
                  <option key={v.id} value={v.id}>
                    {loc.label(v)}
                  </option>
                ))}
              </optgroup>
            ))}
            {programme.framework && <option value={TRAINERS}>{t('coverage.trainers')}</option>}
          </select>
        </label>
        {!trainerView && (
          <label>
            {t('coverage.group')}
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setSelected([]);
              }}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!trainerView && group && (
          <Link to={`/competencies/forge?group=${encodeURIComponent(group)}`}>
            {t('coverage.forge')}
          </Link>
        )}
      </div>
      {rows.length === 0 || sortedPeople.length === 0 ? (
        <p className="muted">{t('coverage.empty')}</p>
      ) : (
        <>
          <p className="hint">
            {tn('coverage.gaps', gaps.length, { percent: Math.round(GAP * 100) })}
          </p>
          {!trainerView && (
            <p className="inline">
              <button
                type="button"
                className="secondary"
                disabled={gaps.length === 0}
                onClick={() => setSelected(gaps.map((g) => g.id))}
              >
                {t('coverage.selectGaps')}
              </button>
              <button type="button" disabled={selected.length === 0} onClick={plan}>
                {tn('coverage.plan', selected.length)}
              </button>
            </p>
          )}
          <div className="grid-scroll">
            <table className="rating-grid coverage-grid">
              <caption className="sr-only">{t('coverage.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('grid.item')}</th>
                  {sortedPeople.map((u) => (
                    <th key={u} scope="col">
                      <PersonLink person={u} />
                    </th>
                  ))}
                  <th scope="col">{t('coverage.reached')}</th>
                  {!trainerView && <th scope="col">{t('coverage.courses')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className={isGap(row) ? 'gap' : undefined}>
                    <th scope="row">
                      {trainerView ? (
                        row.name
                      ) : (
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={selected.includes(row.id)}
                            onChange={(e) => toggle(row.id, e.target.checked)}
                          />
                          {row.name}
                        </label>
                      )}
                    </th>
                    {row.levels.map((level, i) => (
                      <td
                        key={sortedPeople[i]}
                        className={`level-cell r${shade(level, row.max)}`}
                        title={t('coverage.cell', {
                          name: name(sortedPeople[i]!),
                          level,
                          levels: row.max,
                        })}
                      >
                        <span aria-hidden="true">{level || '·'}</span>
                        <span className="sr-only">
                          {t('coverage.cell', {
                            name: name(sortedPeople[i]!),
                            level,
                            levels: row.max,
                          })}
                        </span>
                      </td>
                    ))}
                    <td>
                      {reached(row)} / {sortedPeople.length}
                    </td>
                    {!trainerView && (
                      <td className="courses">
                        {row.courses.slice(0, 3).map((c) => (
                          <Link key={c.id} to={`/courses/${c.id}`}>
                            {c.title}
                          </Link>
                        ))}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
