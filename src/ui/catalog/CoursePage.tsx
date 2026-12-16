import { Link, useParams } from 'react-router-dom';
import {
  canEditCourse,
  canSeeCourse,
  courseOf,
  courseProgress,
  courseStatus,
  lessonOf,
  lessonStatus,
  progressOf,
} from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { NotFound } from '../common/NotFound';
import { RequirementList } from '../requirements/RequirementList';
import { CourseRatingPanel, CourseScore } from '../feedback/CourseRating';
import { TrainerName } from '../trainers/TrainerName';

export function CoursePage() {
  const { t } = useI18n();
  const { courseId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const view = useRuntimeState((r) => {
    if (!canSeeCourse(r.state, tenantId, userId, courseId)) return undefined;
    const course = courseOf(r.state, tenantId, courseId)!;
    const progress = progressOf(r.state, tenantId, userId);
    return {
      course,
      editable: canEditCourse(r.state, tenantId, userId, courseId),
      status: courseStatus(r.state, tenantId, userId, courseId),
      summary: courseProgress(r.state, tenantId, userId, courseId),
      lessons: course.lessons.map((id) => ({
        lesson: lessonOf(r.state, tenantId, id)!,
        done: !!progress.lessons[id],
        status: lessonStatus(r.state, tenantId, userId, id),
      })),
    };
  });
  if (!view) return <NotFound />;
  const { course, editable, status, summary, lessons } = view;
  const next = lessons.find((l) => !l.done && l.status.unlocked);

  return (
    <section className="stack">
      <p>
        <Link to="/catalog">← {t('catalog.title')}</Link>
      </p>
      <h1>{course.title}</h1>
      <p className="byline">
        {t('catalog.by')} <TrainerName userId={course.owner} />
      </p>
      {course.summary && <p className="lead">{course.summary}</p>}
      <CourseScore courseId={course.id} />
      {summary.completed && <p className="tag">{t('course.completedOn')}</p>}
      <RequirementList missing={status.missing} />
      <div className="inline">
        {next && (
          <Link className="button" to={`/courses/${course.id}/lessons/${next.lesson.id}`}>
            {summary.done === 0 ? t('course.start') : t('course.continue')}
          </Link>
        )}
        {editable && (
          <Link className="button secondary" to={`/courses/${course.id}/edit`}>
            {t('course.edit')}
          </Link>
        )}
      </div>
      <h2>{t('course.lessons')}</h2>
      {lessons.length === 0 ? (
        <p className="muted">{t('course.noLessons')}</p>
      ) : (
        <ol className="lessons">
          {lessons.map(({ lesson, done, status: s }) => (
            <li key={lesson.id} className={done ? 'is-done' : s.unlocked ? '' : 'is-locked'}>
              {s.unlocked ? (
                <Link to={`/courses/${course.id}/lessons/${lesson.id}`}>{lesson.title}</Link>
              ) : (
                <span>{lesson.title}</span>
              )}
              {done && <span className="tag">{t('catalog.completed')}</span>}
              {!s.unlocked && <span className="tag muted-tag">{t('catalog.locked')}</span>}
            </li>
          ))}
        </ol>
      )}
      <CourseRatingPanel courseId={course.id} />
    </section>
  );
}
