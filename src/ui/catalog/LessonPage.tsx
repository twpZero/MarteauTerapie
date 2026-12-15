import { Link, useParams } from 'react-router-dom';
import {
  canEditCourse,
  canSeeCourse,
  catalogDrafts as c,
  courseOf,
  exerciseOf,
  lessonExercisesPassed,
  lessonOf,
  lessonStatus,
  progressOf,
} from '@/modules/catalog';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { BlockView } from './BlockView';
import { ExercisePlayer } from './ExercisePlayer';
import { RequirementList } from '../requirements/RequirementList';
import { useLearningActivity } from '../time/LearningClock';

export function LessonPage() {
  const { t } = useI18n();
  const { courseId = '', lessonId = '' } = useParams();
  const { tenantId, userId, dispatch } = useOrg();
  const view = useRuntimeState((r) => {
    const lesson = lessonOf(r.state, tenantId, lessonId);
    if (!lesson || lesson.course !== courseId || !canSeeCourse(r.state, tenantId, userId, courseId))
      return undefined;
    const course = courseOf(r.state, tenantId, courseId)!;
    const index = course.lessons.indexOf(lessonId);
    return {
      course,
      lesson,
      exercises: lesson.exercises.map((id) => exerciseOf(r.state, tenantId, id)!),
      status: lessonStatus(r.state, tenantId, userId, lessonId),
      done: !!progressOf(r.state, tenantId, userId).lessons[lessonId],
      exercisesPassed: lessonExercisesPassed(r.state, tenantId, userId, lessonId),
      editable: canEditCourse(r.state, tenantId, userId, courseId),
      next: course.lessons[index + 1],
    };
  });
  const complete = useAction(() =>
    dispatch(c.completeLesson(userId, tenantId, courseId, lessonId)),
  );
  useLearningActivity(
    view?.status.unlocked ? { activity: 'lesson', course: courseId, lesson: lessonId } : undefined,
  );
  if (!view) return <NotFound />;
  const { course, lesson, exercises, status, done, exercisesPassed, editable, next } = view;

  return (
    <section className="stack lesson">
      <p>
        <Link to={`/courses/${course.id}`}>← {course.title}</Link>
      </p>
      <h1>{lesson.title}</h1>
      {editable && (
        <p>
          <Link to={`/courses/${course.id}/lessons/${lesson.id}/edit`}>{t('lesson.edit')}</Link>
        </p>
      )}
      {!status.unlocked ? (
        <>
          <p>{t('lesson.locked')}</p>
          <RequirementList missing={status.missing} />
        </>
      ) : (
        <>
          <p className="hint">
            {t('time.recordedHere')} <Link to="/time/me">{t('time.seeMine')}</Link>
          </p>
          {lesson.blocks.map((b) => (
            <BlockView key={b.id} block={b} />
          ))}
          {exercises.length > 0 && <h2>{t('lesson.exercises')}</h2>}
          {exercises.map((x) => (
            <ExercisePlayer key={x.id} exercise={x} disabled={false} />
          ))}
          <div className="inline">
            {done ? (
              <p className="tag">{t('lesson.completed')}</p>
            ) : (
              <button
                type="button"
                disabled={!exercisesPassed || complete.pending}
                onClick={() => void complete.run()}
              >
                {t('lesson.complete')}
              </button>
            )}
            {done && next && (
              <Link className="button" to={`/courses/${course.id}/lessons/${next}`}>
                {t('lesson.next')}
              </Link>
            )}
          </div>
          {!exercisesPassed && <p className="hint">{t('lesson.passExercises')}</p>}
          <ErrorText error={complete.error} />
        </>
      )}
    </section>
  );
}
