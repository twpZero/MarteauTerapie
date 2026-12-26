import { useState, type FormEvent } from 'react';
import {
  classroomOf,
  type LiveSession,
  type Meeting,
  type SessionInput,
} from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { can, tenancyOf } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { FocusPicker } from './FocusPicker';
import { fromLocal, localParts } from './time';

type VideoKind = Meeting['kind'];

interface Props {
  /** Editing an existing session, or scheduling a new one. */
  session?: LiveSession;
  label: string;
  /** `reflection` comes with practice at work: the session that looks back on it. */
  onSave: (input: SessionInput, reflection?: SessionInput) => Promise<unknown>;
  onCancel?: () => void;
  /** What a new session starts from: a group's gaps, or the session it completes. */
  initial?: Partial<SessionInput>;
}

/** Title, slot, groups, teachers, place and video of a session. */
export function SessionForm({ session, label, onSave, onCancel, initial = {} }: Props) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups).filter((g) => g.tenant === tenantId && !g.archived),
  );
  const staff = useRuntimeState((r) =>
    Object.keys(tenancyOf(r.state).tenants[tenantId]?.members ?? {}).filter(
      (u) => u !== (session?.createdBy ?? userId) && can(r.state, tenantId, u, 'sessions.manage'),
    ),
  );
  const rubrics = useRuntimeState((r) =>
    Object.values(classroomOf(r.state, tenantId).rubrics).filter(
      (x) => !x.archived || x.id === session?.rubric,
    ),
  );
  const members = useRuntimeState((r) =>
    Object.keys(tenancyOf(r.state).tenants[tenantId]?.members ?? {}),
  );
  const jitsiServer = useRuntimeState((r) => classroomOf(r.state, tenantId).settings.jitsiServer);

  const start = session ? localParts(session.start) : undefined;
  const [title, setTitle] = useState(session?.title ?? initial.title ?? '');
  const [description, setDescription] = useState(session?.description ?? '');
  const [date, setDate] = useState(start?.date ?? '');
  const [from, setFrom] = useState(start?.time ?? '09:00');
  const [to, setTo] = useState(session ? localParts(session.end).time : '11:00');
  const [location, setLocation] = useState(session?.location ?? '');
  const [chosenGroups, setGroups] = useState<string[]>(session?.groups ?? initial.groups ?? []);
  const [invited, setInvited] = useState<string[]>(session?.learners ?? initial.learners ?? []);
  const [teachers, setTeachers] = useState<string[]>(
    session?.teachers.filter((x) => x !== session.createdBy) ?? [],
  );
  const [video, setVideo] = useState<VideoKind>(session?.meeting.kind ?? 'none');
  const [url, setUrl] = useState(session?.meeting.kind === 'link' ? session.meeting.url : '');
  const [rubric, setRubric] = useState(session?.rubric ?? '');
  const [focus, setFocus] = useState<string[]>(session?.focus ?? initial.focus ?? []);
  const [atWork, setAtWork] = useState(false);
  const [back, setBack] = useState({ date: '', from: '16:00', to: '17:00' });
  const { course, purpose, follows } = session ?? initial;

  // One-to-ones and catch-ups need no group: anyone can be invited by name
  const invitable = members
    .filter(
      (u) =>
        u !== (session?.createdBy ?? userId) &&
        !invited.includes(u) &&
        !teachers.includes(u) &&
        !groups.some((g) => chosenGroups.includes(g.id) && g.members[u] === 'member'),
    )
    .sort((a, b) => name(a).localeCompare(name(b)));

  const meeting = (): Meeting => {
    const old = session?.meeting;
    const room = old && 'room' in old && old.kind === video ? old.room : newId('room', 16);
    switch (video) {
      case 'room':
        return { kind: 'room', room };
      case 'jitsi':
        return { kind: 'jitsi', room };
      case 'link':
        return { kind: 'link', url: url.trim() };
      default:
        return { kind: 'none' };
    }
  };
  const save = useAction(async () => {
    const input: SessionInput = {
      title,
      ...(description.trim() ? { description } : {}),
      ...(course ? { course } : {}),
      ...(atWork ? { purpose: 'practice' } : purpose ? { purpose } : {}),
      ...(follows ? { follows } : {}),
      groups: chosenGroups,
      ...(invited.length ? { learners: invited } : {}),
      teachers,
      start: fromLocal(date, from),
      end: fromLocal(date, to),
      ...(location.trim() ? { location } : {}),
      meeting: meeting(),
      zone: session?.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...(rubric ? { rubric } : {}),
      ...(focus.length ? { focus } : {}),
    };
    await onSave(
      input,
      atWork
        ? {
            ...input,
            title: t('sessions.reflectionOf', { session: title }).slice(0, 120),
            purpose: 'reflection',
            start: fromLocal(back.date, back.from),
            end: fromLocal(back.date, back.to),
          }
        : undefined,
    );
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  const toggle = (list: string[], set: (v: string[]) => void, id: string, on: boolean) =>
    set(on ? [...list, id] : list.filter((x) => x !== id));

  return (
    <form className="card stack" onSubmit={submit} aria-label={label}>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <div className="inline">
        <label>
          {t('sessions.date')}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label>
          {t('sessions.from')}
          <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} required />
        </label>
        <label>
          {t('sessions.to')}
          <input type="time" value={to} onChange={(e) => setTo(e.target.value)} required />
        </label>
      </div>
      {!session && !purpose && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={atWork}
              onChange={(e) => {
                setAtWork(e.target.checked);
                setBack({ ...back, date: back.date || date });
              }}
            />
            {t('sessions.atWork')}
          </label>
          {atWork && (
            <fieldset>
              <legend>{t('sessions.reflection')}</legend>
              <p className="hint">{t('sessions.reflectionHint')}</p>
              <div className="inline">
                {(['date', 'from', 'to'] as const).map((field) => (
                  <label key={field}>
                    {t(`sessions.${field}`)}
                    <input
                      type={field === 'date' ? 'date' : 'time'}
                      required
                      {...(field === 'date' && date ? { min: date } : {})}
                      value={back[field]}
                      onChange={(e) => setBack({ ...back, [field]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </>
      )}
      <label>
        {t('sessions.location')}
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          maxLength={200}
          placeholder={t('sessions.locationHint')}
        />
      </label>
      <fieldset className="stack">
        <legend>{t('sessions.groups')}</legend>
        {groups.length === 0 && <p className="hint">{t('sessions.noGroups')}</p>}
        {groups.map((g) => (
          <label key={g.id} className="check">
            <input
              type="checkbox"
              checked={chosenGroups.includes(g.id)}
              onChange={(e) => toggle(chosenGroups, setGroups, g.id, e.target.checked)}
            />
            {g.name}
          </label>
        ))}
        {invited.map((u) => (
          <label key={u} className="check">
            <input
              type="checkbox"
              checked
              onChange={() => setInvited(invited.filter((x) => x !== u))}
            />
            {name(u)}
          </label>
        ))}
        {invitable.length > 0 && (
          <label>
            {t('sessions.invite')}
            <select value="" onChange={(e) => setInvited([...invited, e.target.value])}>
              <option value="">{t('sessions.inviteChoose')}</option>
              {invitable.map((u) => (
                <option key={u} value={u}>
                  {name(u)}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      {staff.length > 0 && (
        <fieldset className="stack">
          <legend>{t('sessions.coTeachers')}</legend>
          {staff.map((u) => (
            <label key={u} className="check">
              <input
                type="checkbox"
                checked={teachers.includes(u)}
                onChange={(e) => toggle(teachers, setTeachers, u, e.target.checked)}
              />
              {name(u)}
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className="stack">
        <legend>{t('sessions.video')}</legend>
        {(['none', 'room', 'jitsi', 'link'] as const).map((kind) => (
          <label key={kind} className="check">
            <input
              type="radio"
              name="video"
              value={kind}
              checked={video === kind}
              onChange={() => setVideo(kind)}
            />
            {t(`sessions.video.${kind}`)}
          </label>
        ))}
        <p className="hint">
          {video === 'room' && t('sessions.video.roomHint')}
          {video === 'jitsi' &&
            (jitsiServer
              ? t('sessions.video.jitsiOwn', { server: new URL(jitsiServer).host })
              : t('sessions.video.jitsiPublic'))}
        </p>
        {video === 'link' && (
          <label>
            {t('sessions.video.url')}
            <input
              type="url"
              pattern="https://.*"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </label>
        )}
      </fieldset>
      <label>
        {t('sessions.rubric')}
        <select value={rubric} onChange={(e) => setRubric(e.target.value)}>
          <option value="">{t('sessions.noRubric')}</option>
          {rubrics.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      </label>
      <FocusPicker value={focus} onChange={setFocus} groups={chosenGroups} />
      <label>
        {t('sessions.description')}
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
        />
      </label>
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {label}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        )}
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}
