import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { catalogOf, progressOf } from '@/modules/catalog';
import { classroomOf, learnersOf } from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { learnersInScope } from '@/modules/stats';
import { trainingsToCertify, trainingTime, type TrainingSuggestion } from '@/modules/timekeeping';
import { formatDay } from '../classroom/time';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { Dates } from './Dates';
import { fold } from './registry';
import { pastSessions, seesSession } from './start';

const SHOWN = 12;
const PARAM = { sessions: 'session', path: 'path', course: 'course' } as const;

/** Finished trainings still without certificates, for those the viewer may see. */
function useTrainingsToCertify(): TrainingSuggestion[] {
  const { tenantId, userId } = useOrg();
  const scope = useStatsScope();
  const [now] = useState(() => Date.now());
  return useRuntimeState((r) => {
    const mine = new Set(learnersInScope(r.state, tenantId, scope));
    return trainingsToCertify(r.state, tenantId, now, {
      sees: (u) => scope.all || mine.has(u),
      runs: seesSession(r.state, tenantId, userId, scope),
    });
  });
}

/** What is ready to certify: one line per training, one tap to check it. */
export function ToCertify({ learner }: { learner?: string }) {
  const { t, tn } = useI18n();
  const [all, setAll] = useState(false);
  const found = useTrainingsToCertify().filter((x) => !learner || x.learners.includes(learner));
  if (!found.length) return null;
  const shown = all ? found : found.slice(0, 5);
  return (
    <section className="stack" aria-labelledby="to-certify">
      <h2 id="to-certify">{t('certs.toPrepare')}</h2>
      <ul className="plain stack">
        {shown.map((x) => (
          <li key={`${x.kind}-${x.id}`} className="card cert-todo">
            <span>
              <strong>{x.title}</strong>{' '}
              <span className="muted">
                <Dates from={x.first} to={x.last} /> · {tn('certs.people', x.learners.length)}
              </span>
            </span>
            <Link
              className="button"
              to={`/certificates/new?${PARAM[x.kind]}=${x.id}${learner ? `&learner=${learner}` : ''}`}
              aria-label={t('certs.prepareFor', { title: x.title })}
            >
              {t('certs.check')}
            </Link>
          </li>
        ))}
      </ul>
      {found.length > shown.length && (
        <div>
          <button type="button" className="secondary" onClick={() => setAll(true)}>
            {t('certs.more')}
          </button>
        </div>
      )}
    </section>
  );
}

/** Any training: a session, a course, a path or a group's latest sessions. */
export function ChooseTraining() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const [params] = useSearchParams();
  const scope = useStatsScope();
  const name = useDisplayNames();
  const learner = params.get('learner') ?? undefined;
  const [query, setQuery] = useState('');
  const [now] = useState(() => Date.now());
  const choices = useRuntimeState((r) => {
    const { state } = r;
    const room = classroomOf(state, tenantId);
    const catalog = catalogOf(state);
    const inTenant = <T extends { tenant: string; archived?: boolean }>(all: Record<string, T>) =>
      Object.values(all).filter((x) => x.tenant === tenantId && !x.archived);
    const followed = (course: string) =>
      !learner ||
      !!progressOf(state, tenantId, learner).courses[course] ||
      trainingTime(state, tenantId, learner, { sessions: [], courses: [course] }).realised > 0;
    return [
      ...pastSessions(state, tenantId, now)
        .filter(seesSession(state, tenantId, userId, scope))
        .filter(
          (s) =>
            !learner ||
            learnersOf(state, s).includes(learner) ||
            !!room.attendance[s.id]?.[learner],
        )
        .map((s) => ({
          kind: 'session' as const,
          id: s.id,
          title: s.title,
          day: formatDay(s.start, locale),
        })),
      ...inTenant(groupsState(state).groups)
        .filter((g) => scope.groups.includes(g.id) && (!learner || !!g.members[learner]))
        .map((g) => ({ kind: 'group' as const, id: g.id, title: g.name, day: '' })),
      ...inTenant(catalog.paths)
        .filter((p) => p.courses.some(followed))
        .map((p) => ({ kind: 'path' as const, id: p.id, title: p.title, day: '' })),
      ...inTenant(catalog.courses)
        .filter((c) => followed(c.id))
        .map((c) => ({ kind: 'course' as const, id: c.id, title: c.title, day: '' })),
    ];
  });
  const words = fold(query).split(/\s+/).filter(Boolean);
  const found = choices.filter((c) =>
    words.every((w) => fold(`${c.title} ${c.day} ${t(`certs.kind.${c.kind}`)}`).includes(w)),
  );
  return (
    <>
      <h1>{learner ? t('certs.chooseFor', { name: name(learner) }) : t('certs.chooseTitle')}</h1>
      <ToCertify {...(learner ? { learner } : {})} />
      <search>
        <label>
          {t('certs.anotherTraining')}
          <input
            type="search"
            className="wide"
            value={query}
            placeholder={t('certs.chooseHint')}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </search>
      {found.length === 0 ? (
        <p className="muted">{t('certs.noTraining')}</p>
      ) : (
        <ul className="plain cert-choices">
          {found.slice(0, SHOWN).map((c) => (
            <li key={`${c.kind}-${c.id}`}>
              <Link
                to={`/certificates/new?${c.kind}=${c.id}${learner ? `&learner=${learner}` : ''}`}
              >
                {c.title}
              </Link>{' '}
              <span className="muted">
                {t(`certs.kind.${c.kind}`)}
                {c.day && ` · ${c.day}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      {found.length > SHOWN && <p className="hint">{t('certs.narrow')}</p>}
    </>
  );
}
