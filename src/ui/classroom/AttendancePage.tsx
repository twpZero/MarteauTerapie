import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  attendanceSummary,
  classroomOf,
  learnersOf,
  type AttendanceStatus,
} from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { formatDay, localParts } from './time';

const LETTER: Record<
  AttendanceStatus,
  | 'attendance.short.present'
  | 'attendance.short.late'
  | 'attendance.short.absent'
  | 'attendance.short.excused'
> = {
  present: 'attendance.short.present',
  late: 'attendance.short.late',
  absent: 'attendance.short.absent',
  excused: 'attendance.short.excused',
};

/** A group's attendance over its sessions, as a sheet to check or hand to the registrar. */
export function AttendancePage() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const keeps = useRuntimeState((r) => can(r.state, tenantId, userId, 'records.keep'));
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups).filter((g) => g.tenant === tenantId && !g.archived),
  );
  const [groupId, setGroupId] = useState('');
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const sheet = useRuntimeState((r) => {
    if (!group) return undefined;
    const c = classroomOf(r.state, tenantId);
    const sessions = Object.values(c.sessions)
      .filter((s) => !s.cancelled && s.groups.includes(group.id))
      .sort((a, b) => a.start.localeCompare(b.start));
    const learners = [...new Set(sessions.flatMap((s) => learnersOf(r.state, s)))].sort((a, b) =>
      a.localeCompare(b),
    );
    return {
      sessions,
      learners,
      cell: (s: string, u: string) => c.attendance[s]?.[u]?.status,
      summary: (u: string) =>
        attendanceSummary(
          r.state,
          tenantId,
          u,
          sessions.map((s) => s.id),
        ),
    };
  });
  if (!keeps) return <NotFound />;

  const exportCsv = () => {
    if (!group || !sheet) return;
    const rows = [
      [
        t('register.learner'),
        ...sheet.sessions.map((s) => `${localParts(s.start).date} ${s.title}`),
        t('attendance.rate'),
        t('attendance.absent'),
      ],
      ...sheet.learners.map((u) => {
        const sum = sheet.summary(u);
        return [
          name(u),
          ...sheet.sessions.map((s) => {
            const st = sheet.cell(s.id, u);
            return st ? t(`attendance.${st}`) : '';
          }),
          sum.recorded ? `${Math.round(sum.rate * 100)}%` : '',
          sum.counts.absent,
        ];
      }),
    ];
    downloadText(`${fileSlug(t('attendance.title'), group.name)}.csv`, toCsv(rows, locale));
  };

  return (
    <section className="stack">
      <p>
        <Link to="/sessions">← {t('sessions.title')}</Link>
      </p>
      <h1>{t('attendance.title')}</h1>
      {groups.length === 0 ? (
        <p className="hint">{t('sessions.noGroups')}</p>
      ) : (
        <label>
          {t('attendance.group')}
          <select value={group?.id} onChange={(e) => setGroupId(e.target.value)}>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {sheet && sheet.sessions.length === 0 && <p className="hint">{t('attendance.noSessions')}</p>}
      {sheet && sheet.sessions.length > 0 && (
        <>
          <div className="scroll">
            <table className="table sheet">
              <caption className="visually-hidden">{group?.name}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('register.learner')}</th>
                  {sheet.sessions.map((s) => (
                    <th key={s.id} scope="col">
                      <Link to={`/sessions/${s.id}`} title={s.title}>
                        {formatDay(s.start, locale)}
                      </Link>
                    </th>
                  ))}
                  <th scope="col">{t('attendance.rate')}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.learners.map((u) => {
                  const sum = sheet.summary(u);
                  return (
                    <tr key={u}>
                      <th scope="row">{name(u)}</th>
                      {sheet.sessions.map((s) => {
                        const st = sheet.cell(s.id, u);
                        return (
                          <td key={s.id} className={st ? `att-${st}` : undefined}>
                            {st ? <abbr title={t(`attendance.${st}`)}>{t(LETTER[st])}</abbr> : '·'}
                          </td>
                        );
                      })}
                      <td>{sum.recorded ? `${Math.round(sum.rate * 100)}%` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>
            <button type="button" className="secondary" onClick={exportCsv}>
              {t('attendance.export')}
            </button>
          </p>
        </>
      )}
    </section>
  );
}
