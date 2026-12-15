import { useState, type FormEvent } from 'react';
import { courseOf, progressOf } from '@/modules/catalog';
import { feedbackDrafts as f, relationOf, tenantFeedback } from '@/modules/feedback';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { RatingInput, Score } from './RatingInput';

/** Average rating of a course, for its page. */
export function CourseScore({ courseId }: { courseId: string }) {
  const { tn } = useI18n();
  const { tenantId } = useOrg();
  const ratings = useRuntimeState((r) =>
    Object.values(tenantFeedback(r.state, tenantId).courseRatings[courseId] ?? {}).map(
      (x) => x.rating,
    ),
  );
  if (ratings.length === 0) return null;
  const average = Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100;
  return (
    <p>
      <Score score={average} /> <span className="muted">· {tn('fb.ratings', ratings.length)}</span>
    </p>
  );
}

/** Learners who finished a course rate it; it counts as learner feedback for its owner. */
export function CourseRatingPanel({ courseId }: { courseId: string }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const view = useRuntimeState((r) => {
    const course = courseOf(r.state, tenantId, courseId);
    if (!course || course.owner === userId) return undefined;
    if (!progressOf(r.state, tenantId, userId).courses[courseId]) return undefined;
    return {
      owner: course.owner,
      relation: relationOf(r.state, tenantId, userId, course.owner),
      previous: tenantFeedback(r.state, tenantId).courseRatings[courseId]?.[userId],
    };
  });
  const [rating, setRating] = useState<number | undefined>(view?.previous?.rating);
  const [comment, setComment] = useState(view?.previous?.comment ?? '');
  const [sent, setSent] = useState(false);
  const save = useAction(async () => {
    await dispatch(
      f.rateCourse(userId, tenantId, courseId, {
        user: view!.owner,
        relation: view!.relation,
        rating: rating!,
        comment,
      }),
    );
    setSent(true);
  });
  if (!view) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(false);
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="rate-title">
      <h2 id="rate-title">{t('fb.rateCourse')}</h2>
      <RatingInput
        legend={t('fb.yourRating')}
        name="course-rating"
        value={rating}
        onChange={setRating}
      />
      <label>
        {t('fb.comment')}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          maxLength={2000}
        />
      </label>
      <p>
        <button type="submit" disabled={save.pending}>
          {view.previous ? t('fb.update') : t('fb.submit')}
        </button>
      </p>
      {sent && <p role="status">{t('fb.sent')}</p>}
      <ErrorText error={save.error} />
    </form>
  );
}
