import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  canRunSession,
  classroomOf,
  departureOf,
  learnersOf,
  trainingOf,
  type LiveSession,
} from '@/modules/classroom';
import {
  sessionsContent,
  timekeepingDrafts as d,
  timekeepingOf,
  trainingName,
} from '@/modules/timekeeping';
import { ProgrammeDocument } from '../certificates/ProgrammeDocument';
import { downloadText, fileSlug } from '../common/csv';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useTimeRights } from '../time/parts';
import { longDay } from '../time/period';
import { useReaderState } from '../translate/useReading';
import { toCalendar } from './calendar';
import { commonSessions, joinUrl } from './meeting';
import { formatSlot } from './time';

/**
 * Before a training: its programme and everyone's joining instructions, to print, copy into
 * an email or add to a calendar. A learner finds their own.
 */
export function JoiningPage() {
  const { sessionId = '' } = useParams();
  const { t, locale } = useI18n();
  const { tenantId, tenant, userId } = useOrg();
  const official = useOfficialName();
  const rights = useTimeRights();
  const [now] = useState(() => Date.now());
  const [only, setOnly] = useState('');
  const [copied, setCopied] = useState<boolean>();
  const view = useReaderState((r) => {
    const room = classroomOf(r.state, tenantId);
    const session = room.sessions[sessionId];
    if (!session || session.cancelled) return undefined;
    const runs = canRunSession(r.state, tenantId, userId, session);
    if (!runs && !learnersOf(r.state, session).includes(userId)) return undefined;
    const all = trainingOf(Object.values(room.sessions), session).filter((s) => !s.cancelled);
    const invited = new Map(all.map((s) => [s.id, learnersOf(r.state, s)]));
    // A learner sees the dates they are invited to, not someone else's catch-up
    const sessions = runs ? all : all.filter((s) => invited.get(s.id)!.includes(userId));
    const everyone = [...new Set([...invited.values()].flat())].filter(
      (u) => !departureOf(r.state, session, u),
    );
    const common = commonSessions(sessions);
    return {
      runs,
      sessions,
      common,
      title: trainingName(r.state, tenantId, all),
      content: sessionsContent(
        r.state,
        tenantId,
        common.map((s) => s.id),
      ),
      people: (runs ? everyone : [userId]).map((learner) => ({
        learner,
        sessions: sessions.filter((s) => invited.get(s.id)!.includes(learner)),
      })),
      server: room.settings.jitsiServer,
    };
  });
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  if (!view) return <NotFound />;
  const { runs, sessions, common, title, content, server } = view;
  const people = [...view.people].sort((a, b) =>
    official(a.learner).localeCompare(official(b.learner), locale),
  );
  const shown = people.filter((p) => !only || p.learner === only);
  const providerName = provider.name ?? tenant.name;
  const where = (s: LiveSession) => [s.location, joinUrl(s, server)].filter(Boolean).join(' · ');
  // For an email: whoever it is sent to, without a name
  const dates = only ? (shown[0]?.sessions ?? []) : common;
  const text = [
    t('joining.invites', { provider: providerName, training: title }),
    '',
    ...dates.flatMap((s) => [
      `• ${s.title}`,
      `  ${formatSlot(s.start, s.end, locale)}`,
      ...(where(s) ? [`  ${where(s)}`] : []),
      `  ${t('joining.with', { names: s.teachers.map(official).join(', ') })}`,
    ]),
    '',
    t('joining.absent'),
    ...(provider.accessibility
      ? [t('joining.accessibility', { contact: provider.accessibility })]
      : []),
  ].join('\n');
  const copy = () =>
    void (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error())).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  const calendar = () =>
    downloadText(
      `${fileSlug(title)}.ics`,
      toCalendar(
        dates.map((s) => {
          const url = joinUrl(s, server);
          return {
            id: s.id,
            title: s.title,
            start: s.start,
            end: s.end,
            ...(s.location || url ? { place: s.location ?? url! } : {}),
            ...(url ? { url } : {}),
            about: `${providerName} · ${t('joining.with', {
              names: s.teachers.map(official).join(', '),
            })}`,
          };
        }),
        now,
      ),
      'text/calendar;charset=utf-8',
    );
  const nowhere = sessions.filter((s) => !where(s) && Date.parse(s.end) > now);
  return (
    <section className="stack">
      <div className="stack no-print">
        <p>
          <Link to={`/sessions/${sessionId}`}>← {t('joining.back')}</Link>
        </p>
        <h1>{t('joining.title')}</h1>
        {runs && <p className="muted">{t('joining.intro')}</p>}
        {runs && nowhere.length > 0 && (
          <p role="note" className="error">
            {t('joining.nowhere')}{' '}
            {nowhere.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ', '}
                <Link to={`/sessions/${s.id}`}>{s.title}</Link>
              </span>
            ))}
          </p>
        )}
        {runs &&
          !provider.accessibility &&
          (rights.certifies ? (
            <AccessibilityContact />
          ) : (
            <p className="hint">{t('joining.noAccessibility')}</p>
          ))}
        <div className="inline">
          {runs && people.length > 1 && (
            <label>
              {t('joining.for')}
              <select value={only} onChange={(e) => setOnly(e.target.value)}>
                <option value="">{t('renewal.everyone')}</option>
                {people.map((p) => (
                  <option key={p.learner} value={p.learner}>
                    {official(p.learner)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" onClick={() => window.print()}>
            {t('time.print')}
          </button>
          {runs && (
            <button type="button" className="secondary" onClick={copy}>
              {t('joining.copy')}
            </button>
          )}
          <button type="button" className="secondary" onClick={calendar}>
            {t('joining.calendar')}
          </button>
        </div>
        {copied !== undefined && (
          <div className="stack">
            <p role="status">{t(copied ? 'joining.copied' : 'joining.copyIt')}</p>
            {!copied && (
              <textarea
                readOnly
                rows={8}
                aria-label={t('joining.copy')}
                value={text}
                onFocus={(e) => e.target.select()}
              />
            )}
          </div>
        )}
      </div>
      {shown.map((p) => (
        <article
          key={p.learner}
          className="certificate"
          aria-label={t('joining.of', { name: official(p.learner) })}
        >
          <h1>{t('joining.letter')}</h1>
          <p className="certificate__subtitle">{official(p.learner)}</p>
          <p>{t('joining.invites', { provider: providerName, training: title })}</p>
          <ul className="plain">
            {p.sessions.map((s) => {
              const url = joinUrl(s, server);
              return (
                <li key={s.id} className="file-session">
                  <strong>{s.title}</strong>
                  <span className="file-piece__who">{formatSlot(s.start, s.end, locale)}</span>
                  {s.location && <span className="file-piece__who">{s.location}</span>}
                  {url && (
                    <a className="file-piece__who joining-link" href={url}>
                      {url}
                    </a>
                  )}
                  <span className="certificate__small file-piece__who">
                    {t('joining.with', { names: s.teachers.map(official).join(', ') })}
                  </span>
                </li>
              );
            })}
          </ul>
          <p>{t('joining.absent')}</p>
          {provider.accessibility && (
            <p>{t('joining.accessibility', { contact: provider.accessibility })}</p>
          )}
          <p className="certificate__small">
            {[
              providerName,
              provider.address,
              provider.declaration && t('time.cert.declaration', { n: provider.declaration }),
              longDay(locale, new Date(now).toISOString()),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </article>
      ))}
      <ProgrammeDocument title={title} sessions={common} content={content} />
    </section>
  );
}

/** Asked once, here where it is first missed. It stays with the provider's details. */
function AccessibilityContact() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const [value, setValue] = useState('');
  const save = useAction(() =>
    dispatch(d.provider(userId, tenantId, { ...provider, accessibility: value.trim() })),
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card inline" onSubmit={submit}>
      <label className="grow">
        {t('time.provider.accessibility')}
        <input
          required
          maxLength={200}
          value={value}
          placeholder={t('joining.accessibilityHint')}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button type="submit" className="secondary" disabled={!value.trim() || save.pending}>
        {t('time.saveProvider')}
      </button>
      <ErrorText error={save.error} />
    </form>
  );
}
