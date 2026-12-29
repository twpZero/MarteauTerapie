import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { focusOf } from '@/modules/assessment';
import {
  attendanceSummary,
  classroomDrafts as c,
  classroomOf,
  PURPOSES,
  sessionOf,
  sessionsFor,
  type LiveSession,
  type SessionInput,
} from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { can, memberOf } from '@/modules/tenancy';
import { certificateTitle, timekeepingOf } from '@/modules/timekeeping';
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
  const focus = (params.get('focus') ?? '')
    .split(',')
    .filter((id) => framework.competencies[id] && !framework.competencies[id].archived);
  // A session can be planned from elsewhere: a group's gaps, or people to follow up
  const planned = useRuntimeState((r): Partial<SessionInput> | undefined => {
    const invited = (params.get('with') ?? '')
      .split(',')
      .filter((u) => memberOf(r.state, tenantId, u));
    const after = sessionOf(r.state, tenantId, params.get('after') ?? '');
    const purpose = PURPOSES.find((p) => p === params.get('as'));
    if (after && purpose)
      return {
        title: t(purpose === 'catchUp' ? 'sessions.catchUpOf' : 'sessions.oneToOneOf', {
          session: after.title,
        }).slice(0, 120),
        learners: invited,
        groups: [],
        purpose,
        follows: after.id,
        ...(purpose === 'catchUp' ? { focus: focusOf(r.state, tenantId, after) } : {}),
        ...(after.course ? { course: after.course } : {}),
      };
    // Doing a training again: the same name, course and skills, so that it renews it
    const old = timekeepingOf(r.state, tenantId).certificates[params.get('renew') ?? ''];
    if (old) {
      const courses = old.courses ?? [];
      return {
        title: certificateTitle(r.state, old).slice(0, 120),
        learners: invited,
        groups: [],
        focus: (old.results?.skills ?? [])
          .map((s) => s.id)
          .filter((id) => framework.competencies[id] && !framework.competencies[id].archived),
        ...(courses.length === 1 ? { course: courses[0]! } : {}),
      };
    }
    const group = params.get('plan');
    return group ? { groups: [group], focus } : undefined;
  });
  const [scheduling, setScheduling] = useState(!!planned);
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
          {...(planned ? { initial: planned } : {})}
          onCancel={() => setScheduling(false)}
          onSave={async (input, reflection) => {
            const id = newId('session');
            await dispatch(c.schedule(userId, tenantId, id, input));
            if (reflection)
              await dispatch(
                c.schedule(userId, tenantId, newId('session'), { ...reflection, follows: id }),
              );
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
              {s.purpose && <span className="tag">{t(`sessions.purpose.${s.purpose}`)}</span>}{' '}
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
