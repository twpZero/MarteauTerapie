import { Link } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import {
  competencyDrafts as d,
  profileProgress,
  profilesOf,
  targetOf,
  tenantOf,
} from '@/modules/competency';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { useFramework, useLocalized } from './common';

/** Items shown as next steps. */
const NEXT = 3;

/** The person's target job and the competencies it still misses: mine, or someone's. */
export function useTarget(person?: string) {
  const { tenantId, userId } = useOrg();
  const who = person ?? userId;
  return useRuntimeState((r) => {
    const target = targetOf(r.state, tenantId, who);
    if (!target) return undefined;
    const progress = profileProgress(r.state, tenantId, who, target);
    return {
      id: target,
      progress,
      missing: new Set(progress.missing.map((m) => m.competency.id)),
    };
  });
}

/** Courses aligned with each competency, published ones only. */
export function useAlignedCourses() {
  const { tenantId } = useOrg();
  return useReaderState((r) => {
    const courses = catalogOf(r.state).courses;
    const map = new Map<string, { id: string; title: string }[]>();
    for (const a of Object.values(tenantOf(r.state, tenantId).alignments)) {
      const course = a.target.kind === 'course' ? courses[a.target.id] : undefined;
      if (!course || course.tenant !== tenantId || !course.published) continue;
      map.set(a.competency, [
        ...(map.get(a.competency) ?? []),
        { id: course.id, title: course.title },
      ]);
    }
    return map;
  });
}

/** A select to choose, change or clear one's target job. */
export function TargetSelect() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const loc = useLocalized();
  const target = useTarget();
  const save = useAction((profile: string) =>
    dispatch(d.setTarget(userId, tenantId, profile || undefined)),
  );
  return (
    <>
      <label>
        {t('target.choose')}
        <select
          value={target?.id ?? ''}
          disabled={save.pending}
          onChange={(e) => void save.run(e.target.value)}
        >
          <option value="">{t('target.none')}</option>
          {profilesOf(framework).map((g) => (
            <optgroup key={g.dimension.id} label={loc.name(g.dimension)}>
              {g.values.map((v) => (
                <option key={v.id} value={v.id}>
                  {loc.label(v)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <ErrorText error={save.error} />
    </>
  );
}

/** Where the person stands in their target job, and what to work on next. */
export function TargetJobCard() {
  const { t, tn } = useI18n();
  const framework = useFramework();
  const loc = useLocalized();
  const target = useTarget();
  const courses = useAlignedCourses();
  if (profilesOf(framework).length === 0) return null;

  if (!target) {
    return (
      <section className="card stack" aria-labelledby="target-title">
        <h2 id="target-title">{t('target.title')}</h2>
        <p className="muted">{t('target.intro')}</p>
        <TargetSelect />
      </section>
    );
  }
  const { progress } = target;
  const percent = progress.total ? Math.round((progress.reached / progress.total) * 100) : 0;
  const profile = framework.values[target.id];
  return (
    <section className="card stack" aria-labelledby="target-title">
      <h2 id="target-title">
        {t('target.title')}: {loc.label(profile, target.id)}
      </h2>
      <p className="inline">
        <span>
          {t('target.progress', { reached: progress.reached, total: progress.total, percent })}
        </span>
        <meter
          min={0}
          max={Math.max(progress.total, 1)}
          value={progress.reached}
          aria-hidden="true"
        />
      </p>
      {progress.missing.length > 0 ? (
        <>
          <h3>{t('target.next')}</h3>
          <ul className="plain stack">
            {progress.missing.slice(0, NEXT).map(({ competency, points, needed }) => (
              <li key={competency.id}>
                <Link to={`/competencies/${competency.id}`}>{loc.name(competency)}</Link>{' '}
                <span className="muted">{t('target.points', { points, needed })}</span>
                {(courses.get(competency.id) ?? []).slice(0, 2).map((c) => (
                  <span key={c.id}>
                    {' '}
                    · <Link to={`/courses/${c.id}`}>{c.title}</Link>
                  </span>
                ))}
              </li>
            ))}
          </ul>
          {progress.missing.length > NEXT && (
            <p>
              <Link to="/competencies/profiles">
                {tn('target.more', progress.missing.length - NEXT)}
              </Link>
            </p>
          )}
        </>
      ) : (
        <p>{t('target.complete')}</p>
      )}
      <details>
        <summary>{t('target.change')}</summary>
        <TargetSelect />
      </details>
    </section>
  );
}
