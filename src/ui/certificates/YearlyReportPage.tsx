import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  certificateReference,
  dayIn,
  fiscalYear,
  lastFiscalYear,
  OBJECTIVES,
  PARTNERS,
  RNCP_LEVELS,
  SPECIALITIES,
  timekeepingDrafts as d,
  timekeepingOf,
  TRAINEE_STATUSES,
  TRAINER_KINDS,
  yearlyReport,
  type ReportedTraining,
  type ReportPayload,
  type Trainee,
  type YearlyReport,
} from '@/modules/timekeeping';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { keyProblem } from '../classroom/keys';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LockedNote } from '../stats/charts';
import { useLockedRecords } from '../stats/useStats';
import { useTimeRights } from '../time/parts';
import { decimalHours, longDay } from '../time/period';

/** Speciality of most courses here, offered first and never applied without a click. */
const COMPUTING = '326';

/**
 * Frames E, F and G of the French yearly report, from sessions and signed certificates.
 * What no session says is asked once and kept for the years after.
 */
export function YearlyReportPage() {
  const { t, locale } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const rights = useTimeRights();
  const [params, setParams] = useSearchParams();
  const [now] = useState(() => Date.now());
  const { report, year, startMonth, last } = useRuntimeState((r) => {
    const { startMonth = 1 } = timekeepingOf(r.state, tenantId).report;
    const last = lastFiscalYear(dayIn(r.state, tenantId, new Date(now).toISOString()), startMonth);
    const asked = Number(params.get('year'));
    const year = asked > 2000 && asked <= last + 1 ? asked : last;
    return { report: yearlyReport(r.state, tenantId, year, now), year, startMonth, last };
  });
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const locked = useLockedRecords([...new Set(report.trainees.map((x) => x.learner))]);
  const save = useAction((answers: ReportPayload) =>
    dispatch(d.report(userId, tenantId, year, answers)),
  );
  if (!rights.certifies) return <NotFound />;
  const answer = (answers: ReportPayload) => void save.run(answers);
  const problem = keyProblem(save.error);
  const months = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2026, i, 15)),
  );
  const nothing = report.trainees.length === 0 && report.trainers.length === 0;
  return (
    <section className="stack">
      <p className="no-print">
        <Link to="/certificates">← {t('certs.title')}</Link>
      </p>
      <h1>{t('report.title')}</h1>
      <p className="muted no-print">{t('report.intro')}</p>
      <div className="inline no-print">
        <label>
          {t('report.year')}
          <select
            value={year}
            onChange={(e) => setParams({ year: e.target.value }, { replace: true })}
          >
            {[last + 1, last, last - 1, last - 2, last - 3].map((y) => {
              const p = fiscalYear(y, startMonth);
              return (
                <option key={y} value={y}>
                  {startMonth === 1 ? y : `${y - 1}–${y}`}
                  {p.to > new Date(now).toISOString().slice(0, 10) && ` · ${t('report.running')}`}
                </option>
              );
            })}
          </select>
        </label>
        <label>
          {t('report.startMonth')}
          <select
            value={startMonth}
            onChange={(e) => answer({ startMonth: Number(e.target.value) })}
          >
            {months.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        {provider.name ?? tenant.name}
        {provider.declaration &&
          ` · ${t('time.cert.declaration', { n: provider.declaration })}`} ·{' '}
        {t('time.cert.fromTo', {
          from: longDay(locale, report.period.from),
          to: longDay(locale, report.period.to),
        })}
      </p>
      <LockedNote count={locked} />
      {nothing ? (
        <p className="card">{t('report.empty')}</p>
      ) : (
        <>
          <ToSay report={report} answer={answer} busy={save.pending} />
          {problem ? (
            <p role="alert" className="error">
              {t(problem)}
            </p>
          ) : (
            <ErrorText error={save.error} />
          )}
          <Frames report={report} />
          <Trainees report={report} year={year} />
        </>
      )}
    </section>
  );
}

type Answer = (answers: ReportPayload) => void;

