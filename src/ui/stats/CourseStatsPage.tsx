import { Link, useParams } from 'react-router-dom';
import { courseOf } from '@/modules/catalog';
import {
  courseLearnersInScope,
  courseStats,
  coursesInScope,
  type CourseStatus,
} from '@/modules/stats';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { FunnelChart, Meter, StatRow, StatTile } from './charts';
import { num, pct, shortDate } from './format';
import { useStatsScope } from './useStats';

/** One course: how far its learners get, where they stop, and how exercises go. */
export function CourseStatsPage() {
  const { courseId = '' } = useParams();
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const scope = useStatsScope();
  const course = useReaderState((r) => courseOf(r.state, tenantId, courseId));
  const visible = useRuntimeState((r) => coursesInScope(r.state, tenantId, scope)).includes(
    courseId,
  );
  const data = useReaderState((r) =>
    courseStats(
      r.state,
      tenantId,
      courseId,
      courseLearnersInScope(r.state, tenantId, courseId, scope),
    ),
  );
  if (!course || !visible) return <NotFound />;

  const status = (s: CourseStatus) => t(`stats.status.${s}`);
  const exportCsv = () => {
    const rows = [
      [
        t('register.learner'),
        t('stats.statusColumn'),
        t('stats.lessonsDone'),
        t('stats.averageScore'),
        t('stats.startedOn'),
        t('stats.completedOn'),
      ],
      ...data.rows.map((r) => [
        name(r.learner),
        status(r.status),
        `${r.done}/${r.total}`,
        r.score !== undefined ? pct(locale, r.score) : '',
        r.startedAt?.slice(0, 10) ?? '',
        r.completedAt?.slice(0, 10) ?? '',
      ]),
    ];
    downloadText(`${fileSlug(t('stats.title'), course.title)}.csv`, toCsv(rows, locale));
  };

  return (
    <section className="stack">
      <p>
        <Link to="/stats">← {t('stats.title')}</Link>
      </p>
      <h1>{course.title}</h1>
      <StatRow label={t('stats.kpis')}>
        <StatTile label={t('stats.learners')} value={num(locale, data.learners, 0)} />
        <StatTile
          label={t('stats.started')}
          value={num(locale, data.started, 0)}
          detail={pct(locale, data.learners ? data.started / data.learners : undefined)}
        />
        <StatTile
          label={t('stats.completion')}
          value={pct(locale, data.completionRate)}
          detail={t('stats.completedCount', { count: data.completed })}
        />
        <StatTile label={t('stats.medianDays')} value={num(locale, data.medianDays)} />
        <StatTile
          label={t('stats.averageScore')}
          value={pct(locale, data.averageScore)}
          detail={t('stats.medianDetail', { score: pct(locale, data.medianScore) })}
        />
      </StatRow>

      {data.lessons.length > 0 && <FunnelChart lessons={data.lessons} learners={data.learners} />}

      {data.exercises.length > 0 && (
        <>
          <h2>{t('stats.exercises')}</h2>
          <div className="scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t('stats.exercise')}</th>
                  <th scope="col">{t('stats.attempted')}</th>
                  <th scope="col">{t('stats.passRate')}</th>
                  <th scope="col">{t('stats.averageAttempts')}</th>
                  <th scope="col">{t('stats.averageBest')}</th>
                </tr>
              </thead>
              <tbody>
                {data.exercises.map((x) => (
                  <tr key={x.exercise}>
                    <th scope="row">{x.title}</th>
                    <td className="num">{x.attempted}</td>
                    <td>
                      <Meter value={x.passRate} text={pct(locale, x.passRate)} />
                    </td>
                    <td className="num">{num(locale, x.averageAttempts)}</td>
                    <td className="num">{pct(locale, x.averageBest)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>{t('stats.learnersTitle')}</h2>
      {data.rows.length === 0 ? (
        <p className="muted">{t('stats.noLearners')}</p>
      ) : (
        <>
          <div className="scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t('register.learner')}</th>
                  <th scope="col">{t('stats.statusColumn')}</th>
                  <th scope="col">{t('stats.lessonsDone')}</th>
                  <th scope="col">{t('stats.averageScore')}</th>
                  <th scope="col">{t('stats.startedOn')}</th>
                  <th scope="col">{t('stats.completedOn')}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.learner}>
                    <th scope="row">{name(r.learner)}</th>
                    <td className={`course-${r.status}`}>{status(r.status)}</td>
                    <td>
                      <Meter
                        value={r.total ? r.done / r.total : undefined}
                        text={`${r.done}/${r.total}`}
                      />
                    </td>
                    <td className="num">{pct(locale, r.score)}</td>
                    <td>{shortDate(locale, r.startedAt)}</td>
                    <td>{shortDate(locale, r.completedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <button type="button" className="secondary" onClick={exportCsv}>
              {t('stats.exportCourse')}
            </button>
          </p>
        </>
      )}
    </section>
  );
}
