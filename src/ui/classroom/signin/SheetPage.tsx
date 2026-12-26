import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  canRunSession,
  classroomDrafts as c,
  sessionOf,
  SIGNATURE_BOX,
  signInSheet,
  type LiveSession,
  type PresenceSignature,
} from '@/modules/classroom';
import { timekeepingOf } from '@/modules/timekeeping';
import { downloadText, fileSlug, toCsv } from '../../common/csv';
import { ErrorText } from '../../common/ErrorText';
import { NotFound } from '../../common/NotFound';
import { useAction } from '../../common/useAction';
import { useI18n } from '../../i18n/I18nProvider';
import { useOfficialName } from '../../people/legalName';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { longDay } from '../../time/period';
import { formatSlot, localParts } from '../time';
import { clockTime, useHalfLabel } from './half';

/** A session's attendance sheet, to check, sign and print. */
export function SheetPage() {
  const { sessionId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const session = useRuntimeState((r) => {
    const s = sessionOf(r.state, tenantId, sessionId);
    return s && canRunSession(r.state, tenantId, userId, s) ? s : undefined;
  });
  if (!session) return <NotFound />;
  return <Sheet key={session.id} session={session} />;
}

function Sheet({ session }: { session: LiveSession }) {
  const { t, locale } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const official = useOfficialName();
  const [now] = useState(() => Date.now());
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, now));
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const halfLabel = useHalfLabel(sheet.halves);
  const sign = useAction(() => dispatch(c.signSheet(userId, tenantId, session.id)));
  const rows = [...sheet.rows].sort((a, b) =>
    official(a.learner).localeCompare(official(b.learner), locale),
  );
  const problems = rows.filter((r) => r.problem);
  const started = Date.parse(session.start) <= now;

  const how = (s: PresenceSignature) => `${t(`signin.how.${s.how}`)} ${clockTime(s.at, locale)}`;
  const exportCsv = () =>
    downloadText(
      `${fileSlug(session.title, localParts(session.start).date)}.csv`,
      toCsv(
        [
          [t('register.learner'), ...sheet.halves.map(halfLabel)],
          ...rows.map((r) => [
            official(r.learner),
            ...sheet.halves.map((h) => {
              const s = r.signed[h.id];
              return s ? how(s) : '';
            }),
          ]),
        ],
        locale,
      ),
    );

  return (
    <section className="stack">
      <div className="stack no-print">
        <p>
          <Link to={`/sessions/${session.id}`}>← {session.title}</Link>
        </p>
        {problems.length > 0 && (
          <div className="callout stack" role="status">
            <p>{t('signin.toCheck')}</p>
            <ul>
              {problems.map((r) => (
                <li key={r.learner}>
                  {t(`signin.problem.${r.problem!}`, { name: official(r.learner) })}
                </li>
              ))}
            </ul>
            <p>
              <Link to={`/sessions/${session.id}/sign-in`}>{t('signin.collect')}</Link> ·{' '}
              <Link to={`/sessions/${session.id}`}>{t('wrapUp.editRegister')}</Link>
            </p>
          </div>
        )}
        <div className="inline">
          {started && !session.cancelled && !sheet.trainers[userId] && (
            <button type="button" disabled={sign.pending} onClick={() => void sign.run()}>
              {t('signin.signSheet')}
            </button>
          )}
          <button type="button" className="secondary" onClick={() => window.print()}>
            {t('portfolio.print')}
          </button>
          <button type="button" className="secondary" onClick={exportCsv}>
            {t('register.export')}
          </button>
        </div>
        <ErrorText error={sign.error} />
      </div>
      <article className="certificate sheet" aria-label={t('signin.sheet')}>
        <h1>{t('signin.sheet')}</h1>
        <dl className="certificate__facts">
          <dt>{t('signin.provider')}</dt>
          <dd>{provider.name ?? tenant.name}</dd>
          <dt>{t('signin.session')}</dt>
          <dd>{session.title}</dd>
          <dt>{t('sessions.when')}</dt>
          <dd>{formatSlot(session.start, session.end, locale)}</dd>
          {session.location && (
            <>
              <dt>{t('sessions.location')}</dt>
              <dd>{session.location}</dd>
            </>
          )}
        </dl>
        <div className="table-wrap" tabIndex={0} role="group" aria-label={t('signin.signatures')}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t('signin.person')}</th>
                {sheet.halves.map((h) => (
                  <th key={h.id} scope="col">
                    {halfLabel(h)}
                    <span className="certificate__small">
                      {clockTime(h.start, locale)} – {clockTime(h.end, locale)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.learner}>
                  <th scope="row">{official(r.learner)}</th>
                  {sheet.halves.map((h) => {
                    const s = r.signed[h.id];
                    return (
                      <td key={h.id}>
                        {s?.drawn && (
                          <svg
                            viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
                            role="img"
                            aria-label={t('signin.signatureOf', { name: official(r.learner) })}
                          >
                            <path d={s.drawn} />
                          </svg>
                        )}
                        {s?.typed && <em>{s.typed}</em>}
                        {s && <span className="certificate__small">{how(s)}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {Object.entries(sheet.trainers).map(([u, at]) => (
                <tr key={u}>
                  <th scope="row">
                    {official(u)}
                    <span className="certificate__small">{t('signin.trainer')}</span>
                  </th>
                  <td colSpan={sheet.halves.length}>
                    {at && (
                      <span className="certificate__small">
                        {t('signin.sheetSigned', {
                          at: `${longDay(locale, at)}, ${clockTime(at, locale)}`,
                        })}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="certificate__small">{t('signin.simple')}</p>
      </article>
    </section>
  );
}
