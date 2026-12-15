import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { canAccess } from '@/modules/access';
import {
  canSeeCourse,
  canSeePath,
  catalogDrafts as c,
  catalogOf,
  courseProgress,
  pathOf,
  type LearningPath,
} from '@/modules/catalog';
import { SharingPanel } from '../access/SharingPanel';
import { AlignmentPanel } from '../competency/AlignmentPanel';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

export function PathPage() {
  const { t } = useI18n();
  const { pathId = '' } = useParams();
  const { tenantId, userId, dispatch } = useOrg();
  const view = useRuntimeState((r) => {
    if (!canSeePath(r.state, tenantId, userId, pathId)) return undefined;
    const path = pathOf(r.state, tenantId, pathId)!;
    return {
      path,
      editable: canAccess(r.state, tenantId, userId, { kind: 'path', id: pathId }, 'edit'),
      courses: path.courses
        .filter((id) => canSeeCourse(r.state, tenantId, userId, id))
        .map((id) => ({
          course: catalogOf(r.state).courses[id]!,
          progress: courseProgress(r.state, tenantId, userId, id),
        })),
    };
  });
  const action = useAction(dispatch);
  if (!view) return <NotFound />;
  const { path, editable, courses } = view;

  return (
    <section className="stack">
      <p>
        <Link to="/catalog">← {t('catalog.title')}</Link>
      </p>
      <h1>{path.title}</h1>
      {path.summary && <p className="lead">{path.summary}</p>}
      <ol className="lessons">
        {courses.map(({ course, progress }) => (
          <li key={course.id} className={progress.completed ? 'is-done' : ''}>
            <Link to={`/courses/${course.id}`}>{course.title}</Link>
            <span className="hint">
              {t('catalog.progress', { done: progress.done, total: progress.total })}
            </span>
            {progress.completed && <span className="tag">{t('catalog.completed')}</span>}
          </li>
        ))}
      </ol>
      {editable && (
        <>
          <PathForm key={JSON.stringify([path.title, path.summary, path.courses])} path={path} />
          <div className="card inline">
            <span>{path.published ? t('editor.published') : t('editor.unpublished')}</span>
            <button
              type="button"
              onClick={() =>
                void action.run(
                  path.published
                    ? c.unpublishPath(userId, tenantId, path.id)
                    : c.publishPath(userId, tenantId, path.id),
                )
              }
            >
              {path.published ? t('editor.unpublish') : t('editor.publish')}
            </button>
            <ErrorText error={action.error} />
          </div>
          <AlignmentPanel target={{ kind: 'path', id: path.id }} />
          <SharingPanel resource={{ kind: 'path', id: path.id }} />
        </>
      )}
    </section>
  );
}

function PathForm({ path }: { path: LearningPath }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const all = useRuntimeState((r) =>
    Object.values(catalogOf(r.state).courses).filter(
      (x) => x.tenant === tenantId && canSeeCourse(r.state, tenantId, userId, x.id),
    ),
  );
  const [title, setTitle] = useState(path.title);
  const [summary, setSummary] = useState(path.summary);
  const [courses, setCourses] = useState(path.courses);
  const save = useAction(() =>
    dispatch(c.updatePath(userId, tenantId, path.id, { title, summary, courses })),
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  const ordered = [
    ...courses.map((id) => all.find((x) => x.id === id)).filter((x) => !!x),
    ...all.filter((x) => !courses.includes(x.id)),
  ];
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('common.edit')}>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('common.summary')}
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={2}
          maxLength={1000}
        />
      </label>
      <fieldset className="checks column">
        <legend>{t('editor.pathCourses')}</legend>
        {ordered.map((x) => (
          <label key={x.id} className="check">
            <input
              type="checkbox"
              checked={courses.includes(x.id)}
              onChange={(e) =>
                setCourses((cs) =>
                  e.target.checked ? [...cs, x.id] : cs.filter((id) => id !== x.id),
                )
              }
            />
            {x.title}
          </label>
        ))}
      </fieldset>
      <button type="submit" disabled={save.pending}>
        {t('common.save')}
      </button>
      <ErrorText error={save.error} />
    </form>
  );
}
