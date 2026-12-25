import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { groupsState, learnersOfGroup } from '@/modules/groups';
import { learnersInScope } from '@/modules/stats';
import { learnerTime } from '@/modules/timekeeping';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { LockedNote } from '../stats/charts';
import { useLockedRecords, useStatsScope } from '../stats/useStats';
import { PeriodPicker, ProviderForm, useTimeRights } from './parts';
import { activeTime, decimalHours, duration, usePeriod } from './period';

/**
 * Learning time of the learners in the viewer's scope, for HR: hours followed (the
 * figure certificates carry) and the time measured behind it. Learners see their own.
 */
export function TimePage() {
  const { t, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const name = useDisplayNames();
  const [period, setPeriod] = usePeriod();
  const [group, setGroup] = useState('');
  const groups = useRuntimeState((r) =>
    scope.groups.map((id) => groupsState(r.state).groups[id]!).filter(Boolean),
  );
  const learners = useRuntimeState((r) => {
    const all = learnersInScope(r.state, tenantId, scope);
    const g = group ? groupsState(r.state).groups[group] : undefined;
    return g ? all.filter((u) => learnersOfGroup(g).includes(u)) : all;
  });
  const rows = useRuntimeState((r) =>
    learners
      .map((u) => ({ learner: u, time: learnerTime(r.state, tenantId, u, period) }))
      .sort((a, b) => name(a.learner).localeCompare(name(b.learner))),
  );
  const paths = useReaderState((r) =>
    Object.values(catalogOf(r.state).paths)
      .filter((p) => p.tenant === tenantId && !p.archived)
      .sort((a, b) => a.title.localeCompare(b.title, locale)),
  );
  const [path, setPath] = useState('');
  const locked = useLockedRecords(learners);
  if (!rights.team) return <Navigate to="/time/me" replace />;

  const exportCsv = () =>
    downloadText(
      `${fileSlug(t('time.title'), tenant.name, period.from, period.to)}.csv`,
      toCsv(
        [
          [
            t('time.learner'),
            t('time.realisedHours'),
            t('time.activeHours'),
            t('time.labHours'),
            t('time.liveHours'),
            t('time.activeDays'),
          ],
          ...rows.map(({ learner, time }) => [
            name(learner),
            decimalHours(time.realised),
            decimalHours((time.active.lesson + time.active.lab) / 60),
            decimalHours(time.active.lab / 60),
            decimalHours(time.live),
            time.days.length,
          ]),
        ],
        locale,
      ),
    );

  const query = `?from=${period.from}&to=${period.to}`;
  return (
    <section className="stack">
      <h1>{t('time.title')}</h1>
      <p className="muted">{t('time.intro')}</p>
      <p>
        <Link to={`/time/me${query}`}>{t('time.seeMine')}</Link>
      </p>
      <div className="inline period-bar">
        <PeriodPicker period={period} onChange={setPeriod} />
        {groups.length > 0 && (
          <label>
            {t('time.group')}
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">{t('time.allGroups')}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <LockedNote count={locked} />
      {rows.length === 0 ? (
        <p className="muted">{t('time.noLearners')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">{t('time.title')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('time.learner')}</th>
                <th scope="col">{t('time.realised')}</th>
                <th scope="col">{t('time.active')}</th>
                <th scope="col">{t('time.labs')}</th>
                <th scope="col">{t('time.live')}</th>
                <th scope="col">{t('time.activeDays')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ learner, time }) => (
                <tr key={learner}>
                  <th scope="row">
                    <Link to={`/time/${learner}${query}`}>{name(learner)}</Link>
                  </th>
                  <td className="num">{duration(time.realised)}</td>
                  <td className="num">{activeTime(time.active.lesson + time.active.lab)}</td>
                  <td className="num">{activeTime(time.active.lab)}</td>
                  <td className="num">{duration(time.live)}</td>
                  <td className="num">{time.days.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">{t('time.howCounted')}</p>
      {(groups.length > 0 || paths.length > 0) && (
        <section className="card stack" aria-labelledby="training-certificates">
          <h2 id="training-certificates">{t('time.trainingCertificates')}</h2>
          <p className="hint">{t('time.trainingCertificatesHint')}</p>
          {group ? (
            <p>
              <Link to={`/time/training?group=${group}&from=${period.from}&to=${period.to}`}>
                {t('time.forGroupSessions', {
                  name: groups.find((g) => g.id === group)?.name ?? '',
                })}
              </Link>
            </p>
          ) : (
            groups.length > 0 && <p className="hint">{t('time.pickGroup')}</p>
          )}
          {paths.length > 0 && (
            <div className="inline">
              <label>
                {t('time.trainingPath')}
                <select value={path} onChange={(e) => setPath(e.target.value)}>
                  <option value="">{t('time.choosePath')}</option>
                  {paths.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              {path && (
                <Link
                  to={`/time/training?path=${path}${group ? `&within=${group}` : ''}&from=${period.from}&to=${period.to}`}
                >
                  {t('time.forPath')}
                </Link>
              )}
            </div>
          )}
        </section>
      )}
      <div>
        <button type="button" className="secondary" onClick={exportCsv}>
          {t('time.exportCsv')}
        </button>
      </div>
      {rights.certifies && <ProviderForm />}
    </section>
  );
}
