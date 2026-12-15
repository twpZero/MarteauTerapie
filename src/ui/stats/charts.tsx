import { useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LessonFunnel, RiskKind, Summary } from '@/modules/stats';
import { useI18n } from '../i18n/I18nProvider';
import { num, pct, shortDate } from './format';

/** A headline figure: label, value, and an optional line of context. */
export function StatTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd className="stat__value">{value}</dd>
      {detail && <dd className="stat__detail">{detail}</dd>}
    </div>
  );
}

export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <dl className="stat-row" aria-label={label}>
      {children}
    </dl>
  );
}

/** The standard KPIs of a set of learners. */
export function SummaryTiles({ summary }: { summary: Summary }) {
  const { t, tn, locale } = useI18n();
  return (
    <StatRow label={t('stats.kpis')}>
      <StatTile
        label={t('stats.learners')}
        value={num(locale, summary.learners, 0)}
        detail={t('stats.activeDetail', { week: summary.active7, month: summary.active30 })}
      />
      <StatTile
        label={t('attendance.rate')}
        value={pct(locale, summary.attendanceRate)}
        detail={`${tn('stats.absences', summary.absences)} · ${tn('stats.lates', summary.lates)}`}
      />
      <StatTile label={t('stats.completion')} value={pct(locale, summary.completionRate)} />
      <StatTile
        label={t('stats.averageScore')}
        value={pct(locale, summary.averageScore)}
        {...(summary.evaluation !== undefined
          ? { detail: t('stats.evaluationDetail', { score: pct(locale, summary.evaluation) }) }
          : {})}
      />
      <StatTile label={t('stats.atRisk')} value={num(locale, summary.atRisk, 0)} />
    </StatRow>
  );
}

/** A thin bar with its figure beside it, for a ratio in a table cell. */
export function Meter({ value, text }: { value: number | undefined; text: string }) {
  return (
    <span className="meter-cell">
      <span className="meter" aria-hidden="true">
        {value !== undefined && <span style={{ width: `${Math.round(value * 100)}%` }} />}
      </span>
      <span>{text}</span>
    </span>
  );
}

/** The same figures as a chart, for screen readers and anyone who prefers numbers. */
export function TableView({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <details className="table-view">
      <summary>{t('stats.showTable')}</summary>
      {children}
    </details>
  );
}

/**
 * Learners active each day: one column per day. Arrow keys move along the days when the
 * chart has focus; the readout names the day under the pointer or the keyboard.
 */
export function ActivityChart({ days }: { days: { day: string; active: number }[] }) {
  const { t, tn, locale } = useI18n();
  const [active, setActive] = useState<number | undefined>(undefined);
  const max = Math.max(1, ...days.map((d) => d.active));
  const shown = active !== undefined ? days[active] : undefined;
  const keys = (e: KeyboardEvent) => {
    const last = days.length - 1;
    const at = active ?? last;
    const next =
      e.key === 'ArrowLeft'
        ? at - 1
        : e.key === 'ArrowRight'
          ? at + 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.min(last, Math.max(0, next)));
  };
  return (
    <figure className="chart">
      <figcaption>{t('stats.activityTitle')}</figcaption>
      <div
        className="columns"
        role="group"
        tabIndex={0}
        aria-label={t('stats.activityHelp')}
        onKeyDown={keys}
        onBlur={() => setActive(undefined)}
        onMouseLeave={() => setActive(undefined)}
      >
        <span className="columns__max" aria-hidden="true">
          {max}
        </span>
        {days.map((d, i) => (
          <span
            key={d.day}
            className={`columns__slot${i === active ? ' is-active' : ''}`}
            onMouseEnter={() => setActive(i)}
          >
            {d.active > 0 && (
              <span className="columns__bar" style={{ height: `${(d.active / max) * 100}%` }} />
            )}
          </span>
        ))}
      </div>
      <div className="columns__axis" aria-hidden="true">
        <span>{shortDate(locale, days[0]?.day)}</span>
        <span>{shortDate(locale, days.at(-1)?.day)}</span>
      </div>
      <p className="chart__readout" aria-live="polite">
        {shown ? (
          <>
            <strong>{tn('stats.activeLearners', shown.active)}</strong>{' '}
            <span className="muted">{shortDate(locale, shown.day)}</span>
          </>
        ) : (
          <span className="muted">{t('stats.activityHint')}</span>
        )}
      </p>
      <TableView>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('stats.day')}</th>
              <th scope="col">{t('stats.activeColumn')}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td>{shortDate(locale, d.day)}</td>
                <td className="num">{d.active}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableView>
    </figure>
  );
}

/** Where learners stop: the share of learners who completed each lesson, in course order. */
export function FunnelChart({ lessons, learners }: { lessons: LessonFunnel[]; learners: number }) {
  const { t, locale } = useI18n();
  return (
    <figure className="chart">
      <figcaption>{t('stats.funnelTitle')}</figcaption>
      <ol className="funnel">
        {lessons.map((l) => {
          const share = learners ? l.completed / learners : 0;
          const tip = t('stats.funnelTip', {
            reached: l.reached,
            completed: l.completed,
            learners,
          });
          return (
            <li key={l.lesson} tabIndex={0} aria-label={`${l.title}: ${tip}`}>
              <span className="funnel__label">{l.title}</span>
              <span className="funnel__track" aria-hidden="true">
                {share > 0 && <span className="funnel__bar" style={{ width: `${share * 100}%` }} />}
              </span>
              <span className="funnel__value">{pct(locale, learners ? share : undefined)}</span>
              <span className="tip" role="tooltip">
                {tip}
              </span>
            </li>
          );
        })}
      </ol>
      <TableView>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('stats.lesson')}</th>
              <th scope="col">{t('stats.reached')}</th>
              <th scope="col">{t('stats.completed')}</th>
            </tr>
          </thead>
          <tbody>
            {lessons.map((l) => (
              <tr key={l.lesson}>
                <th scope="row">{l.title}</th>
                <td className="num">{l.reached}</td>
                <td className="num">{l.completed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableView>
    </figure>
  );
}

/** Why a learner needs attention: each reason with an icon and words, never colour alone. */
export function Risks({ risks }: { risks: RiskKind[] }) {
  const { t } = useI18n();
  if (!risks.length) return null;
  return (
    <ul className="risks">
      {risks.map((r) => (
        <li key={r}>
          <span aria-hidden="true">⚠</span> {t(`stats.risk.${r}`)}
        </li>
      ))}
    </ul>
  );
}

/** Records this device cannot open yet are left out of the figures: say so. */
export function LockedNote({ count }: { count: number }) {
  const { tn } = useI18n();
  return count > 0 ? (
    <p className="hint" role="note">
      {tn('stats.locked', count)}
    </p>
  ) : null;
}
