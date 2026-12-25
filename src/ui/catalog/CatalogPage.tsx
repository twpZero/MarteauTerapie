import { alignmentsFor } from '@/modules/competency';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  canSeeCourse,
  canSeePath,
  catalogDrafts as c,
  catalogOf,
  courseProgress,
  courseStatus,
  shownLanguage,
  type Course,
  type LearningPath,
} from '@/modules/catalog';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { KeystoneShape } from '../competency/forge/tiles';
import { useTarget } from '../competency/TargetJob';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { RequirementList } from '../requirements/RequirementList';
import { TrainerName } from '../trainers/TrainerName';
import { useTitleLanguage } from '../translate/useReading';

export function CatalogPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const author = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.author'));
  const planner = useRuntimeState(
    (r) =>
      can(r.state, tenantId, userId, 'content.author') ||
      can(r.state, tenantId, userId, 'sessions.manage'),
  );
  const courses = useReaderState((r) =>
    Object.values(catalogOf(r.state).courses).filter(
      (x) => x.tenant === tenantId && canSeeCourse(r.state, tenantId, userId, x.id),
    ),
  );
  const paths = useReaderState((r) =>
    Object.values(catalogOf(r.state).paths).filter(
      (x) => x.tenant === tenantId && canSeePath(r.state, tenantId, userId, x.id),
    ),
  );

  return (
    <section className="stack">
      <header className="page-head">
        <h1>{t('catalog.title')}</h1>
        <p className="lead">{t('catalog.intro')}</p>
        {planner && (
          <p className="inline">
            {author && <Link to="/catalog/access">{t('accessGrid.link')}</Link>}
            <Link to="/catalog/gaps">{t('gaps.link')}</Link>
          </p>
        )}
      </header>
      {author && <NewContent />}
      {paths.length > 0 && (
        <>
          <h2>{t('catalog.paths')}</h2>
          <div className="course-grid">
            {paths.map((p) => (
              <PathCard key={p.id} path={p} />
            ))}
          </div>
        </>
      )}
      {/* Without paths the page's title already says it */}
      <h2 className={paths.length === 0 ? 'visually-hidden' : undefined}>{t('catalog.courses')}</h2>
      {courses.length === 0 ? (
        <p className="muted">{t('catalog.none')}</p>
      ) : (
        <div className="course-grid">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}

/** Tells a reader the content isn't in their language, before they open it. */
function OnlyIn({ item }: { item: Course | LearningPath }) {
  const { t, locale } = useI18n();
  const shown = shownLanguage(item, locale);
  if (!shown || shown === locale) return null;
  return (
    <span className="tag muted-tag">
      {t('translate.inLanguage', { language: t(`language.${shown}`) })}
    </span>
  );
}

function CourseCard({ course }: { course: Course }) {
  const { t } = useI18n();
  const lang = useTitleLanguage(course.id);
  const { tenantId, userId } = useOrg();
  const status = useRuntimeState((r) => courseStatus(r.state, tenantId, userId, course.id));
  const progress = useRuntimeState((r) => courseProgress(r.state, tenantId, userId, course.id));
  const target = useTarget();
  const forTarget = useRuntimeState(
    (r) =>
      !!target &&
      alignmentsFor(r.state, tenantId, { kind: 'course', id: course.id }).some((a) =>
        target.missing.has(a.competency),
      ),
  );
  return (
    <article className="card stack course-card" aria-labelledby={`c-${course.id}`}>
      <div className="course-card__head">
        <KeystoneShape id={course.id} share={progress.total ? progress.done / progress.total : 0} />
        <div>
          <h3 id={`c-${course.id}`}>
            <Link className="card-link" lang={lang} to={`/courses/${course.id}`}>
              {course.title}
            </Link>
          </h3>
          <p className="byline">
            {t('catalog.by')} <TrainerName userId={course.owner} />
          </p>
        </div>
      </div>
      {course.summary && <p className="muted">{course.summary}</p>}
      <p className="badges">
        <OnlyIn item={course} />
        {!course.published && <span className="tag muted-tag">{t('catalog.draft')}</span>}
        {!status.unlocked && <span className="tag muted-tag">{t('catalog.locked')}</span>}
        {progress.completed && <span className="tag ok-tag">{t('catalog.completed')}</span>}
        {forTarget && !progress.completed && (
          <span className="tag target-tag">{t('target.forTarget')}</span>
        )}
      </p>
      <progress
        className="visually-hidden"
        max={Math.max(progress.total, 1)}
        value={progress.done}
        aria-label={t('catalog.progress', { done: progress.done, total: progress.total })}
      />
      <span className="hint">
        {t('catalog.progress', { done: progress.done, total: progress.total })}
      </span>
      <RequirementList missing={status.missing} />
    </article>
  );
}

function PathCard({ path }: { path: LearningPath }) {
  const { t } = useI18n();
  const lang = useTitleLanguage(path.id);
  return (
    <article className="card stack course-card" aria-labelledby={`p-${path.id}`}>
      <h3 id={`p-${path.id}`}>
        <Link className="card-link" lang={lang} to={`/paths/${path.id}`}>
          {path.title}
        </Link>
      </h3>
      {path.summary && <p className="muted">{path.summary}</p>}
      <p className="badges">
        <OnlyIn item={path} />
        {!path.published && <span className="tag muted-tag">{t('catalog.draft')}</span>}
      </p>
    </article>
  );
}

function NewContent() {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const [kind, setKind] = useState<'course' | 'path'>('course');
  const [title, setTitle] = useState('');
  const create = useAction(async () => {
    if (kind === 'course') {
      const id = newId('course');
      await dispatch(c.createCourse(userId, tenantId, id, { title, language: locale }));
      navigate(`/courses/${id}/edit`);
    } else {
      const id = newId('path');
      await dispatch(c.createPath(userId, tenantId, id, { title, language: locale, courses: [] }));
      navigate(`/paths/${id}`);
    }
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void create.run();
  };
  return (
    <form className="inline new-content" onSubmit={submit} aria-label={t('catalog.newCourse')}>
      <label>
        {t('catalog.create')}
        <select value={kind} onChange={(e) => setKind(e.target.value as 'course' | 'path')}>
          <option value="course">{t('catalog.newCourse')}</option>
          <option value="path">{t('catalog.newPath')}</option>
        </select>
      </label>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <button type="submit" disabled={create.pending}>
        {t('catalog.create')}
      </button>
      <ErrorText error={create.error} />
    </form>
  );
}
