import { Link, useSearchParams } from 'react-router-dom';
import {
  aptitudeGroups,
  competencyDrafts as d,
  targetOf,
  levelInfo,
  profilesOf,
  type DimensionValue,
  type LevelInfo,
} from '@/modules/competency';
import { can } from '@/modules/tenancy';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LevelPips, useFramework, useLocalized } from './common';

/** How much of each job profile a learner has reached, by knowledge, know-how and soft skills. */
export function ProfilesPage() {
  const { t } = useI18n();
  const { tenantId, tenant, userId } = useOrg();
  const [params, setParams] = useSearchParams();
  const name = useDisplayNames();
  const framework = useFramework();
  const loc = useLocalized();
  const staff = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  const learner = params.get('learner') ?? userId;
  if (learner !== userId && (!staff || !tenant.members[learner])) return <NotFound />;
  const profiles = profilesOf(framework);
  const sources = new Set(
    profiles.flatMap((g) => g.values.map((v) => v.source).filter((s): s is string => !!s)),
  );

  return (
    <section className="stack">
      <p>
        <Link to="/competencies">← {t('skills.title')}</Link>
      </p>
      <h1>
        {learner === userId
          ? t('profiles.title')
          : t('aptitudes.coverageOf', { name: name(learner) })}
      </h1>
      <p className="lead">{t('profiles.intro')}</p>
      {learner === userId && (
        <p>
          <Link to="/portfolio">{t('portfolio.nav')}</Link>
        </p>
      )}
      {staff && (
        <label>
          {t('aptitudes.learner')}
          <select
            value={learner}
            onChange={(e) =>
              setParams(e.target.value === userId ? {} : { learner: e.target.value })
            }
          >
            {Object.keys(tenant.members).map((u) => (
              <option key={u} value={u}>
                {name(u)}
              </option>
            ))}
          </select>
        </label>
      )}
      {profiles.length === 0 && <p className="card">{t('profiles.empty')}</p>}
      {profiles.map((g) => (
        <section key={g.dimension.id} className="stack" aria-label={loc.name(g.dimension)}>
          <h2>{loc.name(g.dimension)}</h2>
          <div className="profiles">
            {g.values.map((v) => (
              <ProfileCard key={v.id} profile={v} learner={learner} />
            ))}
          </div>
        </section>
      ))}
      {[...sources].map((id) => {
        const f = framework.frameworks[id];
        return (
          f && (
            <p key={id} className="hint">
              {t('skills.source', { name: f.name })}
              {f.license && <> · {f.license}</>}
              {f.note && <> {f.note}</>}
            </p>
          )
        );
      })}
    </section>
  );
}

function ProfileCard({ profile, learner }: { profile: DimensionValue; learner: string }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const target = useRuntimeState((r) => targetOf(r.state, tenantId, userId));
  const aim = useAction(() => dispatch(d.setTarget(userId, tenantId, profile.id)));
  const framework = useFramework();
  const loc = useLocalized();
  const groups = aptitudeGroups(framework, profile.id);
  const levels = useRuntimeState((r) => {
    const map = new Map<string, LevelInfo>();
    for (const g of groups) {
      for (const c of g.competencies) map.set(c.id, levelInfo(r.state, tenantId, learner, c.id));
    }
    return map;
  });
  const reached = (ids: string[]) => ids.filter((id) => (levels.get(id)?.level ?? 0) > 0).length;
  const titleId = `profile-${profile.id}`;
  return (
    <article className="card stack" aria-labelledby={titleId}>
      <div className="row">
        <h3 id={titleId}>{loc.label(profile)}</h3>
        {learner === userId &&
          (target === profile.id ? (
            <span className="tag target-tag">{t('target.yours')}</span>
          ) : (
            <button
              type="button"
              className="secondary"
              disabled={aim.pending}
              onClick={() => void aim.run()}
              aria-label={t('target.aimFor', { name: loc.label(profile) })}
            >
              {t('target.aim')}
            </button>
          ))}
      </div>
      {loc.describe(profile) && <p className="hint">{loc.describe(profile)}</p>}
      <ul className="plain stack">
        {groups.map((group) => {
          const items = [...group.competencies].sort((x, y) =>
            loc.name(x).localeCompare(loc.name(y), locale),
          );
          const done = reached(items.map((c) => c.id));
          const title = group.aptitude ? loc.label(group.aptitude) : t('aptitudes.other');
          return (
            <li key={group.aptitude?.id ?? 'other'}>
              <details>
                <summary>
                  <span className="coverage">
                    <span>{title}</span>
                    <span className="meter-cell">
                      <span className="meter" aria-hidden="true">
                        <span style={{ width: `${Math.round((done / items.length) * 100)}%` }} />
                      </span>
                      <span>{t('profiles.reached', { reached: done, total: items.length })}</span>
                    </span>
                  </span>
                </summary>
                <ul className="plain">
                  {items.map((c) => {
                    const info = levels.get(c.id);
                    return (
                      <li key={c.id} className="skill">
                        <Link to={`/competencies/${c.id}`}>{loc.name(c)}</Link>
                        <LevelPips level={info?.level ?? 0} levels={c.levels} />
                      </li>
                    );
                  })}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
