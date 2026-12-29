import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { classroomOf, departureOf, sessionOf } from '@/modules/classroom';
import { learnersInScope } from '@/modules/stats';
import { legalNameOf } from '@/modules/tenancy';
import {
  certificateDraft,
  certificateParts,
  isCertification,
  lastChoices,
  lastEmployer,
  NATURES,
  providerReady,
  timekeepingDrafts as d,
  timekeepingOf,
  trainingPeople,
  trainingPeriod,
  trainingResults,
  VALID_YEARS,
  type CertificatePart,
  type Nature,
  type TrainingContent,
} from '@/modules/timekeeping';
import { formatDay } from '../classroom/time';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { LegalNameForm, useOfficialName } from '../people/legalName';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LockedNote } from '../stats/charts';
import { useLockedRecords, useStatsScope } from '../stats/useStats';
import { ProviderForm, useTimeRights } from '../time/parts';
import { duration, longDay } from '../time/period';
import { CertificateDocuments } from './CertificateDocument';
import { ChooseTraining } from './ChooseTraining';
import { KeyError, RequestNote, SendBack, Withdraw } from './Requests';
import { Dates } from './Dates';
import { pastSessions, seesSession, startOf, type Start } from './start';

/**
 * Draws up the certificates of a training, whatever it is made of. People, hours, dates and
 * modality come from the records: what is left is to check them.
 */
export function PreparePage() {
  const [params] = useSearchParams();
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const [now] = useState(() => Date.now());
  const start = useRuntimeState((r) =>
    startOf(r.state, tenantId, params, now, seesSession(r.state, tenantId, userId, scope)),
  );
  if (!rights.team) return <Navigate to="/certificates/me" replace />;
  return (
    <section className="stack">
      <p>
        <Link to="/certificates">← {t('certs.title')}</Link>
      </p>
      {start ? <Prepare key={params.toString()} start={start} now={now} /> : <ChooseTraining />}
    </section>
  );
}

