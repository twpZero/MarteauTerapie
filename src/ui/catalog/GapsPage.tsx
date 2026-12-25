import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { catalogDrafts as c } from '@/modules/catalog';
import { MAX_FOCUS } from '@/modules/classroom';
import {
  competencyDrafts as d,
  contentCoverage,
  foundationsOf,
  levelInfo,
  localizedStep,
  profileOfArea,
  stepOf,
  type Competency,
} from '@/modules/competency';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { AreaSelect, useAreas, useKindOf } from '../competency/areas';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile } from '../stats/charts';

/** Points a drafted course grants for each chosen skill, editable afterwards. */
const DRAFT_POINTS = 10;

type Show = 'missing' | 'levels' | 'all';
/** No course at all, some levels only, or every level. */
type Status = 'none' | 'partial' | 'full';

/**
 * What the catalog misses: the skills of a job profile, an aptitude or a NICE work role
 * that no course teaches, or only up to some level, with what they build on and what a
 * group already started. Chosen gaps become a draft course aligned with them at their
 * first untaught level, or a session's focus.
 */
export function GapsPage() {
  const { tenantId, userId } = useOrg();
  const rights = useRuntimeState((r) => ({
    author: can(r.state, tenantId, userId, 'content.author'),
    sessions: can(r.state, tenantId, userId, 'sessions.manage'),
  }));
  if (!rights.author && !rights.sessions) return <NotFound />;
  return <Gaps author={rights.author} sessions={rights.sessions} />;
}

