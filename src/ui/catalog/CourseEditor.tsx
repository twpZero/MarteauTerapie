import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  canEditCourse,
  canSeeCourse,
  catalogDrafts as c,
  catalogOf,
  courseOf,
  lessonOf,
  type Course,
} from '@/modules/catalog';
import { SharingPanel } from '../access/SharingPanel';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import type { Requirement } from '@/core';
import { AlignmentPanel } from '../competency/AlignmentPanel';
import { SkillRequirementsField } from '../competency/SkillRequirementsField';
import { allOf, flatRequirements } from './requirements';

export function CourseEditor() {
  const { courseId = '' } = useParams();
  const { tenantId, userId } = useOrg();
  const course = useRuntimeState((r) =>
    canEditCourse(r.state, tenantId, userId, courseId)
      ? courseOf(r.state, tenantId, courseId)
      : undefined,
  );
  if (!course) return <NotFound />;
  return <Editor course={course} />;
}

function Editor({ course }: { course: Course }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const action = useAction(dispatch);
  return (
    <section className="stack">
      <p>
        <Link to={`/courses/${course.id}`}>← {t('common.preview')}</Link>
      </p>
      <h1>{t('editor.course')}</h1>
      <SettingsForm key={course.updatedAt} course={course} />
      <div className="card inline">
        <span>{course.published ? t('editor.published') : t('editor.unpublished')}</span>
        {course.published ? (
          <button
            type="button"
            className="secondary"
            onClick={() => void action.run(c.unpublishCourse(userId, tenantId, course.id))}
          >
            {t('editor.unpublish')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void action.run(c.publishCourse(userId, tenantId, course.id))}
          >
            {t('editor.publish')}
          </button>
        )}
        <button
          type="button"
          className="secondary"
          onClick={() =>
            void action
              .run(c.archiveCourse(userId, tenantId, course.id))
              .then((ok) => ok && navigate('/catalog'))
          }
        >
          {t('editor.archive')}
        </button>
        <ErrorText error={action.error} />
      </div>
      <Lessons course={course} />
      <AlignmentPanel target={{ kind: 'course', id: course.id }} />
      <SharingPanel resource={{ kind: 'course', id: course.id }} />
    </section>
  );
}

function SettingsForm({ course }: { course: Course }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const others = useRuntimeState((r) =>
    Object.values(catalogOf(r.state).courses).filter(
      (x) =>
        x.tenant === tenantId &&
        x.id !== course.id &&
        canSeeCourse(r.state, tenantId, userId, x.id),
    ),
  );
  const [title, setTitle] = useState(course.title);
  const [summary, setSummary] = useState(course.summary);
  const [sequential, setSequential] = useState(course.sequential);
  // Only flat "all of" prerequisites are edited here; richer rules are kept untouched.
  const flat = flatRequirements(course.requires);
  const [required, setRequired] = useState(
    (flat ?? []).filter((r) => r.kind === 'completed').map((r) => r.ref),
  );
  const [skills, setSkills] = useState<Requirement[]>(
    (flat ?? []).filter((r) => r.kind === 'competency'),
  );
  const save = useAction(() => {
    const kept = (flat ?? []).filter((r) => r.kind !== 'completed' && r.kind !== 'competency');
    const leaves = [...required.map((ref) => ({ kind: 'completed', ref })), ...skills, ...kept];
    return dispatch(
      c.updateCourse(userId, tenantId, course.id, {
        title,
        summary,
        sequential,
        ...(flat ? { requires: allOf(leaves) } : {}),
      }),
    );
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-label={t('editor.settings')}>
      <h2>{t('editor.settings')}</h2>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('common.summary')}
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          maxLength={1000}
          rows={3}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={sequential}
          onChange={(e) => setSequential(e.target.checked)}
        />
        {t('editor.sequential')}
      </label>
      {!flat && <p className="hint">{t('editor.complexRequires')}</p>}
      {flat && others.length > 0 && (
        <fieldset className="checks column">
          <legend>{t('editor.prerequisites')}</legend>
          {others.map((o) => (
            <label key={o.id} className="check">
              <input
                type="checkbox"
                checked={required.includes(o.id)}
                onChange={(e) =>
                  setRequired((r) =>
                    e.target.checked ? [...r, o.id] : r.filter((x) => x !== o.id),
                  )
                }
              />
              {o.title}
            </label>
          ))}
        </fieldset>
      )}
      {flat && (
        <SkillRequirementsField
          legend={t('editor.skillPrereqs')}
          value={skills}
          onChange={setSkills}
        />
      )}
      <button type="submit" disabled={save.pending}>
        {t('common.save')}
      </button>
      <ErrorText error={save.error} />
    </form>
  );
}

function Lessons({ course }: { course: Course }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const navigate = useNavigate();
  const lessons = useRuntimeState((r) =>
    course.lessons.map((id) => lessonOf(r.state, tenantId, id)!),
  );
  const [title, setTitle] = useState('');
  const action = useAction(dispatch);
  const add = useAction(async () => {
    const id = newId('lesson');
    await dispatch(c.createLesson(userId, tenantId, course.id, id, title));
    navigate(`/courses/${course.id}/lessons/${id}/edit`);
  });
  const move = (index: number, by: number) => {
    const order = [...course.lessons];
    const [item] = order.splice(index, 1);
    order.splice(index + by, 0, item!);
    void action.run(c.reorderLessons(userId, tenantId, course.id, order));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void add.run();
  };

  return (
    <section className="card stack" aria-labelledby="lessons-title">
      <h2 id="lessons-title">{t('course.lessons')}</h2>
      <ol className="plain">
        {lessons.map((l, i) => (
          <li key={l.id} className="row">
            <Link to={`/courses/${course.id}/lessons/${l.id}/edit`}>
              {i + 1}. {l.title}
            </Link>
            <span className="inline">
              <button
                type="button"
                className="secondary"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                aria-label={`${t('common.moveUp')}: ${l.title}`}
              >
                ↑
              </button>
              <button
                type="button"
                className="secondary"
                disabled={i === lessons.length - 1}
                onClick={() => move(i, 1)}
                aria-label={`${t('common.moveDown')}: ${l.title}`}
              >
                ↓
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => void action.run(c.removeLesson(userId, tenantId, l.id))}
                aria-label={`${t('common.delete')}: ${l.title}`}
              >
                {t('common.delete')}
              </button>
            </span>
          </li>
        ))}
      </ol>
      <form className="inline" onSubmit={submit}>
        <label>
          {t('editor.lessonTitle')}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={120}
          />
        </label>
        <button type="submit" disabled={add.pending}>
          {t('editor.addLesson')}
        </button>
      </form>
      <ErrorText error={action.error ?? add.error} />
    </section>
  );
}
