import { useState } from 'react';
import {
  ATTENDANCE,
  classroomDrafts as c,
  classroomOf,
  expectedAt,
  type AttendanceStatus,
  type LiveSession,
} from '@/modules/classroom';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { keyProblem } from './keys';
import { localParts } from './time';

interface Row {
  status: AttendanceStatus | '';
  minutesLate: string;
  minutesLeftEarly: string;
  note: string;
}

/** Records of this session that this device has no key for yet. */
export function useSealedCount(sessionId: string, type: string): number {
  const runtime = useRuntime();
  return useRuntimeState(
    () =>
      runtime
        .log()
        .filter(
          (e) => e.status === 'sealed' && e.event.type === type && e.event.object.id === sessionId,
        ).length,
  );
}

/** The attendance register: one line per expected learner, saved as private records. */
export function Register({ session }: { session: LiveSession }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const learners = useRuntimeState((r) => expectedAt(r.state, session));
  const records = useRuntimeState(
    (r) => classroomOf(r.state, tenantId).attendance[session.id] ?? {},
  );
  const sealed = useSealedCount(session.id, 'classroom.attendance.marked');
  const recorded = (u: string): Row => {
    const r = records[u];
    return {
      status: r?.status ?? '',
      minutesLate: r?.minutesLate !== undefined ? String(r.minutesLate) : '',
      minutesLeftEarly: r?.minutesLeftEarly !== undefined ? String(r.minutesLeftEarly) : '',
      note: r?.note ?? '',
    };
  };
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [saved, setSaved] = useState(false);
  const row = (u: string) => rows[u] ?? recorded(u);
  const set = (u: string, patch: Partial<Row>) => {
    setSaved(false);
    setRows((all) => ({ ...all, [u]: { ...row(u), ...patch } }));
  };
  const changed = learners.filter((u) => {
    const a = row(u);
    const b = recorded(u);
    return (
      a.status &&
      (a.status !== b.status ||
        a.minutesLate !== b.minutesLate ||
        a.minutesLeftEarly !== b.minutesLeftEarly ||
        a.note !== b.note)
    );
  });

  const save = useAction(async () => {
    const sent = Object.fromEntries(changed.map((u) => [u, row(u)]));
    for (const [u, r] of Object.entries(sent)) {
      const minutes = Number.parseInt(r.minutesLate, 10);
      const early = Number.parseInt(r.minutesLeftEarly, 10);
      const attended = r.status === 'present' || r.status === 'late';
      await dispatch(
        c.mark(userId, tenantId, session.id, {
          learner: u,
          status: r.status as AttendanceStatus,
          ...(r.status === 'late' && minutes > 0 ? { minutesLate: minutes } : {}),
          ...(attended && early > 0 ? { minutesLeftEarly: early } : {}),
          ...(r.note.trim() ? { note: r.note.trim() } : {}),
        }),
      );
    }
    // What was typed while saving stays
    setRows((all) => Object.fromEntries(Object.entries(all).filter(([u, r]) => r !== sent[u])));
    setSaved(true);
  });
  const problem = keyProblem(save.error);

  const exportCsv = () => {
    const rowsOut = [
      [
        t('register.learner'),
        t('register.status'),
        t('register.minutesLate'),
        t('register.leftEarly'),
        t('register.note'),
      ],
      ...learners.map((u) => {
        const r = records[u];
        return [
          name(u),
          r ? t(`attendance.${r.status}`) : '',
          r?.minutesLate ?? '',
          r?.minutesLeftEarly ?? '',
          r?.note ?? '',
        ];
      }),
    ];
    downloadText(
      `${fileSlug(session.title, localParts(session.start).date)}.csv`,
      toCsv(rowsOut, locale),
    );
  };

  const counts = ATTENDANCE.map((s) => ({
    s,
    n: learners.filter((u) => records[u]?.status === s).length,
  }));

  return (
    <section className="card stack" aria-labelledby="register-title">
      <h2 id="register-title">{t('register.title')}</h2>
      {learners.length === 0 ? (
        <p className="hint">{t('register.noLearners')}</p>
      ) : (
        <>
          {sealed > 0 && <p className="hint">{t('register.sealed', { count: sealed })}</p>}
          <p className="hint">
            {counts.map(({ s, n }) => `${t(`attendance.${s}`)}: ${n}`).join(' · ')}
          </p>
          <table className="table register">
            <thead>
              <tr>
                <th scope="col">{t('register.learner')}</th>
                <th scope="col">{t('register.status')}</th>
                <th scope="col">{t('register.minutesLate')}</th>
                <th scope="col">{t('register.leftEarly')}</th>
                <th scope="col">{t('register.note')}</th>
              </tr>
            </thead>
            <tbody>
              {learners.map((u) => {
                const r = row(u);
                return (
                  <tr key={u}>
                    <th scope="row">{name(u)}</th>
                    <td>
                      <select
                        aria-label={t('register.statusOf', { name: name(u) })}
                        value={r.status}
                        onChange={(e) => set(u, { status: e.target.value as AttendanceStatus })}
                      >
                        <option value="">—</option>
                        {ATTENDANCE.map((s) => (
                          <option key={s} value={s}>
                            {t(`attendance.${s}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        className="narrow"
                        aria-label={t('register.minutesLateOf', { name: name(u) })}
                        value={r.minutesLate}
                        disabled={r.status !== 'late'}
                        onChange={(e) => set(u, { minutesLate: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        className="narrow"
                        aria-label={t('register.leftEarlyOf', { name: name(u) })}
                        value={r.minutesLeftEarly}
                        disabled={r.status !== 'present' && r.status !== 'late'}
                        onChange={(e) => set(u, { minutesLeftEarly: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={t('register.noteOf', { name: name(u) })}
                        value={r.note}
                        maxLength={500}
                        onChange={(e) => set(u, { note: e.target.value })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="inline">
            <button
              type="button"
              className="secondary"
              onClick={() =>
                learners.filter((u) => !row(u).status).forEach((u) => set(u, { status: 'present' }))
              }
            >
              {t('register.allPresent')}
            </button>
            <button
              type="button"
              disabled={save.pending || changed.length === 0}
              onClick={() => void save.run()}
            >
              {t('register.save')}
            </button>
            <button type="button" className="secondary" onClick={exportCsv}>
              {t('register.export')}
            </button>
            {saved && <span role="status">{t('register.saved')}</span>}
          </div>
          {problem ? (
            <p role="alert" className="error">
              {t(problem)}
            </p>
          ) : (
            <ErrorText error={save.error} />
          )}
        </>
      )}
    </section>
  );
}