/** What the frames still need, each with one click for everyone alike. */
function ToSay({ report, answer, busy }: { report: YearlyReport; answer: Answer; busy: boolean }) {
  const { t, tn, locale } = useI18n();
  const official = useOfficialName();
  const { missing } = report;
  const left = missing.trainers + missing.trainees + missing.trainings;
  const byName = (a: string, b: string) => official(a).localeCompare(official(b), locale);
  const own = new Set(report.trainings.filter((x) => x.partner !== 'from').map((x) => x.key));
  const people = [
    ...new Map(
      report.trainees
        .filter((x) => own.has(x.training.trim().toLocaleLowerCase()))
        .map((x) => [x.learner, x]),
    ).values(),
  ].sort((a, b) => byName(a.learner, b.learner));
  const trainers = [...report.trainers].sort((a, b) => byName(a.id, b.id));
  return (
    <section className="stack no-print" aria-labelledby="to-say">
      <h2 id="to-say">{t('report.toSay')}</h2>
      <p role="status">{left === 0 ? `✓ ${t('report.allSaid')}` : t('report.toSayHint')}</p>
      <Answers
        title={t('report.trainings')}
        left={missing.trainings}
        saved={report.trainings.length}
        all={
          <ForAll
            label={t('report.speciality')}
            options={Object.entries(SPECIALITIES).map(([id, text]) => [id, `${id} ${text}`])}
            first={COMPUTING}
            count={report.trainings.filter((x) => !x.speciality).length}
            busy={busy}
            onApply={(speciality) =>
              answer({
                trainings: Object.fromEntries(
                  report.trainings
                    .filter((x) => !x.speciality)
                    .map((x) => [x.key, { ...answersOf(x), speciality }]),
                ),
              })
            }
          />
        }
      >
        {report.trainings.map((x) => (
          <li key={x.key} className="report-training">
            <strong>{x.title}</strong>{' '}
            <span className="muted">{tn('report.people', x.trainees)}</span>
            <TrainingFields training={x} answer={answer} busy={busy} />
          </li>
        ))}
      </Answers>
      <Answers
        title={t('report.trainees')}
        left={missing.trainees}
        saved={people.length}
        all={
          <ForAll
            label={t('report.status')}
            options={TRAINEE_STATUSES.map((s) => [s, t(`report.status.${s}`)])}
            first="employee"
            count={missing.trainees}
            busy={busy}
            onApply={(status) =>
              answer({
                people: Object.fromEntries(
                  people.filter((x) => !x.status).map((x) => [x.learner, status]),
                ),
              })
            }
          />
        }
      >
        {people.map((x) => (
          <Choice
            key={x.learner}
            name={official(x.learner)}
            detail={x.employer}
            value={x.status}
            options={TRAINEE_STATUSES.map((s) => [s, t(`report.status.${s}`)])}
            busy={busy}
            onChange={(status) => answer({ people: { [x.learner]: status } })}
          />
        ))}
      </Answers>
      <Answers
        title={t('sessions.teachers')}
        left={missing.trainers}
        saved={trainers.length}
        all={
          <ForAll
            label={t('report.trainerKind')}
            options={TRAINER_KINDS.map((k) => [k, t(`report.trainer.${k}`)])}
            first="own"
            count={missing.trainers}
            busy={busy}
            onApply={(kind) =>
              answer({
                trainers: Object.fromEntries(
                  trainers.filter((x) => !x.kind).map((x) => [x.id, kind]),
                ),
              })
            }
          />
        }
      >
        {trainers.map((x) => (
          <Choice
            key={x.id}
            name={official(x.id)}
            detail={`${decimalHours(x.minutes)} h`}
            value={x.kind}
            options={TRAINER_KINDS.map((k) => [k, t(`report.trainer.${k}`)])}
            busy={busy}
            onChange={(kind) => answer({ trainers: { [x.id]: kind } })}
          />
        ))}
      </Answers>
    </section>
  );
}