function Gaps({ author, sessions }: { author: boolean; sessions: boolean }) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const framework = useFramework();
  const loc = useLocalized();
  const kindOf = useKindOf();
  const { skillsOf } = useAreas();
  const [params, setParams] = useSearchParams();
  const area = params.get('area') ?? '';
  const group = params.get('group') ?? '';
  const [show, setShow] = useState<Show>('levels');
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const set = (key: 'area' | 'group', value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setSelected([]);
  };

  const coverage = useReaderState((r) => contentCoverage(r.state, tenantId));
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived)
      .sort((a, b) => a.name.localeCompare(b.name, locale)),
  );
  const learners = Object.entries(groups.find((g) => g.id === group)?.members ?? {})
    .filter(([, role]) => role === 'member')
    .map(([u]) => u);
  const skills = skillsOf(area);
  const workProfile = profileOfArea(area);
  const started = useRuntimeState((r) => {
    const out = new Map<string, number>();
    if (learners.length === 0) return out;
    for (const s of skills) {
      out.set(s.id, learners.filter((u) => levelInfo(r.state, tenantId, u, s.id).level > 0).length);
    }
    return out;
  });

  const courses = (s: Competency) => coverage.get(s.id)?.courses ?? [];
  const reach = (s: Competency) => (courses(s).length ? (coverage.get(s.id)?.reach ?? 0) : 0);
  const status = (s: Competency): Status =>
    courses(s).length === 0 ? 'none' : reach(s) < s.levels ? 'partial' : 'full';
  const missing = skills.filter((s) => status(s) === 'none');
  const partial = skills.filter((s) => status(s) === 'partial');
  const sessionsOnly = missing.filter((s) => (coverage.get(s.id)?.sessions ?? 0) > 0);
  const shown =
    show === 'all'
      ? skills
      : skills.filter((s) => status(s) === 'none' || (show === 'levels' && status(s) !== 'full'));
  // Least taught first; then what the group started least; then by name.
  const rows = shown
    .slice()
    .sort(
      (a, b) =>
        Number(courses(a).length > 0) - Number(courses(b).length > 0) ||
        reach(a) / a.levels - reach(b) / b.levels ||
        (started.get(a.id) ?? 0) - (started.get(b.id) ?? 0) ||
        loc.name(a).localeCompare(loc.name(b), locale),
    );
  const stepName = (s: Competency, level: number) => {
    const step = stepOf(framework, s, level);
    return step ? localizedStep(step, s, locale).name : '';
  };
  /** The level a new course should aim at: the first one nothing teaches yet. */
  const nextLevel = (s: Competency) => Math.min(s.levels, reach(s) + 1);
  const foundations = (s: Competency) =>
    foundationsOf(s)
      .map((id) => framework.competencies[id])
      .filter((x): x is Competency => !!x && !x.archived);
  const chosen = selected
    .map((id) => framework.competencies[id])
    .filter((x): x is Competency => !!x);
  // What the chosen skills build on, step by step, that nothing teaches and is not chosen yet
  const untaughtBase: string[] = [];
  const queue = [...chosen];
  for (let s = queue.shift(); s; s = queue.shift()) {
    for (const f of foundations(s)) {
      if (courses(f).length > 0 || selected.includes(f.id) || untaughtBase.includes(f.id)) continue;
      untaughtBase.push(f.id);
      queue.push(f);
    }
  }
  const areaName = area ? loc.label(framework.values[area]) : '';
  const pct = (n: number) =>
    skills.length
      ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
          n / skills.length,
        )
      : '–';
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const shownIds = rows.map((s) => s.id);
  const allShown = shownIds.length > 0 && shownIds.every((id) => selected.includes(id));

  const action = useAction(async (id: string, name: string) => {
    await dispatch(c.createCourse(userId, tenantId, id, { title: name, language: locale }));
    for (const skill of chosen) {
      await dispatch(
        d.align(userId, tenantId, { kind: 'course', id }, skill.id, {
          level: nextLevel(skill),
          points: DRAFT_POINTS,
        }),
      );
    }
  });
  const draft = (e: FormEvent) => {
    e.preventDefault();
    const id = newId('course');
    const name = title.trim() || t('gaps.defaultTitle', { area: areaName || t('gaps.allSkills') });
    void action.run(id, name).then((ok) => ok && navigate(`/courses/${id}/edit`));
  };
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
        <Link to="/catalog">← {t('catalog.title')}</Link>
      </p>
      <h1>{t('gaps.title')}</h1>
      <p className="lead">{t('gaps.intro')}</p>
      {author && (
        <p>
          <Link to={`/catalog/work${workProfile ? `?profile=${workProfile}` : ''}`}>
            {t('work.fromGaps')} →
          </Link>
        </p>
      )}
      <div className="inline">
        <AreaSelect label={t('gaps.area')} value={area} onChange={(v) => set('area', v)} />
        {groups.length > 0 && (
          <label>
            {t('gaps.group')}
            <select value={group} onChange={(e) => set('group', e.target.value)}>
              <option value="">{t('gaps.noGroup')}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <StatRow label={t('gaps.summary')}>
        <StatTile label={t('gaps.skills')} value={String(skills.length)} />
        <StatTile
          label={t('gaps.taught')}
          value={String(skills.length - missing.length - partial.length)}
          detail={pct(skills.length - missing.length - partial.length)}
        />
        <StatTile
          label={t('gaps.partial')}
          value={String(partial.length)}
          detail={pct(partial.length)}
        />
        <StatTile
          label={t('gaps.missing')}
          value={String(missing.length)}
          detail={tn('gaps.sessionsOnly', sessionsOnly.length)}
        />
      </StatRow>

      <fieldset className="inline segmented">
        <legend className="visually-hidden">{t('gaps.show')}</legend>
        {(
          [
            ['missing', 'gaps.onlyGaps'],
            ['levels', 'gaps.levelsMissing'],
            ['all', 'gaps.everything'],
          ] as const
        ).map(([value, label]) => (
          <label className="check" key={value}>
            <input
              type="radio"
              name="gaps-show"
              checked={show === value}
              onChange={() => setShow(value)}
            />
            {t(label)}
          </label>
        ))}
      </fieldset>

      {rows.length === 0 ? (
        <p className="muted">
          {t(!skills.length ? 'gaps.empty' : show === 'missing' ? 'gaps.none' : 'gaps.allLevels')}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">
              {areaName ? t('gaps.tableOf', { area: areaName }) : t('gaps.title')}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  <input
                    type="checkbox"
                    aria-label={t('gaps.selectAll')}
                    checked={allShown}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...new Set([...selected, ...shownIds])]
                          : selected.filter((id) => !shownIds.includes(id)),
                      )
                    }
                  />
                </th>
                <th scope="col">{t('gaps.skill')}</th>
                <th scope="col">{t('gaps.levels')}</th>
                <th scope="col">{t('gaps.buildsOn')}</th>
                <th scope="col">{t('gaps.courses')}</th>
                <th scope="col">{t('gaps.elsewhere')}</th>
                {learners.length > 0 && <th scope="col">{t('gaps.started')}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const content = coverage.get(s.id);
                const kind = kindOf(s);
                return (
                  <tr key={s.id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={t('gaps.select', { name: loc.name(s) })}
                        checked={selected.includes(s.id)}
                        onChange={(e) => toggle(s.id, e.target.checked)}
                      />
                    </td>
                    <th scope="row">
                      <Link to={`/competencies/${s.id}`}>{loc.name(s)}</Link>
                      {kind && <span className="muted"> · {loc.label(kind)}</span>}
                    </th>
                    <td>
                      <Levels skill={s} reach={reach(s)} name={stepName(s, reach(s))} />
                    </td>
                    <td>
                      {foundations(s).length === 0 ? (
                        '–'
                      ) : (
                        <ul className="plain foundations">
                          {foundations(s).map((f) => (
                            <li key={f.id}>
                              <Link to={`/competencies/${f.id}`}>{loc.name(f)}</Link>{' '}
                              {courses(f).length === 0 ? (
                                <span className="tag tag--warn">{t('picker.noCourse')}</span>
                              ) : (
                                <span className="muted">
                                  {t('gaps.upTo', { level: reach(f), levels: f.levels })}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td>
                      {courses(s).length === 0 ? (
                        <span className="tag tag--warn">{t('picker.noCourse')}</span>
                      ) : (
                        courses(s).map((x, i) => (
                          <span key={x.id}>
                            {i > 0 && ', '}
                            <Link to={`/courses/${x.id}`}>{x.title}</Link>
                            {!x.published && <span className="muted"> ({t('gaps.draft')})</span>}
                          </span>
                        ))
                      )}
                    </td>
                    <td>
                      {[
                        content?.paths.length ? tn('picker.paths', content.paths.length) : '',
                        content?.sessions ? tn('picker.sessions', content.sessions) : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || '–'}
                    </td>
                    {learners.length > 0 && (
                      <td>
                        {t('gaps.startedOf', {
                          count: started.get(s.id) ?? 0,
                          total: learners.length,
                        })}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected.length > 0 && (
        <section className="card stack gaps-action" aria-labelledby="gaps-action">
          <h2 id="gaps-action">{tn('gaps.chosen', selected.length)}</h2>
          {author && (
            <form className="inline" onSubmit={draft} aria-labelledby="gaps-draft">
              <span id="gaps-draft" className="visually-hidden">
                {t('gaps.draftCourse')}
              </span>
              <label>
                {t('gaps.courseTitle')}
                <input
                  value={title}
                  maxLength={200}
                  placeholder={t('gaps.defaultTitle', {
                    area: areaName || t('gaps.allSkills'),
                  })}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <button type="submit" disabled={action.pending}>
                {tn('gaps.draftFor', selected.length)}
              </button>
            </form>
          )}
          {author && <p className="hint">{t('gaps.draftHint', { points: DRAFT_POINTS })}</p>}
          {untaughtBase.length > 0 && (
            <p>
              {tn('gaps.baseMissing', untaughtBase.length)}{' '}
              <button
                type="button"
                className="secondary"
                onClick={() => setSelected((s) => [...s, ...untaughtBase])}
              >
                {tn('gaps.addBase', untaughtBase.length)}
              </button>
            </p>
          )}
          {sessions && group && (
            <p>
              <button type="button" className="secondary" onClick={plan}>
                {t('gaps.plan', {
                  name: groups.find((g) => g.id === group)?.name ?? '',
                })}
              </button>
              {selected.length > MAX_FOCUS && (
                <span className="hint"> {t('gaps.planLimit', { max: MAX_FOCUS })}</span>
              )}
            </p>
          )}
          <ErrorText error={action.error} />
        </section>
      )}
    </section>
  );
}

/** How far courses take a skill: one pip per level, the taught ones filled. */
function Levels({ skill, reach, name }: { skill: Competency; reach: number; name: string }) {
  const { t } = useI18n();
  const label =
    reach === 0
      ? t('gaps.noLevel', { levels: skill.levels })
      : t(name ? 'gaps.reachNamed' : 'gaps.reach', { level: reach, levels: skill.levels, name });
  return (
    <span className="level-reach">
      <span className="pips" aria-hidden="true">
        {Array.from({ length: skill.levels }, (_, i) => (
          <span key={i} className={i < reach ? 'pip pip--on' : 'pip'} />
        ))}
      </span>{' '}
      <span>{label}</span>
    </span>
  );
}
