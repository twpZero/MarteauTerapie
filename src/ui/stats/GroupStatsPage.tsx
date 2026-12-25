import { Link, useParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { groupsState } from '@/modules/groups';
import { activityByDay, groupStats, type LearnerCourse } from '@/modules/stats';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { formatDay } from '../classroom/time';
import { ActivityChart, LockedNote, Meter, Risks, SummaryTiles } from './charts';
import { pct } from './format';
import { useLockedRecords, useNow, useStatsScope } from './useStats';

/** A group: who completed which course, attendance session by session, who needs help. */
export function GroupStatsPage() {
  const { groupId = '' } = useParams();
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const scope = useStatsScope();
  const now = useNow();
  const group = useRuntimeState((r) => groupsState(r.state).groups[groupId]);
  const data = useRuntimeState((r) => groupStats(r.state, tenantId, groupId, now));
  const courses = useReaderState((r) => catalogOf(r.state).courses);
  const learners = data?.learners.map((l) => l.learner) ?? [];
  const days = useRuntimeState((r) => activityByDay(r.state, tenantId, learners, now));
  const locked = useLockedRecords(learners);
  if (!group || !data || !scope.groups.includes(groupId)) return <NotFound />;
  const title = (id: string) => courses[id]?.title ?? id;

  const cell = (c: LearnerCourse) =>
    c.status === 'completed'
      ? t('stats.status.completed')
      : c.status === 'inProgress'
        ? t('stats.status.progress', { done: c.done, total: c.total })
        : t('stats.status.notStarted');

  const exportCsv = () => {
    const rows = [
      [
        t('register.learner'),
        ...data.courses.map(title),
        t('attendance.rate'),
        t('stats.absencesColumn'),
        t('stats.averageScore'),
        t('stats.evaluation'),
        t('stats.risksColumn'),
      ],
      ...data.learners.map((l) => [
        name(l.learner),
        ...l.courses.map(cell),
        l.attendance.recorded ? pct(locale, l.attendance.rate) : '',
        l.attendance.counts.absent,
        l.averageScore !== undefined ? pct(locale, l.averageScore) : '',
        l.evaluation !== undefined ? pct(locale, l.evaluation) : '',
        l.risks.map((r) => t(`stats.risk.${r}`)).join(', '),
      ]),
    ];
    downloadText(`${fileSlug(t('stats.title'), group.name)}.csv`, toCsv(rows, locale));
  };

  return (
    <section className="stack">
      <p>
        <Link to="/stats">← {t('stats.title')}</Link>
      </p>
      <h1>{group.name}</h1>
      <LockedNote count={locked} />
      <SummaryTiles summary={data.summary} />

      <h2 id="matrix-title">{t('stats.matrix')}</h2>
      {data.learners.length === 0 ? (
        <p className="muted">{t('stats.noLearners')}</p>
      ) : (
        <>
          <div className="scroll">
            <table className="table matrix" aria-labelledby="matrix-title">
              <thead>
                <tr>
                  <th scope="col">{t('register.learner')}</th>
                  {data.courses.map((c) => (
                    <th key={c} scope="col">
                      <Link to={`/stats/courses/${c}`}>{title(c)}</Link>
                    </th>
                  ))}
                  <th scope="col">{t('attendance.rate')}</th>
                  <th scope="col">{t('stats.averageScore')}</th>
                  <th scope="col">{t('stats.risksColumn')}</th>
                </tr>
              </thead>
              <tbody>
                {data.learners.map((l) => (
                  <tr key={l.learner}>
                    <th scope="row">
                      <Link to={`/stats/learners/${l.learner}`}>{name(l.learner)}</Link>
                    </th>
                    {l.courses.map((c) => (
                      <td key={c.course} className={`course-${c.status}`}>
                        {c.status === 'inProgress' ? (
                          <Meter value={c.total ? c.done / c.total : undefined} text={cell(c)} />
                        ) : (
                          <>
                            {c.status === 'completed' && <span aria-hidden="true">✓ </span>}
                            {cell(c)}
                          </>
                        )}
                      </td>
                    ))}
                    <td>
                      <Meter
                        value={l.attendance.recorded ? l.attendance.rate : undefined}
                        text={pct(locale, l.attendance.recorded ? l.attendance.rate : undefined)}
                      />
                    </td>
                    <td className="num">{pct(locale, l.averageScore)}</td>
                    <td>
                      <Risks risks={l.risks} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <button type="button" className="secondary" onClick={exportCsv}>
              {t('stats.exportGroup')}
            </button>
          </p>
        </>
      )}

      <h2>{t('stats.sessions')}</h2>
      {data.sessions.length === 0 ? (
        <p className="muted">{t('attendance.noSessions')}</p>
      ) : (
        <div className="scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t('stats.day')}</th>
                <th scope="col">{t('stats.session')}</th>
                <th scope="col">{t('attendance.present')}</th>
                <th scope="col">{t('attendance.late')}</th>
                <th scope="col">{t('attendance.absent')}</th>
                <th scope="col">{t('attendance.excused')}</th>
                <th scope="col">{t('attendance.rate')}</th>
              </tr>
            </thead>
            <tbody>
              {data.sessions.map((s) => (
                <tr key={s.session.id}>
                  <td>{formatDay(s.session.start, locale)}</td>
                  <th scope="row">{s.session.title}</th>
                  <td className="num">{s.counts.present}</td>
                  <td className="num">{s.counts.late}</td>
                  <td className="num">{s.counts.absent}</td>
                  <td className="num">{s.counts.excused}</td>
                  <td>
                    <Meter value={s.rate} text={pct(locale, s.rate)} />
                    {s.recorded < s.expected && (
                      <span className="muted">
                        {' '}
                        {t('stats.unrecorded', { count: s.expected - s.recorded })}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ActivityChart days={days} />
    </section>
  );
}
