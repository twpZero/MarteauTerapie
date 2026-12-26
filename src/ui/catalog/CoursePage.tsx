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
import { Check, ChevronRight, Lock } from 'lucide-react';
import { KeystoneShape } from '../competency/forge/tiles';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { NotFound } from '../common/NotFound';
import { RequirementList } from '../requirements/RequirementList';
import { CourseRatingPanel, CourseScore } from '../feedback/CourseRating';
import { TrainerName } from '../trainers/TrainerName';
import { TranslationNotice } from '../translate/TranslationNotice';
import { useReading } from '../translate/useReading';

export function CoursePage() {
  const { t } = useI18n();
  const { courseId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const reading = useReading(courseId, (state) => canEditCourse(state, tenantId, userId, courseId));
  const { langOf, search } = reading;
  const view = useRuntimeState((r) => {
    if (!canSeeCourse(r.state, tenantId, userId, courseId)) return undefined;
    const course = courseOf(reading.state, tenantId, courseId)!;
    const progress = progressOf(r.state, tenantId, userId);
    return {
      course,
      editable: canEditCourse(r.state, tenantId, userId, courseId),
      status: courseStatus(r.state, tenantId, userId, courseId),
      summary: courseProgress(r.state, tenantId, userId, courseId),
      lessons: course.lessons.map((id) => ({
        lesson: lessonOf(reading.state, tenantId, id)!,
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
      <header className="course-hero">
        <KeystoneShape
          id={course.id}
          size={96}
          share={summary.total ? summary.done / summary.total : 0}
        />
        <div className="stack-tight">
          <h1 lang={langOf(course, 'title')}>{course.title}</h1>
          <p className="byline">
            {t('catalog.by')} <TrainerName userId={course.owner} />
            {summary.total > 0 && (
              <> · {t('catalog.progress', { done: summary.done, total: summary.total })}</>
            )}
          </p>
        </div>
      </header>
      {course.summary && (
        <p className="lead" lang={langOf(course, 'summary')}>
          {course.summary}
        </p>
      )}
      <TranslationNotice reading={reading} items={[course.id]} />
      <CourseScore courseId={course.id} />
      {summary.completed && <p className="tag ok-tag">{t('course.completedOn')}</p>}
      <RequirementList missing={status.missing} />
      <div className="inline">
        {next && (
          <Link className="button" to={`/courses/${course.id}/lessons/${next.lesson.id}${search}`}>
            {summary.done === 0 ? t('course.start') : t('course.continue')}
          </Link>
        )}
        {editable && (
          <>
            <Link className="button secondary" to={`/courses/${course.id}/edit`}>
              {t('course.edit')}
            </Link>
            <Link className="button secondary" to={`/courses/${course.id}/translate`}>
              {t('translate.link')}
            </Link>
            <Link className="button secondary" to={`/certificates/new?course=${course.id}`}>
              {t('certs.prepare')}
            </Link>
          </>
        )}
      </div>
      <h2>{t('course.lessons')}</h2>
      {lessons.length === 0 ? (
        <p className="muted">{t('course.noLessons')}</p>
      ) : (
        <ol className="lessons">
          {lessons.map(({ lesson, done, status: s }, i) => (
            <li
              key={lesson.id}
              className={
                done
                  ? 'is-done'
                  : !s.unlocked
                    ? 'is-locked'
                    : lesson.id === next?.lesson.id
                      ? 'is-next'
                      : undefined
              }
            >
              <span className="lessons__mark" aria-hidden="true">
                {done ? <Check className="icon" /> : s.unlocked ? i + 1 : <Lock className="icon" />}
              </span>
              {s.unlocked ? (
                <Link
                  className="card-link"
                  lang={langOf(lesson, 'title')}
                  to={`/courses/${course.id}/lessons/${lesson.id}${search}`}
                >
                  {lesson.title}
                </Link>
              ) : (
                <span lang={langOf(lesson, 'title')}>{lesson.title}</span>
              )}
              {done && <span className="tag ok-tag">{t('catalog.completed')}</span>}
              {!s.unlocked && <span className="tag muted-tag">{t('catalog.locked')}</span>}
              {s.unlocked && <ChevronRight className="icon lessons__go" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      )}
      <CourseRatingPanel courseId={course.id} />
    </section>
  );
}
