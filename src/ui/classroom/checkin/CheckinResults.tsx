import { MIN_OPINIONS, OPINIONS, opinionsOf, selfViews, type OpinionWhen } from '@/modules/checkin';
import { focusOf, ratingsIn } from '@/modules/assessment';
import { learnersOf, type LiveSession } from '@/modules/classroom';
import { useRatingLabel } from '../../assessment/ratingLabel';
import { useDisplayNames } from '../../common/names';
import { useFramework, useLocalized } from '../../competency/common';
import { Score } from '../../feedback/RatingInput';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';

/** For the session's trainers: how learners see their progress, next to the rating, and what they thought. */
export function CheckinResults({ session }: { session: LiveSession }) {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const framework = useFramework();
  const loc = useLocalized();
  const label = useRatingLabel();
  const { views, opinions } = useRuntimeState((r) => ({
    views: learnersOf(r.state, session).flatMap((learner) => {
      const self = selfViews(r.state, tenantId, learner, [session.id]);
      const ratings = ratingsIn(r.state, tenantId, session.id, learner);
      const order = focusOf(r.state, tenantId, session);
      return Object.entries(self)
        .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
        .map(([skill, view]) => ({ learner, skill, ...view, trainer: ratings[skill]?.rating }));
    }),
    opinions: (Object.keys(OPINIONS) as OpinionWhen[]).map((when) => ({
      when,
      ...opinionsOf(r.state, tenantId, [session.id], when),
    })),
  }));
  const given = opinions.filter((o) => o.answers.length);
  if (!views.length && !given.length) return null;
  const level = (n: number | undefined) => (n ? label(n) : '—');
  const rows = [...views].sort((a, b) => name(a.learner).localeCompare(name(b.learner), locale));
  return (
    <section className="card stack" aria-labelledby="checkin-results">
      <h2 id="checkin-results">{t('checkin.results')}</h2>
      {rows.length > 0 && (
        <div className="table-wrap" tabIndex={0} role="group" aria-label={t('checkin.progress')}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t('register.learner')}</th>
                <th scope="col">{t('checkin.skill')}</th>
                <th scope="col">{t('checkin.selfBefore')}</th>
                <th scope="col">{t('checkin.selfAfter')}</th>
                <th scope="col">{t('checkin.trainerSays')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.learner}:${r.skill}`}>
                  <th scope="row">{name(r.learner)}</th>
                  <td>{loc.name(framework.competencies[r.skill], r.skill)}</td>
                  <td>{level(r.before)}</td>
                  <td>{level(r.after)}</td>
                  <td>{level(r.trainer)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {given.map(({ when, answers, averages }) => (
        <div key={when} className="stack">
          <h3>
            {t(when === 'end' ? 'checkin.opinions' : 'checkin.opinionsLater')}{' '}
            <span className="muted">· {tn('checkin.answers', answers.length)}</span>
          </h3>
          {averages ? (
            <ul className="plain">
              {OPINIONS[when].map((item) => (
                <li key={item} className="row">
                  <span>{t(`checkin.item.${item}`)}</span>
                  {averages[item] !== undefined && <Score score={averages[item]} />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">{t('checkin.tooFew', { n: MIN_OPINIONS })}</p>
          )}
          {answers.some((a) => a.comment) && (
            <ul>
              {answers.map(
                (a) =>
                  a.comment && (
                    <li key={a.learner}>
                      {a.comment} <span className="muted">— {name(a.learner)}</span>
                    </li>
                  ),
              )}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
