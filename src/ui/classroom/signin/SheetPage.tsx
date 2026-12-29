import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  canRunSession,
  classroomDrafts as c,
  sessionOf,
  signInSheet,
  type LiveSession,
} from '@/modules/classroom';
import { downloadText, fileSlug, toCsv } from '../../common/csv';
import { ErrorText } from '../../common/ErrorText';
import { NotFound } from '../../common/NotFound';
import { useAction } from '../../common/useAction';
import { useI18n } from '../../i18n/I18nProvider';
import { useOfficialName } from '../../people/legalName';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { localParts } from '../time';
import { useHalfLabel } from './half';
import { SheetDocument, useSignatureLabel } from './SheetDocument';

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
  const { tenantId, userId, dispatch } = useOrg();
  const how = useSignatureLabel();
  const official = useOfficialName();
  const [now] = useState(() => Date.now());
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, now));
  const halfLabel = useHalfLabel(sheet.halves);
  const sign = useAction(() => dispatch(c.signSheet(userId, tenantId, session.id)));
  const rows = [...sheet.rows].sort((a, b) =>
    official(a.learner).localeCompare(official(b.learner), locale),
  );
  const problems = rows.filter((r) => r.problem);
  const started = Date.parse(session.start) <= now;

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
      <SheetDocument session={session} />
    </section>
  );
}
