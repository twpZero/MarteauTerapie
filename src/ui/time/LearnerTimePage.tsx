import { Link, useParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { groupsState, learnersOfGroup } from '@/modules/groups';
import {
  certificatesOf,
  dayIn,
  groupTrainingTime,
  IDLE_MINUTES,
  learnerTime,
  pathTime,
  timeRecordsOf,
  type Certificate,
  type TimeRecord,
} from '@/modules/timekeeping';
import { formatDay } from '../classroom/time';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { LockedNote, StatRow, StatTile } from '../stats/charts';
import { useLockedRecords } from '../stats/useStats';
import { PeriodPicker, useTimeRights } from './parts';
import { activeTime, decimalHours, duration, longDay, usePeriod } from './period';

const clock = (locale: string, iso: string) =>
  new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/**
 * One learner's learning time over a period, and the evidence behind it: hours per course,
 * the connection log, live sessions and certificates. A learner sees their own, with what
 * is recorded and who can see it.
 */
export function LearnerTimePage() {
  const { learnerId = '' } = useParams();
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, tenant } = useOrg();
  const learner = learnerId === 'me' ? userId : learnerId;
  const rights = useTimeRights(learner);
  const name = useDisplayNames();
  const [period, setPeriod] = usePeriod();
  const time = useReaderState((r) => learnerTime(r.state, tenantId, learner, period));
  const log = useRuntimeState((r) => timeRecordsOf(r.state, tenantId, learner, period));
  const dayOf = useRuntimeState((r) => (iso: string) => dayIn(r.state, tenantId, iso));
  const certificates = useRuntimeState((r) => certificatesOf(r.state, tenantId, learner));
  const catalog = useReaderState((r) => catalogOf(r.state));
  // Trainings over the period: paths with time in them, groups with sessions attended
  const trainings = useRuntimeState((r) => {
    const c = catalogOf(r.state);
    const paths = Object.values(c.paths)
      .filter((p) => p.tenant === tenantId && !p.archived)
      .map((p) => ({ path: true, key: `path=${p.id}`, name: p.title, id: p.id }));
    const groups = Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived && learnersOfGroup(g).includes(learner))
      .map((g) => ({ path: false, key: `group=${g.id}`, name: g.name, id: g.id }));
    return [...paths, ...groups]
      .map((x) => ({
        ...x,
        minutes:
          (x.path
            ? pathTime(r.state, tenantId, learner, x.id, period)
            : groupTrainingTime(r.state, tenantId, learner, x.id, period)
          )?.realised ?? 0,
      }))
      .filter((x) => x.minutes > 0);
  });
  const locked = useLockedRecords([learner]);
  if (!rights.sees) return <NotFound />;

  const query = `?from=${period.from}&to=${period.to}`;
  const where = (r: TimeRecord) => {
    const parts = [catalog.courses[r.course]?.title, catalog.lessons[r.lesson]?.title];
    if (r.exercise) parts.push(catalog.exercises[r.exercise]?.title ?? r.exercise);
    return parts.filter(Boolean).join(' › ');
  };
  const sessions = time.courses.flatMap((c) => c.sessions);
  const certificateName = (c: Certificate) =>
    c.course
      ? (catalog.courses[c.course]?.title ?? c.course)
      : c.path
        ? (catalog.paths[c.path]?.title ?? c.path)
        : (c.title ?? '');
  const certificateLink = (c: Certificate) =>
    c.course
      ? `/time/${learner}/certificate/${c.course}?id=${c.id}`
      : `/time/${learner}/training?${c.path ? `path=${c.path}` : `group=${c.group}`}&from=${c.from}&to=${c.to}&id=${c.id}`;

  const exportEvidence = () => {
    const rows: (string | number)[][] = [
      [t('time.evidenceFor', { name: name(learner) }), `${period.from} → ${period.to}`],
      [],
      [t('time.byCourse')],
      [
        t('time.course'),
        t('time.lessonsDone'),
        t('time.standard'),
        t('time.measured'),
        t('time.live'),
        t('time.realisedHours'),
      ],
      ...time.courses.map((c) => [
        c.title,
        `${c.lessons.filter((l) => l.completed).length}/${c.lessons.length}`,
        decimalHours(c.standard),
        decimalHours(c.measured),
        decimalHours(c.live),
        decimalHours(c.realised),
      ]),
      [],
      [t('time.lessons')],
      [
        t('time.course'),
        t('time.lesson'),
        t('time.standardMinutes'),
        t('time.activeMinutes'),
        t('time.completedOn'),
      ],
      ...time.courses.flatMap((c) =>
        c.lessons.map((l) => [
          c.title,
          l.title,
          l.standard ?? '',
          Math.round(l.active / 6) / 10,
          l.completed ? dayOf(l.completed) : '',
        ]),
      ),
      [],
      [t('time.log')],
      [t('time.day'), t('time.start'), t('time.end'), t('time.where'), t('time.activeMinutes')],
      ...log.map((r) => [
        dayOf(r.start),
        clock(locale, r.start),
        clock(locale, r.end),
        where(r),
        Math.round(r.active / 6) / 10,
      ]),
      [],
      [t('time.sessions')],
      [t('time.day'), t('time.session'), t('time.status'), t('time.minutesAttended')],
      ...sessions.map((a) => [
        dayOf(a.session.start),
        a.session.title,
        a.record ? t(`attendance.${a.record.status}`) : '',
        a.minutes,
      ]),
    ];
    downloadText(
      `${fileSlug(t('time.evidence'), name(learner), period.from, period.to)}.csv`,
      toCsv(rows, locale),
    );
  };

  return (
    <section className="stack">
      {rights.team && (
        <p>
          <Link to={`/time${query}`}>← {t('time.title')}</Link>
        </p>
      )}
      <h1>{rights.self ? t('time.mine') : t('time.of', { name: name(learner) })}</h1>
      {rights.self && (
        <aside className="card stack" aria-label={t('time.whatRecorded')}>
          <h2>{t('time.whatRecorded')}</h2>
          <p>{t('time.whatRecordedText', { minutes: IDLE_MINUTES })}</p>
          <p>{t('time.whoSees', { org: tenant.name })}</p>
        </aside>
      )}
      <PeriodPicker period={period} onChange={setPeriod} />
      <LockedNote count={locked} />
      <StatRow label={t('time.summary')}>
        <StatTile
          label={t('time.realised')}
          value={duration(time.realised)}
          detail={t('time.realisedDetail')}
        />
        <StatTile
          label={t('time.active')}
          value={activeTime(time.active.lesson + time.active.lab)}
          detail={t('time.labsDetail', { labs: activeTime(time.active.lab) })}
        />
        <StatTile label={t('time.live')} value={duration(time.live)} />
        <StatTile label={t('time.activeDays')} value={String(time.days.length)} />
      </StatRow>

      <h2>{t('time.byCourse')}</h2>
      {time.courses.length === 0 ? (
        <p className="muted">{t('time.nothing')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">{t('time.byCourse')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('time.course')}</th>
                <th scope="col">{t('time.lessonsDone')}</th>
                <th scope="col">{t('time.standard')}</th>
                <th scope="col">{t('time.measured')}</th>
                <th scope="col">{t('time.live')}</th>
                <th scope="col">{t('time.realised')}</th>
                <th scope="col">{t('time.certificate')}</th>
              </tr>
            </thead>
            <tbody>
              {time.courses.map((c) => (
                <tr key={c.course}>
                  <th scope="row">
                    {c.title}
                    {c.untimed > 0 && (
                      <span className="hint"> {tn('time.untimed', c.untimed)}</span>
                    )}
                  </th>
                  <td className="num">
                    {c.lessons.filter((l) => l.completed).length}/{c.lessons.length}
                  </td>
                  <td className="num">{duration(c.standard)}</td>
                  <td className="num">{duration(c.measured)}</td>
                  <td className="num">{duration(c.live)}</td>
                  <td className="num">
                    <strong>{duration(c.realised)}</strong>
                  </td>
                  <td>
                    {c.realised > 0 && (rights.certifies || rights.team) ? (
                      <Link
                        to={`/time/${learner}/certificate/${c.course}${query}`}
                        aria-label={t('time.certificateFor', { course: c.title })}
                      >
                        {t('time.certificate')}
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">{t('time.howCounted')}</p>

      <h2>{t('time.log')}</h2>
      {log.length === 0 ? (
        <p className="muted">{t('time.noLog')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">{t('time.log')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('time.day')}</th>
                <th scope="col">{t('time.start')}</th>
                <th scope="col">{t('time.end')}</th>
                <th scope="col">{t('time.where')}</th>
                <th scope="col">{t('time.activeCol')}</th>
              </tr>
            </thead>
            <tbody>
              {log.map((r) => (
                <tr key={r.id}>
                  <td>{formatDay(r.start, locale)}</td>
                  <td>{clock(locale, r.start)}</td>
                  <td>{clock(locale, r.end)}</td>
                  <td>
                    {where(r)}
                    {r.activity === 'lab' && <span className="tag">{t('time.lab')}</span>}
                  </td>
                  <td className="num">{activeTime(r.active)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>{t('time.sessions')}</h2>
      {sessions.length === 0 ? (
        <p className="muted">{t('time.noSessions')}</p>
      ) : (
        <table className="table">
          <caption className="visually-hidden">{t('time.sessions')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('time.day')}</th>
              <th scope="col">{t('time.session')}</th>
              <th scope="col">{t('time.status')}</th>
              <th scope="col">{t('time.minutesAttended')}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((a) => (
              <tr key={a.session.id}>
                <td>{formatDay(a.session.start, locale)}</td>
                <th scope="row">{a.session.title}</th>
                <td>{a.record ? t(`attendance.${a.record.status}`) : ''}</td>
                <td className="num">{duration(a.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>{t('time.certificates')}</h2>
      {(rights.certifies || rights.team) && trainings.length > 0 && (
        <>
          <p className="hint">{t('time.trainingsFollowed')}</p>
          <ul className="plain">
            {trainings.map((x) => (
              <li key={x.key}>
                <Link to={`/time/${learner}/training?${x.key}&from=${period.from}&to=${period.to}`}>
                  {x.path
                    ? t('time.pathCertificate', { name: x.name })
                    : t('time.groupCertificate', { name: x.name })}
                </Link>{' '}
                <span className="muted">{duration(x.minutes)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {certificates.length === 0 ? (
        <p className="muted">{t('time.noCertificates')}</p>
      ) : (
        <ul className="plain stack">
          {certificates.map((c) => (
            <li key={c.id}>
              <Link to={certificateLink(c)}>{certificateName(c)}</Link>{' '}
              <span className="muted">
                {t('time.certificateLine', {
                  from: longDay(locale, c.from),
                  to: longDay(locale, c.to),
                  hours: duration(c.minutes),
                  by: name(c.by),
                  at: longDay(locale, c.at),
                })}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div>
        <button type="button" className="secondary" onClick={exportEvidence}>
          {t('time.exportEvidence')}
        </button>
      </div>
    </section>
  );
}
