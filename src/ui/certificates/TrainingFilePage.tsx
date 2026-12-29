import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { MIN_OPINIONS, OPINIONS, opinionsOf, type OpinionWhen } from '@/modules/checkin';
import {
  classroomOf,
  departureOf,
  signInSheet,
  trainingOf,
  type LiveSession,
} from '@/modules/classroom';
import {
  certificateContent,
  certificateParts,
  certificateReference,
  certificateTitle,
  INDICATORS,
  PIECES,
  sessionsContent,
  timekeepingOf,
  trainingFile,
  trainingName,
  trainingResults,
  type FilePhase,
  type Piece,
  type TrainingContent,
} from '@/modules/timekeeping';
import { useRatingLabel } from '../assessment/ratingLabel';
import { SheetDocument, useSignatureLabel } from '../classroom/signin/SheetDocument';
import { useHalfLabel } from '../classroom/signin/half';
import { formatSlot, localParts } from '../classroom/time';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { NotFound } from '../common/NotFound';
import { useFramework, useLocalized } from '../competency/common';
import { Score } from '../feedback/RatingInput';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LockedNote } from '../stats/charts';
import { useLockedRecords, useStatsScope } from '../stats/useStats';
import { useTimeRights } from '../time/parts';
import { decimalHours, duration, longDay } from '../time/period';
import { useReaderState } from '../translate/useReading';
import { seesSession } from './start';

/**
 * Everything a training leaves behind, before, during and after: what is there, what is
 * missing and where to complete it, then the evidence itself, in one document to print.
 */
export function TrainingFilePage() {
  const [params] = useSearchParams();
  const { tenantId, userId } = useOrg();
  const scope = useStatsScope();
  const rights = useTimeRights();
  const training = useReaderState((r) => {
    const { sessions } = classroomOf(r.state, tenantId);
    const sees = seesSession(r.state, tenantId, userId, scope);
    const all = Object.values(sessions).filter((s) => !s.cancelled && sees(s));
    const session = all.find((s) => s.id === params.get('session'));
    if (session) {
      const found = trainingOf(all, session);
      const ids = found.map((s) => s.id);
      return {
        title: trainingName(r.state, tenantId, found),
        content: sessionsContent(r.state, tenantId, ids),
      };
    }
    const certificate = timekeepingOf(r.state, tenantId).certificates[
      params.get('certificate') ?? ''
    ];
    if (!certificate) return undefined;
    const { open: _, ...content } = certificateContent(r.state, tenantId, certificate);
    const seen = content.sessions.filter((id) => all.some((s) => s.id === id));
    if (!seen.length && !scope.all) return undefined;
    // With the catch-ups and one-to-ones held since
    const more = all.filter((s) => s.follows && seen.includes(s.follows)).map((s) => s.id);
    return {
      title: certificateTitle(r.state, certificate),
      content: { ...content, sessions: [...new Set([...seen, ...more])] },
    };
  });
  if (!rights.team || !training) return <NotFound />;
  return <TrainingFileView title={training.title} content={training.content} />;
}