/** One kind of answer: open while some are missing, folded once all are given. */
function Answers({
  title,
  left,
  saved,
  all,
  children,
}: {
  title: string;
  left: number;
  saved: number;
  all: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  if (!saved) return null;
  return (
    <div className="card stack">
      <h3>
        {title}{' '}
        <span className={left ? 'tag tag--warn' : 'tag'}>
          {left ? t('report.left', { n: left }) : '✓'}
        </span>
      </h3>
      {all}
      <details>
        <summary>{t('report.oneByOne')}</summary>
        <ul className="plain report-answers">{children}</ul>
      </details>
    </div>
  );
}

function ForAll<K extends string>({
  label,
  options,
  first,
  count,
  busy,
  onApply,
}: {
  label: string;
  options: [K, string][];
  first: K;
  count: number;
  busy: boolean;
  onApply: (value: K) => void;
}) {
  const { tn } = useI18n();
  const [value, setValue] = useState<K>(first);
  if (!count) return null;
  return (
    <div className="inline report-all">
      <label className="grow">
        {label}
        <select value={value} onChange={(e) => setValue(e.target.value as K)}>
          {options.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <button type="button" disabled={busy} onClick={() => onApply(value)}>
        {tn('report.applyAll', count)}
      </button>
    </div>
  );
}

function Choice<K extends string>({
  name,
  detail,
  value,
  options,
  busy,
  onChange,
}: {
  name: string;
  detail: string | undefined;
  value: K | undefined;
  options: [K, string][];
  busy: boolean;
  onChange: (value: K) => void;
}) {
  const { t } = useI18n();
  return (
    <li>
      <label className="report-choice">
        <span>
          {name} {detail && <span className="muted">{detail}</span>}
        </span>
        <select
          value={value ?? ''}
          disabled={busy}
          onChange={(e) => e.target.value && onChange(e.target.value as K)}
        >
          {!value && <option value="">{t('certs.choose')}</option>}
          {options.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
    </li>
  );
}

const answersOf = ({ objective, level, speciality, partner }: ReportedTraining) => ({
  ...(objective ? { objective } : {}),
  ...(level ? { level } : {}),
  ...(speciality ? { speciality } : {}),
  ...(partner ? { partner } : {}),
});

function TrainingFields({
  training,
  answer,
  busy,
}: {
  training: ReportedTraining;
  answer: Answer;
  busy: boolean;
}) {
  const { t } = useI18n();
  const field = <K extends string>(
    key: 'objective' | 'level' | 'speciality' | 'partner',
    options: [K, string][],
  ) => (
    <label>
      {t(`report.${key}`)}
      <select
        value={training[key] ?? ''}
        disabled={busy}
        onChange={(e) =>
          e.target.value &&
          answer({
            trainings: { [training.key]: { ...answersOf(training), [key]: e.target.value } },
          })
        }
      >
        {!training[key] && <option value="">{t('certs.choose')}</option>}
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="report-fields">
      {field(
        'speciality',
        Object.entries(SPECIALITIES).map(([id, text]) => [id, `${id} ${text}`]),
      )}
      {field(
        'objective',
        OBJECTIVES.map((o) => [o, t(`report.objective.${o}`)]),
      )}
      {training.objective === 'rncp' &&
        field(
          'level',
          RNCP_LEVELS.map((l) => [l, t(`report.level.${l}`)]),
        )}
      {field(
        'partner',
        PARTNERS.map((p) => [p, t(`report.partner.${p}`)]),
      )}
    </div>
  );
}

/** The frames as the form lays them out, to copy line by line. */
function Frames({ report: r }: { report: YearlyReport }) {
  const { t, locale } = useI18n();
  const n = new Intl.NumberFormat(locale);
  const letter = (i: number) => String.fromCharCode(97 + i);
  const people = r.f1.reduce((sum, l) => sum + l.people, 0);
  const checks = [r.f1, r.f3, r.f4].map((lines) => ({
    people: lines.reduce((sum, l) => sum + l.people, 0),
    hours: lines.reduce((sum, l) => sum + l.hours, 0),
  }));
  const equal = checks.every((c) => c.people === r.total.people && c.hours === r.total.hours);
  const table = (
    title: string,
    rows: { key: string; label: string; people: number; hours: number; sub?: boolean }[],
    total?: boolean,
  ) => (
    <table className="report-frame">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">{t('report.line')}</span>
          </th>
          <th scope="col">{t('report.number')}</th>
          <th scope="col">{t('report.hours')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className={row.sub ? 'is-sub' : ''}>
            <th scope="row">{row.label}</th>
            <td>{n.format(row.people)}</td>
            <td>{n.format(row.hours)}</td>
          </tr>
        ))}
      </tbody>
      {total && (
        <tfoot>
          <tr>
            <th scope="row">{t('report.total')}</th>
            <td>{n.format(rows.filter((x) => !x.sub).reduce((s, x) => s + x.people, 0))}</td>
            <td>{n.format(rows.filter((x) => !x.sub).reduce((s, x) => s + x.hours, 0))}</td>
          </tr>
        </tfoot>
      )}
    </table>
  );
  return (
    <section className="stack report-frames" aria-labelledby="frames">
      <h2 id="frames">{t('report.frames')}</h2>
      <p className={equal && people > 0 ? 'ok' : 'error'}>
        {equal
          ? `✓ ${t('report.equal', { people: r.total.people, hours: n.format(r.total.hours) })}`
          : t('report.notEqual', { people: r.total.people, hours: n.format(r.total.hours) })}
      </p>
      {table(
        t('report.e'),
        r.e.map((l) => ({ key: l.id, label: t(`report.trainer.${l.id}`), ...l })),
      )}
      {table(
        t('report.f1'),
        r.f1.map((l, i) => ({
          key: l.id,
          label: `${letter(i)}. ${t(`report.status.${l.id}`)}`,
          ...l,
        })),
        true,
      )}
      {table(t('report.f2'), [{ key: 'to', label: t('report.partner.to'), ...r.f2 }])}
      {table(
        t('report.f3'),
        r.f3.flatMap((l, i) => [
          { key: l.id, label: `${letter(i)}. ${t(`report.objective.${l.id}`)}`, ...l },
          ...(l.id === 'rncp' && l.people > 0
            ? r.levels
                .filter((x) => x.people > 0)
                .map((x) => ({
                  key: `level-${x.id}`,
                  label: `– ${t(`report.level.${x.id}`)}`,
                  ...x,
                  sub: true,
                }))
            : []),
        ]),
        true,
      )}
      {table(
        t('report.f4'),
        r.f4.map((l) => ({
          key: l.id,
          label: l.id === 'others' ? t('report.others') : `${l.id} ${SPECIALITIES[l.id] ?? ''}`,
          ...l,
        })),
        true,
      )}
      {table(t('report.g'), [{ key: 'from', label: t('report.partner.from'), ...r.g }])}
      <p className="hint">{t('report.howCounted')}</p>
      <p className="hint">
        {t('report.money')}{' '}
        <a
          href="https://www.formulaires.service-public.gouv.fr/cerfas/10443/notice/50199"
          target="_blank"
          rel="noreferrer"
        >
          {t('report.notice')}
        </a>
      </p>
    </section>
  );
}

/** Everyone counted, those who left included: what an inspection asks for. */
function Trainees({ report, year }: { report: YearlyReport; year: number }) {
  const { t, tn, locale } = useI18n();
  const { tenant } = useOrg();
  const official = useOfficialName();
  const nameOf = (x: Trainee) => x.certificate?.learnerName ?? official(x.learner);
  const rows = [...report.trainees].sort(
    (a, b) => nameOf(a).localeCompare(nameOf(b), locale) || a.from.localeCompare(b.from),
  );
  const exportCsv = () =>
    downloadText(
      `${fileSlug(t('report.list'), tenant.name, String(year))}.csv`,
      toCsv(
        [
          [
            t('certs.person'),
            t('certs.training'),
            t('time.from'),
            t('time.to'),
            t('time.realisedHours'),
            t('report.status'),
            t('certs.employer'),
            t('report.leftOn'),
            t('certs.reference'),
          ],
          ...rows.map((x) => [
            nameOf(x),
            x.training,
            x.from,
            x.to,
            decimalHours(x.minutes),
            x.status ? t(`report.status.${x.status}`) : '',
            x.employer ?? '',
            x.left ?? '',
            x.certificate ? certificateReference(x.certificate.id) : '',
          ]),
        ],
        locale,
      ),
    );
  return (
    <section className="stack" aria-labelledby="trainees">
      <h2 id="trainees">{t('report.list')}</h2>
      <p className="inline no-print">
        <button type="button" onClick={() => window.print()}>
          {t('time.print')}
        </button>
        <button type="button" className="secondary" onClick={exportCsv}>
          {t('certs.exportCsv')}
        </button>
      </p>
      <details className="report-list" open={rows.length <= 30}>
        <summary>{tn('report.people', rows.length)}</summary>
        <ul className="plain cert-people">
          {rows.map((x, i) => (
            <li key={i}>
              <span className="cert-person">
                {x.certificate ? (
                  <Link to={`/certificates/${x.certificate.id}`}>{nameOf(x)}</Link>
                ) : (
                  nameOf(x)
                )}
                <span className="muted">
                  {x.training} · {decimalHours(x.minutes).toLocaleString(locale)} h
                  {!x.certificate && ` · ${t('file.noCertificate')}`}
                </span>
                {x.left && (
                  <span className="tag">
                    {t('followUp.leftOn', { date: longDay(locale, x.left) })}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
