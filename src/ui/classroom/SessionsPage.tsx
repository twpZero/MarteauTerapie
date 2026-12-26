import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  attendanceSummary,
  classroomDrafts as c,
  classroomOf,
  sessionsFor,
  type LiveSession,
} from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { can } from '@/modules/tenancy';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useFramework } from '../competency/common';
import { SessionForm } from './SessionForm';
import { formatSlot } from './time';

export function SessionsPage() {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const framework = useFramework();
  // From the coverage page: a session for a group, on its gaps.
  const planned = {
    groups: params.get('plan') ? [params.get('plan')!] : [],
    focus: (params.get('focus') ?? '')
      .split(',')
      .filter((id) => framework.competencies[id] && !framework.competencies[id].archived),
  };
  const [scheduling, setScheduling] = useState(planned.groups.length > 0);
  const manages = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  const sessions = useRuntimeState((r) => sessionsFor(r.state, tenantId, userId));
  const mine = useRuntimeState((r) => attendanceSummary(r.state, tenantId, userId));
  const [now] = useState(() => new Date().toISOString());
  const upcoming = sessions.filter((s) => s.end >= now);
  const past = sessions.filter((s) => s.end < now).reverse();

  return (
    <section className="stack">
      <h1>{t('sessions.title')}</h1>
      {manages ? (
        <p className="inline">
          <button type="button" onClick={() => setScheduling(true)} disabled={scheduling}>
            {t('sessions.schedule')}
          </button>
          <Link to="/rubrics">{t('rubrics.title')}</Link>
          <Link to="/attendance">{t('attendance.title')}</Link>
        </p>
      ) : (
        mine.recorded > 0 && (
          <p data-testid="my-attendance">
            {tn('sessions.myRate', mine.recorded, { rate: Math.round(mine.rate * 100) })}
          </p>
        )
      )}
      {scheduling && (
        <SessionForm
          label={t('sessions.schedule')}
          initialGroups={planned.groups}
          initialFocus={planned.focus}
          onCancel={() => setScheduling(false)}
          onSave={async (input) => {
            const id = newId('session');
            await dispatch(c.schedule(userId, tenantId, id, input));
            void navigate(`/sessions/${id}`);
          }}
        />
      )}
      <h2>{t('sessions.upcoming')}</h2>
      <SessionList sessions={upcoming} empty={t('sessions.noneUpcoming')} locale={locale} />
      {past.length > 0 && (
        <>
          <h2>{t('sessions.past')}</h2>
          <SessionList sessions={past} empty="" locale={locale} />
        </>
      )}
    </section>
  );
}

function SessionList({
  sessions,
  empty,
  locale,
}: {
  sessions: LiveSession[];
  empty: string;
  locale: string;
}) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const groups = useRuntimeState((r) => groupsState(r.state).groups);
  const attendance = useRuntimeState((r) => classroomOf(r.state, tenantId).attendance);
  if (sessions.length === 0) return <p className="hint">{empty}</p>;
  return (
    <ul className="plain stack">
      {sessions.map((s) => {
        const status = attendance[s.id]?.[userId]?.status;
        return (
          <li key={s.id} className="card session-row">
            <time className="session-row__day" dateTime={s.start} aria-hidden="true">
              <b>{new Date(s.start).toLocaleDateString(locale, { day: 'numeric' })}</b>
              {new Date(s.start).toLocaleDateString(locale, { month: 'short' })}
            </time>
            <div>
              <Link className="card-link" to={`/sessions/${s.id}`}>
                {s.title}
              </Link>{' '}
              {s.cancelled && <span className="tag muted-tag">{t('sessions.cancelled')}</span>}
              {status && <span className="tag">{t(`attendance.${status}`)}</span>}
              <div className="hint">
                {formatSlot(s.start, s.end, locale)}
                {s.location && ` · ${s.location}`}
                {' · '}
                {[
                  ...s.groups.map((g) => groups[g]?.name ?? g),
                  ...(s.learners ?? []).map(name),
                ].join(', ')}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
