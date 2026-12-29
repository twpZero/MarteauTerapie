import { catalogOf } from '@/modules/catalog';
import { classroomOf, type LiveSession } from '@/modules/classroom';
import { timekeepingOf, trainingResults, type TrainingContent } from '@/modules/timekeeping';
import { commonSessions } from '../classroom/meeting';
import { formatSlot } from '../classroom/time';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useOrg } from '../session/RequireOrg';
import { duration } from '../time/period';
import { useReaderState } from '../translate/useReading';

/**
 * A training's programme, from its sessions and courses: what it aims at, what happens
 * when, how long it lasts and how it is assessed.
 */
export function ProgrammeDocument({
  title,
  sessions,
  content,
}: {
  title?: string;
  sessions: LiveSession[];
  content: TrainingContent;
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const official = useOfficialName();
  const framework = useFramework();
  const loc = useLocalized();
  const { skills, courses, rubrics, provider } = useReaderState((r) => {
    const catalog = catalogOf(r.state);
    const room = classroomOf(r.state, tenantId);
    return {
      provider: timekeepingOf(r.state, tenantId).provider,
      skills: trainingResults(r.state, tenantId, '', content, (id) =>
        loc.name(framework.competencies[id], id),
      ).skills,
      courses: content.courses.flatMap((id) => {
        const course = catalog.courses[id];
        if (!course) return [];
        const lessons = course.lessons.flatMap((l) => catalog.lessons[l] ?? []);
        return [
          {
            id,
            title: course.title,
            summary: course.summary,
            lessons: lessons.map((l) => l.title),
            minutes: lessons.reduce((n, l) => n + (l.minutes ?? 0), 0),
            exercises: lessons.reduce((n, l) => n + l.exercises.length, 0),
          },
        ];
      }),
      rubrics: [...new Set(sessions.flatMap((s) => s.rubric ?? []))].flatMap(
        (id) => room.rubrics[id]?.title ?? [],
      ),
    };
  });
  // Hours planned for everyone: catch-ups and one-to-ones don't make a training longer
  const live = commonSessions(sessions).reduce(
    (n, s) => n + (Date.parse(s.end) - Date.parse(s.start)) / 60_000,
    0,
  );
  const alone = courses.reduce((n, c) => n + c.minutes, 0);
  const exercises = courses.reduce((n, c) => n + c.exercises, 0);
  const assessed = [
    ...(skills.length && sessions.length ? [t('programme.rated')] : []),
    ...rubrics.map((r) => t('programme.rubric', { title: r })),
    ...(exercises ? [tn('programme.exercises', exercises)] : []),
  ];
  return (
    <article className="certificate" aria-label={t('file.piece.programme')}>
      <h1>{t('file.piece.programme')}</h1>
      {title && <p className="certificate__subtitle">{title}</p>}
      <dl className="certificate__facts">
        <dt>{t('signin.provider')}</dt>
        <dd>{provider.name ?? tenant.name}</dd>
        <dt>{t('programme.length')}</dt>
        <dd>
          {[
            live > 0 && t('programme.live', { time: duration(live) }),
            alone > 0 && t('programme.alone', { time: duration(alone) }),
          ]
            .filter(Boolean)
            .join(' + ') || '—'}
        </dd>
        {sessions.length > 0 && (
          <>
            <dt>{t('sessions.teachers')}</dt>
            <dd>{[...new Set(sessions.flatMap((s) => s.teachers))].map(official).join(', ')}</dd>
          </>
        )}
      </dl>
      <h2>{t('programme.aims')}</h2>
      {skills.length ? (
        <ul>
          {skills.map((s) => (
            <li key={s.id}>{s.title}</li>
          ))}
        </ul>
      ) : (
        <p>{t('file.noAims')}</p>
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
                    s.meeting.kind !== 'none' && t('programme.remote'),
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
      {courses.length > 0 && (
        <>
          <h2>{t('file.courses')}</h2>
          {courses.map((c) => (
            <div key={c.id} className="file-session">
              <strong>{c.title}</strong>
              {c.minutes > 0 && ` · ${duration(c.minutes)}`}
              {c.summary && <span className="file-piece__who">{c.summary}</span>}
              <ol>
                {c.lessons.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
            </div>
          ))}
        </>
      )}
      {assessed.length > 0 && (
        <>
          <h2>{t('programme.assessment')}</h2>
          <ul>
            {assessed.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </>
      )}
      {provider.accessibility && (
        <p>{t('joining.accessibility', { contact: provider.accessibility })}</p>
      )}
    </article>
  );
}
