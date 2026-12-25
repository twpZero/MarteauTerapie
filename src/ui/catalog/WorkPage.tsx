import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { canEditCourse, catalogDrafts as c, catalogOf } from '@/modules/catalog';
import {
  alignmentsFor,
  competencyDrafts as d,
  contentCoverage,
  ECSF_WORK,
  knowHowOf,
  localizedStep,
  profileOfArea,
  profileTitle,
  skillsForWork,
  stepOf,
  targetOf,
  WORK_PROFILES,
  workPiece,
  type Competency,
  type EcsfProfile,
  type WorkPiece,
  type WorkRef,
  type WorkText,
} from '@/modules/competency';
import { can } from '@/modules/tenancy';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { ErrorText } from '../common/ErrorText';
import { useFramework, useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import type { Locale } from '../i18n/messages';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** Points a practical lesson's course grants for each skill, editable afterwards. */
const WORK_POINTS = 10;
const NEW_COURSE = '';

const say = (text: WorkText, locale: Locale) => (locale === 'fr' ? text[1] : text[0]);

/**
 * Exercises from real work: a job profile's deliverables, their parts and its main tasks
 * (ENISA ECSF), each turned into a practical lesson that practises the know-how it needs.
 */
export function WorkPage() {
  const { tenantId, userId } = useOrg();
  const author = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.author'));
  if (!author) return <NotFound />;
  return <Work />;
}

function Work() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const [params, setParams] = useSearchParams();
  const target = useRuntimeState((r) => profileOfArea(targetOf(r.state, tenantId, userId) ?? ''));
  const profile: EcsfProfile =
    profileOfArea(params.get('profile') ?? '') ??
    WORK_PROFILES.find((p) => p === params.get('profile')) ??
    target ??
    'responder';
  const [chosen, setChosen] = useState<WorkRef>();
  const piece = chosen && chosen.profile === profile ? workPiece(chosen) : undefined;
  const work = ECSF_WORK[profile];
  const choose = (ref: WorkRef) => {
    setChosen(ref);
    requestAnimationFrame(() =>
      document.getElementById('work-lesson')?.scrollIntoView?.({ block: 'start' }),
    );
  };
  const isChosen = (ref: WorkRef) =>
    !!chosen &&
    chosen.kind === ref.kind &&
    chosen.index === ref.index &&
    (chosen.kind === 'task' || ref.kind === 'task' || chosen.part === ref.part);

  return (
    <section className="stack">
      <p>
        <Link to="/catalog/gaps">← {t('gaps.link')}</Link>
      </p>
      <h1>{t('work.title')}</h1>
      <p className="lead">{t('work.intro')}</p>
      <label>
        {t('work.profile')}
        <select
          value={profile}
          onChange={(e) => {
            setParams({ profile: e.target.value }, { replace: true });
            setChosen(undefined);
          }}
        >
          {WORK_PROFILES.map((p) => (
            <option key={p} value={p}>
              {say(profileTitle(p), locale)}
            </option>
          ))}
        </select>
      </label>

      {piece && <NewLesson key={JSON.stringify(piece.ref)} piece={piece} />}

      <h2>{t('work.deliverables')}</h2>
      <div className="work-grid">
        {work.deliverables.map((deliverable, index) => {
          const whole: WorkRef = { kind: 'deliverable', profile, index };
          return (
            <article key={index} className="card stack work-card">
              <h3>{say(deliverable.title, locale)}</h3>
              <p className="muted">{say(deliverable.description, locale)}</p>
              <ul className="plain work-choices">
                <li>
                  <button
                    type="button"
                    className="secondary"
                    aria-pressed={isChosen(whole)}
                    onClick={() => choose(whole)}
                    aria-label={t('work.useWhole', { item: say(deliverable.title, locale) })}
                  >
                    {t('work.whole')}
                  </button>
                </li>
                {deliverable.parts.map((part, j) => {
                  const ref: WorkRef = { kind: 'deliverable', profile, index, part: j };
                  return (
                    <li key={j}>
                      <button
                        type="button"
                        className="secondary"
                        aria-pressed={isChosen(ref)}
                        onClick={() => choose(ref)}
                      >
                        {say(part, locale)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
      </div>

      <h2>{t('work.tasks')}</h2>
      <ul className="plain work-tasks">
        {work.tasks.map((task, index) => {
          const ref: WorkRef = { kind: 'task', profile, index };
          return (
            <li key={index}>
              <button
                type="button"
                className="link"
                aria-pressed={isChosen(ref)}
                onClick={() => choose(ref)}
              >
                {say(task, locale)}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="hint">{t('work.source')}</p>
    </section>
  );
}

function NewLesson({ piece }: { piece: WorkPiece }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const framework = useFramework();
  const loc = useLocalized();
  const coverage = useRuntimeState((r) => contentCoverage(r.state, tenantId));
  const courses = useRuntimeState((r) =>
    Object.values(catalogOf(r.state).courses)
      .filter(
        (x) =>
          x.tenant === tenantId && !x.archived && canEditCourse(r.state, tenantId, userId, x.id),
      )
      .sort((a, b) => a.title.localeCompare(b.title, locale)),
  );
  const runtime = useRuntime();
  const all = Object.values(framework.competencies);
  const candidates = knowHowOf(all, piece.ref.profile).sort((a, b) =>
    loc.name(a).localeCompare(loc.name(b), locale),
  );
  const [skills, setSkills] = useState(() => skillsForWork(all, piece).map((s) => s.id));
  const profileName = say(profileTitle(piece.ref.profile), locale);
  const deliverableName = piece.deliverable && say(piece.deliverable.title, locale);
  const own = say(piece.title, locale);
  const [title, setTitle] = useState(
    piece.ref.kind === 'deliverable' && piece.ref.part !== undefined
      ? t('work.partTitle', { part: own, deliverable: deliverableName ?? '' })
      : own,
  );
  const [course, setCourse] = useState(NEW_COURSE);

  const reach = (s: Competency) =>
    coverage.get(s.id)?.courses.length ? (coverage.get(s.id)?.reach ?? 0) : 0;
  /** The level the lesson aims at: the first one no course teaches yet. */
  const nextLevel = (s: Competency) => Math.min(s.levels, reach(s) + 1);
  const stepName = (s: Competency, level: number) => {
    const step = stepOf(framework, s, level);
    return step ? localizedStep(step, s, locale).name : '';
  };
  const chosenSkills = candidates.filter((s) => skills.includes(s.id));

  const brief = () => {
    const lines: string[] = [t('work.brief.from', { profile: profileName }), ''];
    lines.push(
      `### ${t(piece.ref.kind === 'task' ? 'work.brief.do' : 'work.brief.produce')}`,
      '',
      piece.ref.kind === 'deliverable' && piece.ref.part !== undefined
        ? t('work.partTitle', { part: own, deliverable: deliverableName ?? '' })
        : own,
      '',
    );
    if (piece.deliverable) lines.push(`> ${say(piece.deliverable.description, locale)}`, '');
    if (piece.ref.kind === 'deliverable') {
      const parts =
        piece.ref.part === undefined
          ? piece.deliverable!.parts
          : [piece.deliverable!.parts[piece.ref.part]!];
      lines.push(`### ${t('work.brief.expected')}`, '');
      for (const p of parts) lines.push(`- ${say(p, locale)}`);
      lines.push('');
    } else {
      const feeds = ECSF_WORK[piece.ref.profile].deliverables.map((x) => say(x.title, locale));
      lines.push(`### ${t('work.brief.feeds')}`, '');
      for (const f of feeds) lines.push(`- ${f}`);
      lines.push('');
    }
    if (chosenSkills.length) {
      lines.push(`### ${t('work.brief.skills')}`, '');
      for (const s of chosenSkills) {
        const level = nextLevel(s);
        const step = stepName(s, level);
        lines.push(
          `- ${loc.name(s)}: ${t('work.brief.level', { level, levels: s.levels })}${step ? ` (${step})` : ''}`,
        );
      }
      lines.push('');
    }
    lines.push(`### ${t('work.brief.handIn')}`, '', t('work.brief.handInText'));
    return lines.join('\n');
  };

  const create = useAction(async (courseId: string, lessonId: string) => {
    if (!course) {
      await dispatch(
        c.createCourse(userId, tenantId, courseId, {
          title: t('work.courseTitle', { profile: profileName }),
          language: locale,
        }),
      );
    }
    await dispatch(c.createLesson(userId, tenantId, courseId, lessonId, title.trim()));
    await dispatch(
      c.updateLesson(userId, tenantId, lessonId, {
        title: title.trim(),
        blocks: [{ id: newId('block'), type: 'text', markdown: brief() }],
      }),
    );
    const already = new Set(
      course
        ? alignmentsFor(runtime.state, tenantId, { kind: 'course', id: course }).map(
            (x) => x.competency,
          )
        : [],
    );
    for (const s of chosenSkills) {
      if (already.has(s.id)) continue;
      await dispatch(
        d.align(userId, tenantId, { kind: 'course', id: courseId }, s.id, {
          level: nextLevel(s),
          points: WORK_POINTS,
        }),
      );
    }
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const courseId = course || newId('course');
    const lessonId = newId('lesson');
    void create.run(courseId, lessonId).then((ok) => {
      if (ok) void navigate(`/courses/${courseId}/lessons/${lessonId}/edit`);
    });
  };

  return (
    <form
      id="work-lesson"
      className="card stack"
      aria-labelledby="work-lesson-title"
      onSubmit={submit}
    >
      <h2 id="work-lesson-title">{t('work.newLesson')}</h2>
      <p>
        <strong>{piece.ref.kind === 'task' ? t('work.task') : t('work.deliverable')}</strong>{' '}
        {deliverableName && piece.ref.kind === 'deliverable' && piece.ref.part !== undefined
          ? t('work.partTitle', { part: own, deliverable: deliverableName })
          : own}
      </p>
      <fieldset>
        <legend>{t('work.skills')}</legend>
        {candidates.length === 0 ? (
          <p className="hint">
            {t('work.noSkills')} <Link to="/competencies/manage">{t('skills.manage')}</Link>
          </p>
        ) : (
          <ul className="plain work-skills">
            {candidates.map((s) => {
              const r = reach(s);
              return (
                <li key={s.id}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={skills.includes(s.id)}
                      onChange={(e) =>
                        setSkills((x) =>
                          e.target.checked ? [...x, s.id] : x.filter((y) => y !== s.id),
                        )
                      }
                    />
                    <span>
                      {loc.name(s)}{' '}
                      <span className={r ? 'tag' : 'tag tag--warn'}>
                        {r ? t('gaps.reach', { level: r, levels: s.levels }) : t('picker.noCourse')}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <p className="hint">{t('work.skillsHint')}</p>
      </fieldset>
      <label>
        {t('work.lessonTitle')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      </label>
      <label>
        {t('work.addTo')}
        <select value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value={NEW_COURSE}>
            {t('work.newCourse', { title: t('work.courseTitle', { profile: profileName }) })}
          </option>
          {courses.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={create.pending || !title.trim()}>
        {t('work.create')}
      </button>
      <ErrorText error={create.error} />
    </form>
  );
}
