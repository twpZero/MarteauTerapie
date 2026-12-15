import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  averageRating,
  feedbackDrafts as f,
  RELATIONS,
  requestsBy,
  requestsToAnswer,
  reviewCount,
  reviewsOf,
  tenantFeedback,
  type FeedbackSettings,
  type Relation,
} from '@/modules/feedback';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { Score } from './RatingInput';

export function FeedbackPage() {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const view = useRuntimeState((r) => ({
    toAnswer: requestsToAnswer(r.state, tenantId, userId),
    mine: requestsBy(r.state, tenantId, userId).map((request) => ({
      request,
      count: reviewsOf(r.state, tenantId, request.id).length,
    })),
    counts: Object.fromEntries(
      RELATIONS.map((rel) => [rel, reviewCount(r.state, tenantId, userId, rel)]),
    ) as Record<Relation, number>,
    average: averageRating(r.state, tenantId, userId),
    admin: can(r.state, tenantId, userId, 'feedback.manage'),
  }));

  return (
    <section className="stack">
      <div className="row">
        <h1>{t('fb.title')}</h1>
        <Link className="button" to="/feedback/new">
          {t('fb.ask')}
        </Link>
      </div>
      <p className="lead">{t('fb.intro')}</p>

      <section className="card stack" aria-labelledby="to-answer-title">
        <h2 id="to-answer-title">{t('fb.toAnswer')}</h2>
        {view.toAnswer.length === 0 ? (
          <p className="muted">{t('fb.nothingToAnswer')}</p>
        ) : (
          <ul className="plain stack">
            {view.toAnswer.map(({ request, answered }) => (
              <li key={request.id} className="row">
                <span>
                  <Link to={`/feedback/${request.id}`}>{request.title}</Link>{' '}
                  <span className="muted">
                    · {t(`fb.kind.${request.kind}`)} ·{' '}
                    {t('fb.from', { name: name(request.requester) })}
                  </span>
                </span>
                {answered && <span className="tag">{t('fb.answered')}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="mine-title">
        <h2 id="mine-title">{t('fb.mine')}</h2>
        {view.mine.length === 0 ? (
          <p className="muted">{t('fb.noRequests')}</p>
        ) : (
          <ul className="plain stack">
            {view.mine.map(({ request, count }) => (
              <li key={request.id} className="row">
                <span>
                  <Link to={`/feedback/${request.id}`}>{request.title}</Link>{' '}
                  <span className="muted">
                    · {t(`fb.kind.${request.kind}`)} · {tn('fb.reviews', count)}
                  </span>
                </span>
                <span className={request.status === 'open' ? 'tag' : 'tag muted-tag'}>
                  {t(`fb.status.${request.status}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack" aria-labelledby="received-title">
        <h2 id="received-title">{t('fb.received')}</h2>
        <dl className="facts">
          {RELATIONS.map((rel) => (
            <div key={rel} className="contents">
              <dt>{t(`fb.from.${rel}`)}</dt>
              <dd>{view.counts[rel]}</dd>
            </div>
          ))}
          <dt>{t('fb.average')}</dt>
          <dd>{view.average > 0 ? <Score score={view.average} /> : t('fb.noRating')}</dd>
        </dl>
        <p className="hint">{t('fb.receivedHint')}</p>
      </section>

      {view.admin && <SettingsForm />}
    </section>
  );
}

function SettingsForm() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const current = useRuntimeState((r) => tenantFeedback(r.state, tenantId).settings);
  const [draft, setDraft] = useState<FeedbackSettings>(current);
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    await dispatch(f.saveSettings(userId, tenantId, draft));
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    void save.run();
  };
  const num = (v: string) => Math.max(0, Math.trunc(Number(v) || 0));
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="settings-title">
      <h2 id="settings-title">{t('fb.settings')}</h2>
      <p className="muted">{t('fb.settingsIntro')}</p>
      <div className="inline">
        <label>
          {t('fb.minReviews')}
          <input
            type="number"
            min={1}
            max={20}
            value={draft.minReviews}
            onChange={(e) => setDraft({ ...draft, minReviews: num(e.target.value) })}
          />
        </label>
        <label>
          {t('fb.maxPoints')}
          <input
            type="number"
            min={0}
            max={1000}
            value={draft.maxPoints}
            onChange={(e) => setDraft({ ...draft, maxPoints: num(e.target.value) })}
          />
        </label>
        {RELATIONS.map((rel) => (
          <label key={rel}>
            {t('fb.weight', { who: t(`fb.who.${rel}`) })}
            <input
              type="number"
              min={0}
              max={10}
              value={draft.weights[rel]}
              onChange={(e) =>
                setDraft({ ...draft, weights: { ...draft.weights, [rel]: num(e.target.value) } })
              }
            />
          </label>
        ))}
      </div>
      <p>
        <button type="submit" disabled={save.pending}>
          {t('common.save')}
        </button>
      </p>
      {saved && <p role="status">{t('common.saved')}</p>}
      <ErrorText error={save.error} />
    </form>
  );
}