function Prepare({ start, now }: { start: Start; now: number }) {
  const { t, tn, locale } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const name = useDisplayNames();
  const official = useOfficialName();
  const framework = useFramework();
  const loc = useLocalized();
  const { correcting, request } = start;
  const [title, setTitle] = useState(start.title);
  const [sessions, setSessions] = useState(start.content.sessions);
  const [courses, setCourses] = useState(start.content.courses);
  const [period, setPeriod] = useState(start.period);
  const [nature, setNature] = useState<Nature>((correcting ?? request)?.nature ?? 'training');
  const [monthly, setMonthly] = useState(!!request?.monthly);
  // From the last time this training was certified, unless this one already says
  const last = useRuntimeState((r) => lastChoices(r.state, tenantId, start.title));
  const [code, setCode] = useState((correcting ?? request ?? last).certification ?? '');
  const [validYears, setValidYears] = useState((correcting ?? request ?? last).validYears);
  const certification = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const codeOk = !certification || isCertification(certification);
  const [progress, setProgress] = useState(true);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [employers, setEmployers] = useState<Record<string, string>>({});
  // Kept when signing stops half way, so that the rest joins the same training
  const [batch] = useState(() => request?.id ?? newId('batch'));
  const content: TrainingContent = {
    sessions,
    courses,
    ...(start.content.open ? { open: true } : {}),
  };
  const dated = !!(period.from || period.to);
  const { people, rows, provider, ready } = useRuntimeState((r) => {
    const mine = learnersInScope(r.state, tenantId, scope);
    const asked = request && Object.fromEntries(request.people.map((p) => [p.learner, p]));
    const followed = asked
      ? Object.keys(asked)
      : start.learner
        ? [start.learner]
        : trainingPeople(r.state, tenantId, content).filter((u) => scope.all || mine.includes(u));
    const within = dated ? period : trainingPeriod(r.state, tenantId, content);
    const provider = timekeepingOf(r.state, tenantId).provider;
    return {
      people: followed,
      provider,
      ready: providerReady(r.state, tenantId),
      rows: followed
        .map((learner) => {
          const parts = certificateParts(r.state, tenantId, learner, content, {
            period: within,
            monthly,
            ...(correcting ? { correcting: correcting.id } : {}),
          });
          return {
            learner,
            parts,
            toSign: parts.filter((p) => !p.signed && p.time.realised > 0),
            named: !!legalNameOf(r.state, tenantId, learner),
            left: content.sessions
              .flatMap((id) => {
                const s = sessionOf(r.state, tenantId, id);
                return (s && departureOf(r.state, s, learner)?.on) ?? [];
              })
              .sort()[0],
            employer:
              asked?.[learner]?.employer ??
              correcting?.employer ??
              lastEmployer(r.state, tenantId, learner) ??
              provider.name ??
              tenant.name,
          };
        })
        // An open course would list everyone who only looked at it
        .filter((row) => !content.open || !!start.learner || !!asked || row.parts.some(hasHours))
        .sort((a, b) => name(a.learner).localeCompare(name(b.learner), locale)),
    };
  });
  const locked = useLockedRecords(people);
  const isPicked = (row: Row) => row.toSign.length > 0 && (picked[row.learner] ?? true);
  const chosen = rows.filter(isPicked);
  const documents = chosen.flatMap((row) =>
    row.toSign.map((part) => ({ row, draft: certificateDraft(title, part)! })),
  );
  const employerOf = (row: Row) => (employers[row.learner] ?? row.employer).trim();
  // The attestation's results are taken when signing, for the sessions and courses counted
  const resultsOf = useRuntimeState(
    (r) => (learner: string, counted: TrainingContent) =>
      trainingResults(
        r.state,
        tenantId,
        learner,
        counted,
        (id) => loc.name(framework.competencies[id], id),
        { self: progress },
      ),
  );
  const finish = ({ row, draft }: (typeof documents)[number]) => ({
    ...draft,
    results: resultsOf(row.learner, { sessions: draft.sessions!, courses: draft.courses! }),
    nature,
    provider,
    ...(certification ? { certification } : {}),
    ...(validYears ? { validYears } : {}),
    ...(row.left ? { left: row.left } : {}),
    ...(employerOf(row) ? { employer: employerOf(row) } : {}),
    ...(correcting ? { replaces: correcting.id } : {}),
  });
  const sign = useAction(async () => {
    let last = '';
    for (const document of documents) {
      const event = await dispatch(
        d.certify(userId, tenantId, document.row.learner, {
          ...finish(document),
          batch: correcting?.batch ?? batch,
          learnerName: official(document.row.learner),
          signatoryName: official(userId),
        }),
      );
      last = event.id;
    }
    await navigate(
      documents.length > 1 ? `/certificates/print?of=${last}` : `/certificates/${last}`,
      { replace: true },
    );
  });
  // Trainers have them signed by someone else
  const requests = rights.requests && !rights.certifies && !correcting;
  const mine = !!request && request.by === userId;
  const send = useAction(async () => {
    await dispatch(
      d.request(userId, tenantId, mine ? request.id : newId('request'), {
        title: title.trim(),
        ...content,
        ...period,
        ...(monthly ? { monthly } : {}),
        ...(nature === 'training' ? {} : { nature }),
        ...(certification ? { certification } : {}),
        ...(validYears ? { validYears } : {}),
        people: chosen.map((row) => ({
          learner: row.learner,
          ...(employerOf(row) ? { employer: employerOf(row) } : {}),
        })),
      }),
    );
    await navigate('/certificates', { replace: true });
  });
  const knownEmployers = [...new Set(rows.map((row) => row.employer))].sort();
  const preview = documents[0];

  return (
    <>
      <h1>{t(correcting ? 'certs.correctTitle' : 'certs.prepareTitle')}</h1>
      {request && <RequestNote request={request} />}
      {rights.certifies && !ready && <ProviderForm open />}
      <label>
        {t('time.trainingTitle')}
        <input
          required
          className="wide"
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <Contents
        now={now}
        sessions={sessions}
        courses={courses}
        onSessions={setSessions}
        onCourses={setCourses}
      />
      <LockedNote count={locked} />
      <h2>{t('certs.who')}</h2>
      {rows.length === 0 ? (
        <p className="muted">{t('certs.nobody')}</p>
      ) : (
        <ul className="plain cert-check" aria-label={t('certs.who')}>
          {rows.map((row) => (
            <PersonRow
              key={row.learner}
              row={row}
              live={sessions.length > 0}
              picked={isPicked(row)}
              onPick={(on) => setPicked({ ...picked, [row.learner]: on })}
              employer={employers[row.learner] ?? row.employer}
              onEmployer={(v) => setEmployers({ ...employers, [row.learner]: v })}
            />
          ))}
        </ul>
      )}
      <datalist id="cert-employers">
        {knownEmployers.map((e) => (
          <option key={e} value={e} />
        ))}
      </datalist>
      <details open={dated || !codeOk}>
        <summary>{t('certs.moreSettings')}</summary>
        <div className="stack cert-settings">
          <label>
            {t('time.cert.nature')}
            <select value={nature} onChange={(e) => setNature(e.target.value as Nature)}>
              {NATURES.map((n) => (
                <option key={n} value={n}>
                  {t(`certs.nature.${n}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('renewal.lasts')}
            <select
              value={validYears ?? ''}
              onChange={(e) => setValidYears(VALID_YEARS.find((n) => n === Number(e.target.value)))}
            >
              <option value="">{t('renewal.forever')}</option>
              {VALID_YEARS.map((n) => (
                <option key={n} value={n}>
                  {tn('renewal.years', n)}
                </option>
              ))}
            </select>
            <span className="hint">{t('renewal.validHint')}</span>
          </label>
          <label>
            {t('certs.certification')}
            <input
              value={code}
              maxLength={20}
              placeholder="RNCP37989"
              aria-invalid={!codeOk}
              onChange={(e) => setCode(e.target.value)}
            />
            <span className={codeOk ? 'hint' : 'error'}>{t('certs.certificationHint')}</span>
          </label>
          <fieldset className="inline">
            <legend>{t('certs.onlyBetween')}</legend>
            {(['from', 'to'] as const).map((side) => (
              <label key={side}>
                {t(`time.${side}`)}
                <input
                  type="date"
                  value={period[side] ?? ''}
                  onChange={(e) => {
                    const { [side]: _, ...rest } = period;
                    setPeriod(e.target.value ? { ...rest, [side]: e.target.value } : rest);
                  }}
                />
              </label>
            ))}
            <p className="hint">{t('certs.datesHint')}</p>
          </fieldset>
          {rights.certifies && (
            <label className="check">
              <input
                type="checkbox"
                checked={progress}
                onChange={(e) => setProgress(e.target.checked)}
              />
              {t('attest.keepProgress')}
            </label>
          )}
          {!correcting && (
            <label className="check">
              <input
                type="checkbox"
                checked={monthly}
                onChange={(e) => setMonthly(e.target.checked)}
              />
              {t('certs.monthly')}
            </label>
          )}
        </div>
      </details>
      {preview && (
        <details open={documents.length === 1}>
          <summary>
            {documents.length === 1
              ? t('certs.preview')
              : t('certs.previewOf', { name: name(preview.row.learner) })}
          </summary>
          <CertificateDocuments
            shown="both"
            learner={preview.row.learner}
            action={title.trim()}
            certificate={finish(preview)}
          />
        </details>
      )}
      {rights.certifies ? (
        <div className="inline cert-actions">
          <button
            type="button"
            disabled={!ready || !title.trim() || !codeOk || documents.length === 0 || sign.pending}
            onClick={() => void sign.run()}
          >
            {tn('time.signAll', documents.length)}
          </button>
          {request && !mine && <SendBack request={request} />}
        </div>
      ) : requests && (!request || mine) ? (
        <div className="inline cert-actions">
          <button
            type="button"
            disabled={!title.trim() || !codeOk || chosen.length === 0 || send.pending}
            onClick={() => void send.run()}
          >
            {request ? t('certs.sendAgain') : t('certs.send')}
          </button>
          {request && <Withdraw request={request} />}
          <span className="hint">{t('certs.sendHint')}</span>
        </div>
      ) : (
        <p className="hint">{t('time.onlyCertifiers')}</p>
      )}
      <KeyError error={sign.error ?? send.error} />
    </>
  );
}

interface Row {
  learner: string;
  parts: CertificatePart[];
  toSign: CertificatePart[];
  named: boolean;
  /** When they left the training, if they did */
  left: string | undefined;
  employer: string;
}

const hasHours = (p: CertificatePart) => p.time.realised > 0;

/** One person: what will be certified, or why nothing can be. */
function PersonRow({
  row,
  live,
  picked,
  onPick,
  employer,
  onEmployer,
}: {
  row: Row;
  /** The training has sessions, and so a register */
  live: boolean;
  picked: boolean;
  onPick: (on: boolean) => void;
  employer: string;
  onEmployer: (v: string) => void;
}) {
  const { t, tn, locale } = useI18n();
  const name = useDisplayNames()(row.learner);
  const rights = useTimeRights();
  const parts = row.toSign.length ? row.toSign : row.parts;
  const signed = row.parts.find((p) => p.signed)?.signed;
  const minutes = parts.reduce((n, p) => n + p.time.realised, 0);
  const first = parts[0]?.time;
  const [from, to] = [first?.first, parts.at(-1)?.time.last];
  const why = () => {
    const register = parts.flatMap((p) => p.time.sessions);
    if (live && register.length === 0) return t('certs.notOnRegister');
    return register.length ? t('certs.wasAbsent') : t('certs.noHours');
  };
  return (
    <li className={row.toSign.length ? '' : 'is-off'}>
      <label className="check cert-check__who">
        <input
          type="checkbox"
          checked={picked}
          disabled={row.toSign.length === 0}
          onChange={(e) => onPick(e.target.checked)}
        />
        {name}
      </label>
      <span className="cert-check__facts">
        {minutes === 0 ? (
          why()
        ) : (
          <>
            <strong>{duration(minutes)}</strong>
            {from && to && (
              <>
                {' · '}
                <Dates from={from} to={to} />
              </>
            )}
            {first && ` · ${t(`time.modality.${first.modality}`)}`}
            {row.left && (
              <>
                {' '}
                <span className="tag">
                  {t('followUp.leftOn', { date: longDay(locale, row.left) })}
                </span>
              </>
            )}
            {row.toSign.length > 1 && ` · ${tn('certs.found', row.toSign.length)}`}
          </>
        )}
      </span>
      {row.toSign.length === 0 && signed && (
        <Link to={`/certificates/${signed.id}`} aria-label={t('time.signedFor', { name })}>
          {t('certs.already')}
        </Link>
      )}
      {picked && (rights.certifies || rights.requests) && (
        <label className="cert-check__employer">
          <span className="visually-hidden">{t('certs.employerOf', { name })}</span>
          <input
            list="cert-employers"
            value={employer}
            maxLength={200}
            placeholder={t('certs.employer')}
            onChange={(e) => onEmployer(e.target.value)}
          />
        </label>
      )}
      {picked && rights.certifies && !row.named && (
        <details className="cert-check__legal">
          <summary>
            <span className="tag tag--warn">{t('legal.none')}</span>
          </summary>
          <LegalNameForm person={row.learner} compact />
        </details>
      )}
    </li>
  );
}

/** The sessions and courses counted, with what else could be. */
function Contents({
  now,
  sessions,
  courses,
  onSessions,
  onCourses,
}: {
  now: number;
  sessions: string[];
  courses: string[];
  onSessions: (ids: string[]) => void;
  onCourses: (ids: string[]) => void;
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const scope = useStatsScope();
  // What was unticked stays listed, to be ticked again
  const [listed, setListed] = useState({ sessions, courses });
  const all = useRuntimeState((r) => ({
    sessions: classroomOf(r.state, tenantId).sessions,
    held: pastSessions(r.state, tenantId, now).filter(
      seesSession(r.state, tenantId, userId, scope),
    ),
    courses: Object.values(catalogOf(r.state).courses)
      .filter((c) => c.tenant === tenantId && !c.archived)
      .sort((a, b) => a.title.localeCompare(b.title, locale)),
    titles: catalogOf(r.state).courses,
  }));
  const label = (id: string) => {
    const s = all.sessions[id]!;
    return `${s.title} · ${formatDay(s.start, locale)}`;
  };
  // In the order listed, whichever was ticked last
  const toggle = (order: string[], chosen: string[], id: string, on: boolean) =>
    order.filter((x) => (x === id ? on : chosen.includes(x)));
  const addSession = (id: string) => {
    const course = all.sessions[id]?.course;
    const news = course && !listed.courses.includes(course) ? [course] : [];
    setListed({ sessions: [...listed.sessions, id], courses: [...listed.courses, ...news] });
    onSessions([...sessions, id]);
    if (news.length) onCourses([...courses, ...news]);
  };
  const addCourse = (id: string) => {
    setListed({ ...listed, courses: [...listed.courses, id] });
    onCourses([...courses, id]);
  };
  const moreSessions = all.held.filter((s) => !listed.sessions.includes(s.id));
  const moreCourses = all.courses.filter((c) => !listed.courses.includes(c.id));
  const summary = [
    sessions.length && tn('certs.sessions', sessions.length),
    courses.length && tn('certs.courses', courses.length),
  ].filter(Boolean);
  return (
    <details open={listed.sessions.length + listed.courses.length <= 8}>
      <summary>
        {t('certs.madeOf')} {summary.join(' · ') || t('certs.nothing')}
      </summary>
      <fieldset className="stack cert-contents">
        <legend className="visually-hidden">{t('certs.madeOf')}</legend>
        {listed.sessions.map((id) => (
          <label key={id} className="check">
            <input
              type="checkbox"
              checked={sessions.includes(id)}
              onChange={(e) => onSessions(toggle(listed.sessions, sessions, id, e.target.checked))}
            />
            {label(id)}
          </label>
        ))}
        {listed.courses.map((id) => (
          <label key={id} className="check">
            <input
              type="checkbox"
              checked={courses.includes(id)}
              onChange={(e) => onCourses(toggle(listed.courses, courses, id, e.target.checked))}
            />
            {t('certs.courseWork', { title: all.titles[id]?.title ?? id })}
          </label>
        ))}
        <div className="inline">
          {moreSessions.length > 0 && (
            <label>
              {t('certs.addSession')}
              <select value="" onChange={(e) => addSession(e.target.value)}>
                <option value="">{t('certs.choose')}</option>
                {moreSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {label(s.id)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {moreCourses.length > 0 && (
            <label>
              {t('certs.addCourse')}
              <select value="" onChange={(e) => addCourse(e.target.value)}>
                <option value="">{t('certs.choose')}</option>
                {moreCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </fieldset>
    </details>
  );
}

/** Links to the screens this one replaced. */
export function OldCertificateRedirect() {
  const { learnerId, courseId } = useParams();
  const [params] = useSearchParams();
  const signed = params.get('id');
  if (signed) return <Navigate to={`/certificates/${signed}`} replace />;
  const next = new URLSearchParams(params);
  if (learnerId) next.set('learner', learnerId);
  if (courseId) next.set('course', courseId);
  return <Navigate to={`/certificates/new?${next.toString()}`} replace />;
}
