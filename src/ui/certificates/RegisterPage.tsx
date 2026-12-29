import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { groupsState, learnersOfGroup } from '@/modules/groups';
import { learnersInScope } from '@/modules/stats';
import { memberOf } from '@/modules/tenancy';
import {
  lastEmployer,
  repeatedTrainings,
  standings,
  type PersonStanding,
  type Standing,
} from '@/modules/timekeeping';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { useTimeRights } from '../time/parts';
import { longDay } from '../time/period';
import { useReaderState } from '../translate/useReading';

const STANDINGS: Standing[] = ['expired', 'due', 'never', 'valid'];

/** Who is up to date for a training, who has to do it again, and who never did. */
export function RegisterPage() {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const official = useOfficialName();
  const [now] = useState(() => Date.now());
  const [params, setParams] = useSearchParams();
  const who = params.get('who') ?? '';
  const { trainings, training, people, groups, employers } = useReaderState((r) => {
    const mine = learnersInScope(r.state, tenantId, scope);
    const seen = new Set(mine);
    const trainings = repeatedTrainings(r.state, tenantId)
      .map((x) => ({
        ...x,
        certificates: x.certificates.filter(
          (c) => memberOf(r.state, tenantId, c.learner) && (scope.all || seen.has(c.learner)),
        ),
      }))
      .filter((x) => x.certificates.length > 0)
      // Those to renew first
      .sort(
        (a, b) =>
          Number(!!b.latest.validYears) - Number(!!a.latest.validYears) ||
          a.title.localeCompare(b.title, locale),
      );
    const asked = params.get('training');
    const training =
      trainings.find((x) => x.certificates.some((c) => c.id === asked)) ?? trainings[0];
    const everyone = [
      ...new Set([...mine, ...(training?.certificates.map((c) => c.learner) ?? [])]),
    ];
    const employerOf = new Map(everyone.map((u) => [u, lastEmployer(r.state, tenantId, u)]));
    const groups = Object.values(groupsState(r.state).groups).filter(
      (g) => g.tenant === tenantId && !g.archived && (scope.all || scope.groups.includes(g.id)),
    );
    const group = groups.find((g) => who === `g:${g.id}`);
    const inGroup = group && new Set(learnersOfGroup(group));
    const shown = everyone.filter((u) =>
      inGroup ? inGroup.has(u) : who.startsWith('e:') ? employerOf.get(u) === who.slice(2) : true,
    );
    return {
      trainings,
      training,
      groups,
      employers: [...new Set([...employerOf.values()].filter((e) => e !== undefined))].sort(),
      people: training
        ? standings(r.state, tenantId, training, shown, now).map((p) => ({
            ...p,
            employer: employerOf.get(p.learner),
          }))
        : [],
    };
  });
  if (!rights.team) return <Navigate to="/certificates/me" replace />;
  const set = (key: string, value: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  const sorted = [...people].sort((a, b) =>
    official(a.learner).localeCompare(official(b.learner), locale),
  );
  const toPlan = sorted.filter((p) => p.standing !== 'valid' && !p.planned).map((p) => p.learner);
  const exportCsv = () =>
    downloadText(
      `${fileSlug(t('renewal.title'), training!.title)}.csv`,
      toCsv(
        [
          [
            t('certs.person'),
            t('certs.employer'),
            t('certs.training'),
            t('certs.status'),
            t('renewal.last'),
            t('renewal.until'),
            t('renewal.next'),
          ],
          ...sorted.map((p) => [
            official(p.learner),
            p.employer ?? '',
            training!.title,
            t(`renewal.${p.standing}`),
            p.certificate?.to ?? '',
            p.until ?? '',
            p.planned?.start.slice(0, 10) ?? '',
          ]),
        ],
        locale,
      ),
    );
  return (
    <section className="stack">
      <p>
        <Link to="/certificates">← {t('certs.title')}</Link>
      </p>
      <h1>{t('renewal.title')}</h1>
      {!training ? (
        <p className="card">{t('renewal.empty')}</p>
      ) : (
        <>
          <div className="inline cert-search">
            <label className="grow">
              {t('certs.training')}
              <select value={training.id} onChange={(e) => set('training', e.target.value)}>
                {trainings.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('renewal.who')}
              <select value={who} onChange={(e) => set('who', e.target.value)}>
                <option value="">{t('renewal.everyone')}</option>
                {employers.length > 0 && (
                  <optgroup label={t('certs.employer')}>
                    {employers.map((e) => (
                      <option key={e} value={`e:${e}`}>
                        {e}
                      </option>
                    ))}
                  </optgroup>
                )}
                {groups.length > 0 && (
                  <optgroup label={t('nav.groups')}>
                    {groups.map((g) => (
                      <option key={g.id} value={`g:${g.id}`}>
                        {g.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
          </div>
          <p role="status">
            <strong>
              {t('renewal.upToDate', {
                done: people.filter((p) => p.standing === 'valid' || p.standing === 'due').length,
                of: people.length,
              })}
            </strong>
          </p>
          {!training.latest.validYears && <p className="hint">{t('renewal.noLimit')}</p>}
          {STANDINGS.map((standing) => {
            const list = sorted.filter((p) => p.standing === standing);
            if (!list.length) return null;
            return (
              <section key={standing} className="card" aria-labelledby={`standing-${standing}`}>
                <h2 id={`standing-${standing}`}>
                  {t(`renewal.${standing}`)} <span className="tag">{list.length}</span>
                </h2>
                <ul className="plain cert-people">
                  {list.map((p) => (
                    <li key={p.learner}>
                      <PersonLine person={p} name={official(p.learner)} employer={p.employer} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <div className="inline">
            {toPlan.length > 0 && rights.requests && (
              <Link
                className="button"
                to={`/sessions?renew=${training.id}&with=${toPlan.join(',')}`}
              >
                {tn('renewal.plan', toPlan.length)}
              </Link>
            )}
            <button type="button" className="secondary" onClick={exportCsv}>
              {t('certs.exportCsv')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function PersonLine({
  person: p,
  name,
  employer,
}: {
  person: PersonStanding;
  name: string;
  employer: string | undefined;
}) {
  const { t, locale } = useI18n();
  return (
    <span className="cert-person">
      {p.certificate ? <Link to={`/certificates/${p.certificate.id}`}>{name}</Link> : name}
      <span className="muted">
        {[
          employer,
          p.until
            ? t(p.standing === 'expired' ? 'renewal.expiredOn' : 'renewal.validUntil', {
                date: longDay(locale, p.until),
              })
            : p.certificate && t('renewal.doneOn', { date: longDay(locale, p.certificate.to) }),
        ]
          .filter(Boolean)
          .join(' · ')}
        {p.planned && (
          <>
            {' · '}
            <Link to={`/sessions/${p.planned.id}`}>
              {t('renewal.planned', { date: longDay(locale, p.planned.start) })}
            </Link>
          </>
        )}
      </span>
    </span>
  );
}
