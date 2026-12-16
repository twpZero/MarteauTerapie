import { monthsUpTo, teachingOf } from '@/modules/stats';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { StatRow, StatTile, TableView } from '../stats/charts';
import { num } from '../stats/format';
import { useNow } from '../stats/useStats';

/** What a trainer did as a teacher: sessions run, content written and kept up, reviews. */
export function TeachingSection({ userId }: { userId: string }) {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const now = useNow().toISOString();
  const s = useRuntimeState((r) => teachingOf(r.state, tenantId, userId, now));
  const months = monthsUpTo(s, now);
  const max = Math.max(1, ...months.map((m) => m.count));
  const monthName = (month: string) =>
    new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString(locale, {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
  const written = months.reduce((n, m) => n + m.count, 0);
  return (
    <>
      <h2>{t('teaching.title')}</h2>
      <StatRow label={t('teaching.title')}>
        <StatTile
          label={t('teaching.sessions')}
          value={num(locale, s.sessions, 0)}
          detail={`${t('teaching.hours', { hours: num(locale, s.hours, 1) })} · ${tn('teaching.upcoming', s.upcoming)}`}
        />
        <StatTile
          label={t('teaching.courses')}
          value={num(locale, s.courses.length, 0)}
          detail={`${tn('teaching.published', s.published.length)} · ${tn('teaching.paths', s.paths.length)}`}
        />
        <StatTile
          label={t('teaching.labs')}
          value={num(locale, s.labs.length, 0)}
          detail={`${tn('teaching.lessons', s.lessons)} · ${tn('teaching.exercises', s.exercises)}`}
        />
        <StatTile
          label={t('teaching.updates')}
          value={num(locale, s.updates, 0)}
          detail={t('teaching.updatesDetail')}
        />
        <StatTile
          label={t('teaching.reviews')}
          value={num(locale, s.reviews, 0)}
          detail={tn('teaching.rated', s.rated.length)}
        />
      </StatRow>
      <figure className="chart">
        <figcaption>{t('teaching.months', { count: written })}</figcaption>
        <div className="columns columns--months" aria-hidden="true">
          <span className="columns__max">{max}</span>
          {months.map((m) => (
            <span
              key={m.month}
              className="columns__slot"
              title={`${monthName(m.month)}: ${m.count}`}
            >
              {m.count > 0 && (
                <span className="columns__bar" style={{ height: `${(m.count / max) * 100}%` }} />
              )}
            </span>
          ))}
        </div>
        <div className="columns__axis" aria-hidden="true">
          <span>{monthName(months[0]!.month)}</span>
          <span>{monthName(months.at(-1)!.month)}</span>
        </div>
        <TableView>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t('teaching.month')}</th>
                <th scope="col">{t('teaching.edits')}</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td>{monthName(m.month)}</td>
                  <td className="num">{m.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableView>
      </figure>
    </>
  );
}
