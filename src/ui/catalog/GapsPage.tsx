import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { catalogDrafts as c } from '@/modules/catalog';
import { MAX_FOCUS } from '@/modules/classroom';
import {
  competencyDrafts as d,
  contentCoverage,
  levelInfo,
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
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile } from '../stats/charts';

/** Level and points a drafted course grants for each chosen skill, editable afterwards. */
const DRAFT_LEVEL = 1;
const DRAFT_POINTS = 10;

/**
 * What the catalog misses: the skills of a job profile, an aptitude or a NICE work role
 * that no course teaches, with what a group already started. Chosen gaps become a draft
 * course aligned with them, or a session's focus.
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
  const [all, setAll] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const set = (key: 'area' | 'group', value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setSelected([]);
  };

  const coverage = useRuntimeState((r) => contentCoverage(r.state, tenantId));
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived)
      .sort((a, b) => a.name.localeCompare(b.name, locale)),
  );
  const learners = Object.entries(groups.find((g) => g.id === group)?.members ?? {})
    .filter(([, role]) => role === 'member')
    .map(([u]) => u);
  const skills = skillsOf(area);
  const started = useRuntimeState((r) => {
    const out = new Map<string, number>();
    if (learners.length === 0) return out;
    for (const s of skills) {
      out.set(s.id, learners.filter((u) => levelInfo(r.state, tenantId, u, s.id).level > 0).length);
    }
    return out;
  });

  const courses = (s: Competency) => coverage.get(s.id)?.courses ?? [];
  const isGap = (s: Competency) => courses(s).length === 0;
  const gaps = skills.filter(isGap);
  const sessionsOnly = gaps.filter((s) => (coverage.get(s.id)?.sessions ?? 0) > 0);
  // Gaps first; among them, what the group started least; then by name.
  const rows = (all ? skills : gaps)
    .slice()
    .sort(
      (a, b) =>
        Number(isGap(b)) - Number(isGap(a)) ||
        (started.get(a.id) ?? 0) - (started.get(b.id) ?? 0) ||
        loc.name(a).localeCompare(loc.name(b), locale),
    );
  const areaName = area ? loc.label(framework.values[area]) : '';
  const pct = (n: number) =>
    skills.length
      ? new Intl.NumberFormat(locale, { style: 'percent' }).format(n / skills.length)
      : '–';
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  const shownIds = rows.map((s) => s.id);
  const allShown = shownIds.length > 0 && shownIds.every((id) => selected.includes(id));

  const action = useAction(async (id: string, name: string) => {
    await dispatch(
      c.createCourse(userId, tenantId, id, { title: name, classification: 'internal' }),
    );
    for (const skill of selected) {
      await dispatch(
        d.align(userId, tenantId, { kind: 'course', id }, skill, {
          level: DRAFT_LEVEL,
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
          value={String(skills.length - gaps.length)}
          detail={pct(skills.length - gaps.length)}
        />
        <StatTile
          label={t('gaps.missing')}
          value={String(gaps.length)}
          detail={tn('gaps.sessionsOnly', sessionsOnly.length)}
        />
      </StatRow>

      <fieldset className="inline segmented">
        <legend className="visually-hidden">{t('gaps.show')}</legend>
        <label className="check">
          <input type="radio" name="gaps-show" checked={!all} onChange={() => setAll(false)} />
          {t('gaps.onlyGaps')}
        </label>
        <label className="check">
          <input type="radio" name="gaps-show" checked={all} onChange={() => setAll(true)} />
          {t('gaps.everything')}
        </label>
      </fieldset>

      {rows.length === 0 ? (
        <p className="muted">{t(skills.length ? 'gaps.none' : 'gaps.empty')}</p>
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
          {author && (
            <p className="hint">
              {t('gaps.draftHint', { level: DRAFT_LEVEL, points: DRAFT_POINTS })}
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
