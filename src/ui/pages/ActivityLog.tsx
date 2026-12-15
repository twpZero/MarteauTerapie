import { useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { useEventLog, useRuntime } from '../runtime/RuntimeProvider';

export function ActivityLog() {
  const { t, locale } = useI18n();
  const { runtime } = useRuntime();
  const log = useEventLog();
  const [position, setPosition] = useState<number | null>(null);
  const at = position ?? log.length;

  const snapshot = useMemo(() => {
    const view = runtime.stateAt(at);
    return Object.fromEntries(runtime.projections.names().map((n) => [n, view.get(n)]));
  }, [runtime, at]);

  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' });

  return (
    <section>
      <h1>{t('activity.title')}</h1>
      <p className="lead">{t('activity.intro')}</p>
      {log.length === 0 ? (
        <p>{t('activity.empty')}</p>
      ) : (
        <>
          <label className="replay">
            <span>{t('activity.replayAt', { n: at, total: log.length })}</span>
            <input
              type="range"
              min={0}
              max={log.length}
              value={at}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPosition(v === log.length ? null : v);
              }}
            />
          </label>
          <table className="log">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{t('activity.col.time')}</th>
                <th scope="col">{t('activity.col.type')}</th>
                <th scope="col">{t('activity.col.actor')}</th>
                <th scope="col">{t('activity.col.object')}</th>
                <th scope="col">{t('activity.col.status')}</th>
              </tr>
            </thead>
            <tbody>
              {log.map((entry, i) => (
                <tr key={entry.event.id} className={i >= at ? 'is-future' : undefined}>
                  <td>{i + 1}</td>
                  <td>{time.format(new Date(entry.event.time))}</td>
                  <td>
                    <code>{entry.event.type}</code>
                    {entry.derived && <span className="tag">{t('activity.derived')}</span>}
                  </td>
                  <td>{entry.event.actor}</td>
                  <td>
                    {entry.event.object.kind}: {entry.event.object.id}
                  </td>
                  <td>{entry.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>{t('activity.stateAt')}</h2>
          <pre className="state" data-testid="state-snapshot">
            {JSON.stringify(snapshot, null, 2)}
          </pre>
        </>
      )}
    </section>
  );
}
