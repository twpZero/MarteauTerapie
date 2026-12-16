import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  assessmentDrafts as a,
  RATING_POINTS,
  RATINGS,
  ratingsIn,
  type RatingValue,
} from '@/modules/assessment';
import { learnersOf, type LiveSession } from '@/modules/classroom';
import { aptitudeGroups, levelInfo, profilesOf, type LevelInfo } from '@/modules/competency';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { LevelPips, useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** "Proficient", "Expert"... for ratings 1 to 4. */
export function useRatingLabel() {
  const { t } = useI18n();
  return (rating: number) =>
    rating > 0 ? t(`rating.${rating as 1 | 2 | 3 | 4}`) : t('aptitudes.notRated');
}

/** Teachers rate each learner on a job profile's knowledge, know-how and soft skills. */
export function AptitudeRatings({ session }: { session: LiveSession }) {
  const { t } = useI18n();
  const framework = useFramework();
  const name = useDisplayNames();
  const loc = useLocalized();
  const learners = useRuntimeState((r) => learnersOf(r.state, session));
  const profiles = profilesOf(framework);
  const [learner, setLearner] = useState(learners[0] ?? '');
  const [profile, setProfile] = useState('');
  const [opened] = useState(() => Date.now());
  const started = opened >= Date.parse(session.start);

  let body;
  if (!started) body = <p className="hint">{t('aptitudes.notStarted')}</p>;
  else if (profiles.length === 0) {
    body = (
      <p className="hint">
        {t('aptitudes.noFramework')} <Link to="/competencies/manage">{t('skills.manage')}</Link>
      </p>
    );
  } else if (learners.length === 0) body = <p className="muted">{t('aptitudes.noLearners')}</p>;
  else {
    body = (
      <>
        <div className="inline">
          <label>
            {t('aptitudes.learner')}
            <select value={learner} onChange={(e) => setLearner(e.target.value)}>
              {learners.map((u) => (
                <option key={u} value={u}>
                  {name(u)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('aptitudes.profile')}
            <select value={profile} onChange={(e) => setProfile(e.target.value)}>
              <option value="">{t('aptitudes.chooseProfile')}</option>
              {profiles.map((g) => (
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
          {learner && (
            <Link to={`/competencies/profiles?learner=${encodeURIComponent(learner)}`}>
              {t('aptitudes.coverageOf', { name: name(learner) })}
            </Link>
          )}
        </div>
        {learner && profile && (
          <RatingForm
            key={`${learner}|${profile}`}
            session={session}
            learner={learner}
            profile={profile}
          />
        )}
      </>
    );
  }
  return (
    <section className="card stack" aria-labelledby="aptitudes-title">
      <h2 id="aptitudes-title">{t('aptitudes.title')}</h2>
      <p className="muted">{t('aptitudes.intro')}</p>
      {body}
    </section>
  );
}

function RatingForm({
  session,
  learner,
  profile,
}: {
  session: LiveSession;
  learner: string;
  profile: string;
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const name = useDisplayNames();
  const loc = useLocalized();
  const label = useRatingLabel();
  const current = useRuntimeState((r) => ratingsIn(r.state, tenantId, session.id, learner));
  const groups = aptitudeGroups(framework, profile);
  const levels = useRuntimeState((r) => {
    const map = new Map<string, LevelInfo>();
    for (const g of groups) {
      for (const c of g.competencies) map.set(c.id, levelInfo(r.state, tenantId, learner, c.id));
    }
    return map;
  });
  const [draft, setDraft] = useState<Record<string, RatingValue>>(() =>
    Object.fromEntries(Object.entries(current).map(([id, r]) => [id, r.rating])),
  );
  const [saved, setSaved] = useState(false);
  const changed = Object.entries(draft).filter(([id, v]) => v !== (current[id]?.rating ?? 0));
  const save = useAction(async () => {
    await dispatch(
      a.rate(userId, tenantId, session.id, { learner, ratings: Object.fromEntries(changed) }),
    );
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };

  return (
    <form
      className="stack"
      aria-label={t('aptitudes.form', { name: name(learner) })}
      onSubmit={submit}
    >
      {groups.map((g) => {
        const items = [...g.competencies].sort((x, y) =>
          loc.name(x).localeCompare(loc.name(y), locale),
        );
        const rated = items.filter((c) => (draft[c.id] ?? 0) > 0).length;
        return (
          <fieldset key={g.aptitude?.id ?? 'other'} className="stack">
            <legend>
              {g.aptitude ? loc.label(g.aptitude) : t('aptitudes.other')}{' '}
              <span className="muted">
                · {tn('aptitudes.rated', rated)} / {items.length}
              </span>
            </legend>
            <ul className="plain aptitudes">
              {items.map((c) => {
                const id = `rate-${c.id}`;
                const info = levels.get(c.id);
                return (
                  <li key={c.id} className="aptitude">
                    <label htmlFor={id}>{loc.name(c)}</label>
                    <LevelPips level={info?.level ?? 0} levels={c.levels} />
                    <select
                      id={id}
                      value={draft[c.id] ?? 0}
                      onChange={(e) => {
                        setSaved(false);
                        setDraft({ ...draft, [c.id]: Number(e.target.value) as RatingValue });
                      }}
                    >
                      <option value={0}>{label(0)}</option>
                      {RATINGS.map((n) => (
                        <option key={n} value={n}>
                          {t('rating.option', { label: label(n), points: RATING_POINTS[n]! })}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
      <p className="inline">
        <button type="submit" disabled={changed.length === 0 || save.pending}>
          {t('aptitudes.save')}
        </button>
        {saved && changed.length === 0 && <span role="status">{t('aptitudes.saved')}</span>}
      </p>
      <ErrorText error={save.error} />
    </form>
  );
}

/** What a learner was rated on in a session. */
export function MyAptitudeRatings({ session }: { session: LiveSession }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const framework = useFramework();
  const loc = useLocalized();
  const label = useRatingLabel();
  const mine = useRuntimeState((r) => ratingsIn(r.state, tenantId, session.id, userId));
  const rated = Object.entries(mine).filter(([, r]) => r.rating > 0);
  if (rated.length === 0) return null;
  return (
    <section className="card stack" aria-labelledby="my-aptitudes-title">
      <h2 id="my-aptitudes-title">{t('aptitudes.mine')}</h2>
      <ul className="plain">
        {rated.map(([id, r]) => (
          <li key={id} className="row">
            <Link to={`/competencies/${id}`}>{loc.name(framework.competencies[id], id)}</Link>
            <span className="tag">{label(r.rating)}</span>
          </li>
        ))}
      </ul>
      <p>
        <Link to="/competencies/profiles">{t('profiles.title')}</Link>
      </p>
    </section>
  );
}
