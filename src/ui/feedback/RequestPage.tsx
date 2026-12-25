import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { courseOf } from '@/modules/catalog';
import { tenantOf as competenciesOf } from '@/modules/competency';
import {
  canReview,
  consolidate,
  criterionAverages,
  feedbackDrafts as f,
  relationOf,
  requestOf,
  reviewsOf,
  tenantFeedback,
  type FeedbackRequest,
  type Review,
} from '@/modules/feedback';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { RatingInput, Score } from './RatingInput';

export function RequestPage() {
  const { t } = useI18n();
  const { requestId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const view = useReaderState((r) => {
    const request = requestOf(r.state, tenantId, requestId);
    if (!request) return undefined;
    const admin = can(r.state, tenantId, userId, 'feedback.manage');
    const mine = request.requester === userId;
    const reviewer = canReview(r.state, tenantId, userId, request.id);
    const answered = tenantFeedback(r.state, tenantId).reviews[request.id]?.[userId];
    // Only the people involved see a request.
    if (!mine && !admin && !reviewer && !answered) return undefined;
    const groups = groupsState(r.state).groups;
    return {
      request,
      mine,
      admin,
      reviewer,
      answered,
      skill: request.competency
        ? competenciesOf(r.state, tenantId).competencies[request.competency]
        : undefined,
      course: request.course ? courseOf(r.state, tenantId, request.course) : undefined,
      groups: request.groups.map((id) => groups[id]?.name ?? id),
    };
  });
  if (!view) return <NotFound />;
  const { request, skill, course } = view;
  const invited = [
    ...(request.open ? [t('fb.anyone')] : []),
    ...request.reviewers.map(name).sort((a, b) => a.localeCompare(b)),
    ...view.groups.map((g) => t('fb.group', { name: g })),
  ];

  return (
    <section className="stack">
      <p>
        <Link to="/feedback">← {t('fb.title')}</Link>
      </p>
      <div className="title-row">
        <h1>{request.title}</h1>
        <span className={request.status === 'open' ? 'tag' : 'tag muted-tag'}>
          {t(`fb.status.${request.status}`)}
        </span>
      </div>
      {request.message && <p className="lead">{request.message}</p>}
      <dl className="facts">
        <dt>{t('fb.kind')}</dt>
        <dd>{t(`fb.kind.${request.kind}`)}</dd>
        <dt>{t('fb.askedBy')}</dt>
        <dd>{name(request.requester)}</dd>
        {skill && (
          <>
            <dt>{t('fb.skill')}</dt>
            <dd>
              <Link to={`/competencies/${skill.id}`}>{skill.name}</Link>
            </dd>
          </>
        )}
        {course && (
          <>
            <dt>{t('fb.course')}</dt>
            <dd>
              <Link to={`/courses/${course.id}`}>{course.title}</Link>
            </dd>
          </>
        )}
        {request.link && (
          <>
            <dt>{t('fb.link')}</dt>
            <dd>
              <a href={request.link} target="_blank" rel="noopener noreferrer">
                {request.link}
              </a>
            </dd>
          </>
        )}
        <dt>{t('fb.invited')}</dt>
        <dd>{invited.join(', ')}</dd>
      </dl>
      {view.reviewer && <ReviewForm request={request} previous={view.answered} />}
      {!view.reviewer && view.answered && <p className="muted">{t('fb.thanks')}</p>}
      {(view.mine || view.admin) && <Results request={request} showNames={view.admin} />}
    </section>
  );
}

function ReviewForm({ request, previous }: { request: FeedbackRequest; previous?: Review }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const relation = useRuntimeState((r) => relationOf(r.state, tenantId, userId, request.requester));
  const [ratings, setRatings] = useState<(number | undefined)[]>(
    previous?.ratings ?? request.criteria.map(() => undefined),
  );
  const [comment, setComment] = useState(previous?.comment ?? '');
  const [sent, setSent] = useState(false);
  const save = useAction(async () => {
    await dispatch(
      f.review(userId, tenantId, request.id, {
        user: request.requester,
        relation,
        ratings: ratings as number[],
        comment,
      }),
    );
    setSent(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(false);
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="review-title">
      <h2 id="review-title">{previous ? t('fb.yourReview') : t('fb.review')}</h2>
      {request.criteria.map((c, i) => (
        <RatingInput
          key={c}
          legend={c}
          name={`criterion-${i}`}
          value={ratings[i]}
          onChange={(v) => setRatings((list) => list.map((x, j) => (j === i ? v : x)))}
        />
      ))}
      <label>
        {t('fb.comment')}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={2000}
        />
      </label>
      <p className="hint">{t('fb.privacy')}</p>
      <p>
        <button type="submit" disabled={save.pending}>
          {previous ? t('fb.update') : t('fb.submit')}
        </button>
      </p>
      {sent && <p role="status">{t('fb.sent')}</p>}
      <ErrorText error={save.error} />
    </form>
  );
}

function Results({ request, showNames }: { request: FeedbackRequest; showNames: boolean }) {
  const { t, tn } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const view = useRuntimeState((r) => {
    const reviews = reviewsOf(r.state, tenantId, request.id);
    const settings = tenantFeedback(r.state, tenantId).settings;
    const skill = request.competency
      ? competenciesOf(r.state, tenantId).competencies[request.competency]
      : undefined;
    return {
      reviews,
      settings,
      skill,
      result: consolidate(reviews, settings),
      averages: criterionAverages(request, reviews),
    };
  });
  const close = useAction(dispatch);
  const { result, reviews, skill } = view;
  const canClose = request.status === 'open' && (request.requester === userId || showNames);

  return (
    <section className="card stack" aria-labelledby="results-title">
      <h2 id="results-title">{t('fb.results')}</h2>
      <p className="muted">{tn('fb.reviews', result.count)}</p>
      {!result.enough ? (
        <p>{t('fb.notEnough', { min: view.settings.minReviews })}</p>
      ) : (
        <>
          <p>
            <Score score={result.score} />
            {result.trimmed > 0 && (
              <span className="muted"> · {t('fb.trimmed', { n: result.trimmed })}</span>
            )}
          </p>
          <ul className="plain">
            {request.criteria.map((c, i) => (
              <li key={c} className="row">
                <span>{c}</span>
                <Score score={view.averages[i] ?? 0} />
              </li>
            ))}
          </ul>
          {skill && result.points > 0 && (
            <p>
              {t(request.status === 'open' ? 'fb.worth' : 'fb.gave', {
                points: result.points,
                name: skill.name,
              })}
            </p>
          )}
          {reviews.some((r) => r.comment) && (
            <>
              <h3>{t('fb.comments')}</h3>
              <ul className="plain stack">
                {reviews
                  .filter((r) => r.comment)
                  .map((r) => (
                    <li key={r.reviewer}>
                      <blockquote>{r.comment}</blockquote>
                      <span className="muted">
                        — {showNames ? name(r.reviewer) : t(`fb.a.${r.relation}`)}
                      </span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </>
      )}
      {canClose && (
        <>
          <p className="hint">{t(skill ? 'fb.closeHint' : 'fb.closeHintNoSkill')}</p>
          <p>
            <button
              type="button"
              onClick={() => void close.run(f.close(userId, tenantId, request.id))}
              disabled={close.pending}
            >
              {t('fb.close')}
            </button>
          </p>
        </>
      )}
      <ErrorText error={close.error} />
    </section>
  );
}
