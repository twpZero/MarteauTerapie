import { useState } from 'react';
import {
  classroomOf,
  SIGNATURE_BOX,
  signInSheet,
  type LiveSession,
  type PresenceSignature,
} from '@/modules/classroom';
import { timekeepingOf } from '@/modules/timekeeping';
import { useI18n } from '../../i18n/I18nProvider';
import { useOfficialName } from '../../people/legalName';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { longDay } from '../../time/period';
import { formatSlot } from '../time';
import { clockTime, useHalfLabel } from './half';

/** How a signature was taken, in a few words. */
export function useSignatureLabel() {
  const { t, locale } = useI18n();
  return (s: PresenceSignature) => `${t(`signin.how.${s.how}`)} ${clockTime(s.at, locale)}`;
}

/**
 * A session's attendance sheet as printed. `only` keeps some people's lines, so that an
 * employer never reads who else was there. Without a signature, a line says what the
 * register does.
 */
export function SheetDocument({ session, only }: { session: LiveSession; only?: string[] }) {
  const { t, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const official = useOfficialName();
  const [now] = useState(() => Date.now());
  const sheet = useRuntimeState((r) => signInSheet(r.state, session, now));
  const records = useRuntimeState(
    (r) => classroomOf(r.state, tenantId).attendance[session.id] ?? {},
  );
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const halfLabel = useHalfLabel(sheet.halves);
  const how = useSignatureLabel();
  const rows = sheet.rows
    .filter((r) => !only || only.includes(r.learner))
    .sort((a, b) => official(a.learner).localeCompare(official(b.learner), locale));
  return (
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
                  const status = records[r.learner]?.status;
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
                      {!s && status && (
                        <span className="certificate__small">
                          {t('signin.registerSays', { status: t(`attendance.${status}`) })}
                        </span>
                      )}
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
  );
}