function TrainingFileView({ title, content }: { title: string; content: TrainingContent }) {
  const { t, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const official = useOfficialName();
  const [now] = useState(() => Date.now());
  const file = useReaderState((r) => trainingFile(r.state, tenantId, content, now));
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const locked = useLockedRecords(file.people);
  const exportCsv = useEvidenceCsv(title, content, file.people, file.sessions);
  const held = file.sessions.filter((s) => Date.parse(s.end) <= now);
  const wanted = file.pieces.filter((p) => p.of > 0);
  const complete = wanted.filter((p) => p.done >= p.of).length;
  const [first, last] = [file.sessions[0], file.sessions.at(-1)];
  return (
    <section className="stack">
      <p className="no-print">
        <Link to="/certificates">← {t('certs.title')}</Link>
      </p>
      <LockedNote count={locked} />
      <div className="inline no-print">
        <button type="button" onClick={() => window.print()}>
          {t('time.print')}
        </button>
        <button type="button" className="secondary" onClick={exportCsv}>
          {t('file.exportCsv')}
        </button>
      </div>
      <article className="certificate" aria-label={t('file.title')}>
        <h1>{t('file.title')}</h1>
        <p className="certificate__subtitle">{title}</p>
        <dl className="certificate__facts">
          <dt>{t('signin.provider')}</dt>
          <dd>{provider.name ?? tenant.name}</dd>
          {first && last && (
            <>
              <dt>{t('time.cert.period')}</dt>
              <dd>
                {t('time.cert.fromTo', {
                  from: longDay(locale, first.start),
                  to: longDay(locale, last.end),
                })}
              </dd>
              <dt>{t('sessions.teachers')}</dt>
              <dd>
                {[...new Set(file.sessions.flatMap((s) => s.teachers))].map(official).join(', ')}
              </dd>
            </>
          )}
          <dt>{t('file.people')}</dt>
          <dd>
            {file.people
              .map(official)
              .sort((a, b) => a.localeCompare(b, locale))
              .join(', ')}
          </dd>
        </dl>
        <p role="status">
          <strong>{t('file.complete', { done: complete, of: wanted.length })}</strong>
        </p>
        {(Object.keys(PIECES) as FilePhase[]).map((phase) => (
          <section key={phase} aria-labelledby={`file-${phase}`}>
            <h2 id={`file-${phase}`}>{t(`file.phase.${phase}`)}</h2>
            <ul className="plain file-pieces">
              {file.pieces
                .filter((p) => p.phase === phase)
                .map((p) => (
                  <PieceLine key={p.id} piece={p} sessions={file.sessions} content={content} />
                ))}
            </ul>
          </section>
        ))}
        <p className="certificate__small">{t('file.indicators')}</p>
      </article>
      <Programme sessions={file.sessions} content={content} />
      {held.map((s) => (
        <SheetDocument key={s.id} session={s} />
      ))}
      <Outcomes content={content} people={file.people} sessions={file.sessions} />
    </section>
  );
}

/** Where a missing piece can still be completed. A placement can't be made up afterwards. */
function fixOf(piece: Piece, content: TrainingContent): string | undefined {
  const session = piece.sessions[0] ?? content.sessions[0];
  switch (piece.id) {
    case 'aims':
    case 'programme':
      return session ? `/sessions/${session}` : `/courses/${content.courses[0]}`;
    case 'register':
    case 'results':
    case 'followUp':
      return session && `/sessions/${session}/wrap-up`;
    case 'sheets':
      return session && `/sessions/${session}/sheet`;
    case 'online':
      return `/courses/${content.courses[0]}`;
    case 'certificates':
      return session ? `/certificates/new?session=${session}` : '/certificates/new';
    default:
      return undefined;
  }
}

function PieceLine({
  piece,
  sessions,
  content,
}: {
  piece: Piece;
  sessions: LiveSession[];
  content: TrainingContent;
}) {
  const { t } = useI18n();
  const official = useOfficialName();
  const state = piece.of === 0 ? 'none' : piece.done >= piece.of ? 'there' : 'missing';
  const indicators = INDICATORS[piece.id];
  const fix = state === 'missing' ? fixOf(piece, content) : undefined;
  const names = piece.people.length
    ? piece.people.map(official)
    : piece.sessions.flatMap((id) => sessions.find((s) => s.id === id)?.title ?? []);
  return (
    <li className={`file-piece is-${state}`}>
      <span aria-hidden="true">{{ none: '–', there: '✓', missing: '○' }[state]}</span>
      <span>
        <strong>{t(`file.piece.${piece.id}`)}</strong>{' '}
        <span className="certificate__small">
          {state === 'missing' && piece.of > 1
            ? t('file.partly', { done: piece.done, of: piece.of })
            : t(`file.state.${state}`)}
          {indicators && ` · ${t('file.indicator', { n: indicators.join(', ') })}`}
        </span>
        {state === 'missing' && names.length > 0 && (
          <span className="certificate__small file-piece__who">
            {t('file.missing', { names: names.join(', ') })}
          </span>
        )}
      </span>
      {fix && (
        <Link
          className="no-print"
          to={fix}
          aria-label={t('file.completeThis', { piece: t(`file.piece.${piece.id}`) })}
        >
          {t('file.fix')}
        </Link>
      )}
    </li>
  );
}

function Programme({ sessions, content }: { sessions: LiveSession[]; content: TrainingContent }) {
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const official = useOfficialName();
  const framework = useFramework();
  const loc = useLocalized();
  const { skills, courses } = useReaderState((r) => ({
    skills: trainingResults(r.state, tenantId, '', content, (id) =>
      loc.name(framework.competencies[id], id),
    ).skills,
    courses: content.courses.map((id) => catalogOf(r.state).courses[id]?.title ?? id),
  }));
  return (
    <article className="certificate" aria-label={t('file.piece.programme')}>
      <h1>{t('file.piece.programme')}</h1>
      <h2>{t('attest.aims')}</h2>
      {skills.length ? (
        <ul>
          {skills.map((s) => (
            <li key={s.id}>{s.title}</li>
          ))}
        </ul>
      ) : (
        <p>{t('file.noAims')}</p>
      )}
      {courses.length > 0 && (
        <>
          <h2>{t('file.courses')}</h2>
          <ul>
            {courses.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </>
      )}
      {sessions.length > 0 && (
        <>
          <h2>{t('sessions.title')}</h2>
          <ul className="plain">
            {sessions.map((s) => (
              <li key={s.id} className="file-session">
                <strong>{s.title}</strong>
                {s.purpose && ` · ${t(`sessions.purpose.${s.purpose}`)}`}
                <span className="certificate__small file-piece__who">
                  {[
                    formatSlot(s.start, s.end, locale),
                    s.location,
                    s.teachers.map(official).join(', '),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {s.description && <span className="file-piece__who">{s.description}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

function Outcomes({
  content,
  people,
  sessions,
}: {
  content: TrainingContent;
  people: string[];
  sessions: LiveSession[];
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const official = useOfficialName();
  const label = useRatingLabel();
  const rows = usePeopleRows(content, people, sessions);
  const opinions = useRuntimeState((r) =>
    (Object.keys(OPINIONS) as OpinionWhen[]).map((when) => ({
      when,
      ...opinionsOf(r.state, tenantId, content.sessions, when),
    })),
  ).filter((o) => o.answers.length > 0);
  const follow = sessions.filter((s) => s.purpose === 'catchUp' || s.purpose === 'oneToOne');
  const level = (n: number | undefined) => (n ? label(n) : '—');
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  return (
    <article className="certificate" aria-label={t('file.outcomes')}>
      <h1>{t('file.outcomes')}</h1>
      {rows.map(({ learner, results, left, signed, minutes }) => (
        <section key={learner} className="file-person" aria-label={official(learner)}>
          <h2>{official(learner)}</h2>
          <p className="certificate__small">
            {[
              duration(minutes),
              left && t('followUp.leftOn', { date: longDay(locale, left) }),
              signed
                ? t('file.certificate', { reference: certificateReference(signed) })
                : t('file.noCertificate'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {results.skills.length > 0 && (
            <table className="certificate__results file-results">
              <thead>
                <tr>
                  <th scope="col">{t('checkin.skill')}</th>
                  <th scope="col">{t('attest.self')}</th>
                  <th scope="col">{t('checkin.trainerSays')}</th>
                </tr>
              </thead>
              <tbody>
                {results.skills.map((s) => (
                  <tr key={s.id}>
                    <td>{s.title}</td>
                    <td>
                      {level(s.self?.before)} → {level(s.self?.after)}
                    </td>
                    <td>{level(s.rating)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {results.checks.length > 0 && (
            <ul>
              {results.checks.map((c, i) => (
                <li key={i}>
                  {c.title} :{' '}
                  {'score' in c
                    ? percent.format(c.score)
                    : t('attest.passed', { passed: c.passed, of: c.of })}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {opinions.map(({ when, answers, averages }) => (
        <section key={when}>
          <h2>
            {t(when === 'end' ? 'checkin.opinions' : 'checkin.opinionsLater')} ·{' '}
            {tn('checkin.answers', answers.length)}
          </h2>
          {averages ? (
            <ul>
              {OPINIONS[when].map(
                (item) =>
                  averages[item] !== undefined && (
                    <li key={item}>
                      {t(`checkin.item.${item}`)} <Score score={averages[item]} />
                    </li>
                  ),
              )}
            </ul>
          ) : (
            <p>{t('checkin.tooFew', { n: MIN_OPINIONS })}</p>
          )}
        </section>
      ))}
      {follow.length > 0 && (
        <section>
          <h2>{t('followUp.title')}</h2>
          <ul>
            {follow.map((s) => (
              <li key={s.id}>
                {t(`sessions.purpose.${s.purpose!}`)} · {longDay(locale, s.start)} ·{' '}
                {(s.learners ?? []).map(official).join(', ')}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

function usePeopleRows(content: TrainingContent, people: string[], sessions: LiveSession[]) {
  const { locale } = useI18n();
  const { tenantId } = useOrg();
  const official = useOfficialName();
  const framework = useFramework();
  const loc = useLocalized();
  return useReaderState((r) =>
    people.map((learner) => {
      const part = certificateParts(r.state, tenantId, learner, content)[0]!;
      return {
        learner,
        results: trainingResults(
          r.state,
          tenantId,
          learner,
          content,
          (id) => loc.name(framework.competencies[id], id),
          { self: true },
        ),
        left: sessions.flatMap((s) => departureOf(r.state, s, learner)?.on ?? []).sort()[0],
        signed: part.signed?.id,
        minutes: part.time.realised,
      };
    }),
  ).sort((a, b) => official(a.learner).localeCompare(official(b.learner), locale));
}

/** One line per piece of evidence: who, when and what, for a spreadsheet. */
function useEvidenceCsv(
  title: string,
  content: TrainingContent,
  people: string[],
  sessions: LiveSession[],
): () => void {
  const { t, locale } = useI18n();
  const { tenantId } = useOrg();
  const official = useOfficialName();
  const label = useRatingLabel();
  const how = useSignatureLabel();
  const halfLabel = useHalfLabel([]);
  const rows = usePeopleRows(content, people, sessions);
  const lines = useRuntimeState((r) => {
    const { attendance } = classroomOf(r.state, tenantId);
    return sessions.flatMap((s) => {
      const sheet = signInSheet(r.state, s, Date.parse(s.end));
      const day = localParts(s.start).date;
      return people.flatMap((u) => {
        const record = attendance[s.id]?.[u];
        const signed = sheet.rows.find((x) => x.learner === u)?.signed ?? {};
        return [
          ...(record
            ? [
                [
                  t('file.piece.register'),
                  day,
                  official(u),
                  s.title,
                  t(`attendance.${record.status}`),
                ],
              ]
            : []),
          ...sheet.halves.flatMap((h) =>
            signed[h.id]
              ? [
                  [
                    t('file.piece.sheets'),
                    h.day,
                    official(u),
                    s.title,
                    `${halfLabel(h)} · ${how(signed[h.id]!)}`,
                  ],
                ]
              : [],
          ),
        ];
      });
    });
  });
  const outcomes = rows.flatMap(({ learner, results, signed, minutes }) => [
    ...results.skills.flatMap((s) => [
      ...(['before', 'after'] as const).flatMap((m) =>
        s.self?.[m]
          ? [
              [
                t(m === 'before' ? 'checkin.selfBefore' : 'checkin.selfAfter'),
                '',
                official(learner),
                s.title,
                label(s.self[m]!),
              ],
            ]
          : [],
      ),
      ...(s.rating
        ? [[t('file.piece.results'), '', official(learner), s.title, label(s.rating)]]
        : []),
    ]),
    ...results.checks.map((c) => [
      t('file.piece.results'),
      '',
      official(learner),
      c.title,
      'score' in c ? `${Math.round(c.score * 100)} %` : `${c.passed} / ${c.of}`,
    ]),
    ...(signed
      ? [
          [
            t('file.piece.certificates'),
            '',
            official(learner),
            certificateReference(signed),
            `${decimalHours(minutes)} h`,
          ],
        ]
      : []),
  ]);
  return () =>
    downloadText(
      `${fileSlug(t('file.title'), title)}.csv`,
      toCsv(
        [
          [
            t('file.csv.kind'),
            t('sessions.date'),
            t('certs.person'),
            t('file.csv.about'),
            t('file.csv.detail'),
          ],
          ...lines,
          ...outcomes,
        ],
        locale,
      ),
    );
}
