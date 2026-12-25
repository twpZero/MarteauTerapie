import { Link, useParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { classroomOf } from '@/modules/classroom';
import { learnerReport } from '@/modules/stats';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { formatDay } from '../classroom/time';
import { LockedNote, Meter, Risks, StatRow, StatTile } from './charts';
import { num, pct, shortDate } from './format';
import { useLockedRecords, useNow, useStatsScope } from './useStats';

/** One learner, as far as the viewer's scope reaches: attendance, courses, evaluations. */
export function LearnerStatsPage() {
  const { learnerId = '' } = useParams();
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const scope = useStatsScope();
  const now = useNow();
  const report = useRuntimeState((r) => learnerReport(r.state, tenantId, scope, learnerId, now));
  const courses = useReaderState((r) => catalogOf(r.state).courses);
  const rubrics = useRuntimeState((r) => classroomOf(r.state, tenantId).rubrics);
  const locked = useLockedRecords([learnerId]);
  if (!report) return <NotFound />;
  const { stats } = report;

  return (
    <section className="stack">
      <p>
        <Link to="/stats">← {t('stats.title')}</Link>
      </p>
      <h1>{name(learnerId)}</h1>
      <LockedNote count={locked} />
      {stats.risks.length > 0 && (
        <div role="note" aria-label={t('stats.attention')}>
          <Risks risks={stats.risks} />
        </div>
      )}
      <StatRow label={t('stats.kpis')}>
        <StatTile
          label={t('attendance.rate')}
          value={pct(locale, stats.attendance.recorded ? stats.attendance.rate : undefined)}
          detail={`${tn('stats.absences', stats.attendance.counts.absent)} · ${tn('stats.lates', stats.attendance.counts.late)}`}
        />
        <StatTile
          label={t('stats.lastActive')}
          value={shortDate(locale, stats.lastActive)}
          detail={tn('stats.activeDays', stats.activeDays)}
        />
        <StatTile label={t('stats.averageScore')} value={pct(locale, stats.averageScore)} />
        <StatTile
          label={t('stats.evaluation')}
          value={pct(locale, stats.evaluation)}
          detail={tn('stats.evaluationCount', stats.evaluations)}
        />
      </StatRow>

      <h2>{t('stats.courses')}</h2>
      {stats.courses.length === 0 ? (
        <p className="muted">{t('stats.noCourses')}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('stats.course')}</th>
              <th scope="col">{t('stats.lessonsDone')}</th>
              <th scope="col">{t('stats.averageScore')}</th>
              <th scope="col">{t('stats.completedOn')}</th>
            </tr>
          </thead>
          <tbody>
            {stats.courses.map((c) => (
              <tr key={c.course}>
                <th scope="row">{courses[c.course]?.title ?? c.course}</th>
                <td>
                  <Meter
                    value={c.total ? c.done / c.total : undefined}
                    text={`${c.done}/${c.total}`}
                  />
                </td>
                <td className="num">{pct(locale, c.score)}</td>
                <td>{shortDate(locale, c.completedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>{t('stats.sessions')}</h2>
      {report.attendance.length === 0 ? (
        <p className="muted">{t('stats.noSessions')}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('stats.day')}</th>
              <th scope="col">{t('stats.session')}</th>
              <th scope="col">{t('stats.statusColumn')}</th>
            </tr>
          </thead>
          <tbody>
            {report.attendance.map(({ session, record }) => (
              <tr key={session.id}>
                <td>{formatDay(session.start, locale)}</td>
                <th scope="row">{session.title}</th>
                <td className={record ? `att-${record.status}` : undefined}>
                  {record ? t(`attendance.${record.status}`) : t('stats.notRecorded')}
                  {record?.minutesLate !== undefined &&
                    ` (${num(locale, record.minutesLate, 0)} min)`}
                  {record?.note && <span className="muted"> — {record.note}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>{t('evaluation.title')}</h2>
      {report.evaluations.length === 0 ? (
        <p className="muted">{t('stats.noEvaluations')}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('stats.day')}</th>
              <th scope="col">{t('rubrics.title')}</th>
              <th scope="col">{t('stats.score')}</th>
            </tr>
          </thead>
          <tbody>
            {report.evaluations.map((e) => (
              <tr key={e.id}>
                <td>{formatDay(e.at, locale)}</td>
                <th scope="row">{rubrics[e.rubric]?.title ?? e.rubric}</th>
                <td className="num">{pct(locale, e.score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
