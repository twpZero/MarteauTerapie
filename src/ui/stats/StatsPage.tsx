import { Link } from 'react-router-dom';
import {
  activityByDay,
  hasStats,
  learnersInScope,
  overview,
  type LearnerStats,
} from '@/modules/stats';
import { catalogOf } from '@/modules/catalog';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { ActivityChart, LockedNote, Meter, Risks, SummaryTiles } from './charts';
import { num, pct, shortDate } from './format';
import { useLockedRecords, useNow, useStatsScope } from './useStats';

/** Statistics of the organisation, or of the groups and courses the user follows. */
export function StatsPage() {
  const { t, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const name = useDisplayNames();
  const scope = useStatsScope();
  const now = useNow();
  const data = useRuntimeState((r) => overview(r.state, tenantId, scope, now));
  const learners = useRuntimeState((r) => learnersInScope(r.state, tenantId, scope));
  const days = useRuntimeState((r) => activityByDay(r.state, tenantId, learners, now));
  const courses = useRuntimeState((r) => catalogOf(r.state).courses);
  const title = (id: string) => courses[id]?.title ?? id;
  const locked = useLockedRecords(learners);
  if (!hasStats(scope)) return <NotFound />;
  const atRisk = data.learners.filter((l) => l.risks.length > 0);

  const exportCsv = () =>
    downloadText(
      `${fileSlug(t('stats.title'), tenant.name)}.csv`,
      toCsv(learnerRows(data.learners), locale),
    );
  const learnerRows = (rows: LearnerStats[]) => [
    [
      t('register.learner'),
      t('attendance.rate'),
      t('stats.absencesColumn'),
      t('stats.latesColumn'),
      t('stats.completion'),
      t('stats.averageScore'),
      t('stats.evaluation'),
      t('stats.lastActive'),
      t('stats.risksColumn'),
    ],
    ...rows.map((l) => [
      name(l.learner),
      l.attendance.recorded ? pct(locale, l.attendance.rate) : '',
      l.attendance.counts.absent,
      l.attendance.counts.late,
      l.courses.length
        ? pct(locale, l.courses.filter((c) => c.status === 'completed').length / l.courses.length)
        : '',
      l.averageScore !== undefined ? pct(locale, l.averageScore) : '',
      l.evaluation !== undefined ? pct(locale, l.evaluation) : '',
      l.lastActive?.slice(0, 10) ?? '',
      l.risks.map((r) => t(`stats.risk.${r}`)).join(', '),
    ]),
  ];

  return (
    <section className="stack">
      <h1>{t('stats.title')}</h1>
      <p className="lead">{scope.all ? t('stats.scopeAll') : t('stats.scopeMine')}</p>
      <LockedNote count={locked} />
      <SummaryTiles summary={data.summary} />
      <ActivityChart days={days} />

      {data.groups.length > 0 && (
        <>
          <h2>{t('stats.groups')}</h2>
          <div className="scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t('stats.group')}</th>
                  <th scope="col">{t('stats.learners')}</th>
                  <th scope="col">{t('attendance.rate')}</th>
                  <th scope="col">{t('stats.completion')}</th>
                  <th scope="col">{t('stats.averageScore')}</th>
                  <th scope="col">{t('stats.atRisk')}</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map(({ group, summary }) => (
                  <tr key={group.id}>
                    <th scope="row">
                      <Link to={`/stats/groups/${group.id}`}>{group.name}</Link>
                    </th>
                    <td className="num">{summary.learners}</td>
                    <td>
                      <Meter
                        value={summary.attendanceRate}
                        text={pct(locale, summary.attendanceRate)}
                      />
                    </td>
                    <td>
                      <Meter
                        value={summary.completionRate}
                        text={pct(locale, summary.completionRate)}
                      />
                    </td>
                    <td className="num">{pct(locale, summary.averageScore)}</td>
                    <td className="num">{summary.atRisk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {data.courses.length > 0 && (
        <>
          <h2>{t('stats.courses')}</h2>
          <div className="scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t('stats.course')}</th>
                  <th scope="col">{t('stats.learners')}</th>
                  <th scope="col">{t('stats.started')}</th>
                  <th scope="col">{t('stats.completion')}</th>
                  <th scope="col">{t('stats.medianDays')}</th>
                  <th scope="col">{t('stats.averageScore')}</th>
                </tr>
              </thead>
              <tbody>
                {data.courses.map((c) => (
                  <tr key={c.course}>
                    <th scope="row">
                      <Link to={`/stats/courses/${c.course}`}>{title(c.course)}</Link>
                    </th>
                    <td className="num">{c.learners}</td>
                    <td className="num">{c.started}</td>
                    <td>
                      <Meter value={c.completionRate} text={pct(locale, c.completionRate)} />
                    </td>
                    <td className="num">{num(locale, c.medianDays)}</td>
                    <td className="num">{pct(locale, c.averageScore)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>{t('stats.attention')}</h2>
      {atRisk.length === 0 ? (
        <p className="muted">{t('stats.noRisk')}</p>
      ) : (
        <ul className="plain stack">
          {atRisk.map((l) => (
            <li key={l.learner}>
              <Link to={`/stats/learners/${l.learner}`}>{name(l.learner)}</Link>{' '}
              <span className="muted">
                {t('stats.lastActiveOn', { date: shortDate(locale, l.lastActive) })}
              </span>
              <Risks risks={l.risks} />
            </li>
          ))}
        </ul>
      )}
      <p>
        <button type="button" className="secondary" onClick={exportCsv}>
          {t('stats.exportLearners')}
        </button>
      </p>
    </section>
  );
}
