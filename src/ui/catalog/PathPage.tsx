import { LOCALES } from '@/core';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { canAccess } from '@/modules/access';
import {
  canSeeCourse,
  canSeePath,
  catalogDrafts as c,
  catalogOf,
  pathOf,
  PATH_ORDERS,
  STEP_KINDS,
  type LearningPath,
  type PathOrder,
  type PathSection,
  type StepKind,
} from '@/modules/catalog';
import { holds, recognitionDrafts, tenantRecognition, type Badge } from '@/modules/recognition';
import { can } from '@/modules/tenancy';
import { SharingPanel } from '../access/SharingPanel';
import { AlignmentPanel } from '../competency/AlignmentPanel';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { BadgeIcon } from '../recognition/BadgeIcon';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LanguageSelect } from '../translate/LanguageSelect';
import { TranslationNotice } from '../translate/TranslationNotice';
import { useReading } from '../translate/useReading';
import { duration } from '../time/period';
import { pathProgressOf, type StepView } from './pathProgress';

/** The badge whose only criterion is completing this path. */
function completionBadge(badges: Record<string, Badge>, path: string): Badge | undefined {
  return Object.values(badges).find(
    (b) =>
      !b.archived &&
      b.criteria &&
      'kind' in b.criteria &&
      b.criteria.kind === 'completed' &&
      b.criteria.ref === path,
  );
}

export function PathPage() {
  const { t, tn, locale } = useI18n();
  const { pathId = '' } = useParams();
  const { tenantId, userId, dispatch } = useOrg();
  const [now] = useState(() => Date.now());
  const reading = useReading(pathId, (state) =>
    canAccess(state, tenantId, userId, { kind: 'path', id: pathId }, 'edit'),
  );
  const { langOf } = reading;
  const view = useRuntimeState((r) => {
    if (!canSeePath(r.state, tenantId, userId, pathId)) return undefined;
    // The form and the badge work on the original: only what is read is translated
    const original = pathOf(r.state, tenantId, pathId)!;
    const path = pathOf(reading.state, tenantId, pathId)!;
    const badge = completionBadge(tenantRecognition(r.state, tenantId).badges, path.id);
    return {
      path,
      original,
      editable: canAccess(r.state, tenantId, userId, { kind: 'path', id: pathId }, 'edit'),
      manager: can(r.state, tenantId, userId, 'recognition.manage'),
      progress: pathProgressOf(reading.state, tenantId, userId, path, now),
      badge,
      earned: !!badge && holds(r.state, tenantId, userId, badge.id),
    };
  });
  const action = useAction(dispatch);
  if (!view) return <NotFound />;
  const { path, original, editable, manager, progress, badge, earned } = view;
  const { next } = progress;

  return (
    <section className="stack">
      <p>
        <Link to="/catalog">← {t('catalog.title')}</Link>
      </p>
      <h1 lang={langOf(path, 'title')}>{path.title}</h1>
      {path.summary && (
        <p className="lead" lang={langOf(path, 'summary')}>
          {path.summary}
        </p>
      )}
      <TranslationNotice reading={reading} items={[path.id]} />
      {editable && (
        <p className="inline">
          <Link className="button secondary" to={`/paths/${path.id}/translate`}>
            {t('translate.link')}
          </Link>
          <Link className="button secondary" to={`/certificates/new?path=${path.id}`}>
            {t('certs.prepare')}
          </Link>
        </p>
      )}
      <section className="card stack path-progress" aria-label={t('paths.yourProgress')}>
        <p>
          <progress max={Math.max(progress.total, 1)} value={progress.done} aria-hidden="true" />{' '}
          {tn('paths.required', progress.total, { done: progress.done })}
          {progress.completed ? (
            <span className="tag">{t('catalog.completed')}</span>
          ) : (
            progress.minutesLeft > 0 && (
              <span className="hint">
                {' · '}
                {t('paths.timeLeft', { time: duration(progress.minutesLeft) })}
              </span>
            )
          )}
        </p>
        {next && (
          <p>
            <Link className="button" to={next.to}>
              {t('paths.continue', { step: next.title })}
            </Link>
          </p>
        )}
        {path.order === 'sequential' && <p className="hint">{t('paths.inOrder')}</p>}
        {badge && (
          <p className="inline">
            <BadgeIcon badge={badge} earned={earned} />
            {earned
              ? t('paths.badgeEarned', { badge: badge.name })
              : t('paths.badgeToEarn', { badge: badge.name })}
          </p>
        )}
      </section>
      {path.sections.map((section, i) => (
        <section key={section.id} className="stack" aria-labelledby={`section-${section.id}`}>
          <h2 id={`section-${section.id}`}>{section.title || t('paths.sectionN', { n: i + 1 })}</h2>
          <ol className="lessons path-steps">
            {progress.steps
              .filter((s) => s.section === section.id)
              .map((s) => (
                <StepItem key={s.index} view={s} locale={locale} />
              ))}
          </ol>
        </section>
      ))}
      {editable && (
        <>
          <PathForm key={JSON.stringify(original)} path={original} />
          {!badge && manager && (
            <div className="card inline">
              <span>{t('paths.noBadge')}</span>
              <button
                type="button"
                className="secondary"
                disabled={action.pending}
                onClick={() =>
                  void action.run(
                    recognitionDrafts.saveBadge(userId, tenantId, newId('badge'), {
                      name: original.title,
                      description: t('paths.badgeDescription', { path: original.title }),
                      icon: '🧭',
                      color: '#2f6f4f',
                      audience: 'everyone',
                      criteria: { kind: 'completed', ref: path.id },
                    }),
                  )
                }
              >
                {t('paths.createBadge')}
              </button>
            </div>
          )}
          <div className="card inline">
            <span>{path.published ? t('editor.published') : t('editor.unpublished')}</span>
            <button
              type="button"
              onClick={() =>
                void action.run(
                  path.published
                    ? c.unpublishPath(userId, tenantId, path.id)
                    : c.publishPath(userId, tenantId, path.id),
                )
              }
            >
              {path.published ? t('editor.unpublish') : t('editor.publish')}
            </button>
            <ErrorText error={action.error} />
          </div>
          <AlignmentPanel target={{ kind: 'path', id: path.id }} />
          <SharingPanel resource={{ kind: 'path', id: path.id }} />
        </>
      )}
    </section>
  );
}

function StepItem({ view: s, locale }: { view: StepView; locale: string }) {
  const { t } = useI18n();
  const open = s.visible && !s.locked;
  return (
    <li className={s.done ? 'is-done' : s.locked ? 'is-locked' : undefined}>
      <span className="tag">{t(`paths.kind.${s.step.kind}`)}</span>{' '}
      {open ? <Link to={s.to}>{s.title}</Link> : <span>{s.title}</span>}
      {s.step.optional && <span className="hint"> · {t('paths.optional')}</span>}
      {s.session && (
        <span className="hint">
          {' · '}
          {t('paths.nextSession', {
            date: new Date(s.session.start).toLocaleString(locale, {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
          })}
        </span>
      )}
      {s.done && <span className="tag">{t('catalog.completed')}</span>}
      {s.locked && <span className="hint"> · {t('paths.locked')}</span>}
      {!s.visible && !s.locked && <span className="hint"> · {t('paths.notShared')}</span>}
    </li>
  );
}

interface Choice {
  ref: string;
  label: string;
}

function PathForm({ path }: { path: LearningPath }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const choices = useRuntimeState((r): Record<StepKind, Choice[]> => {
    const cat = catalogOf(r.state);
    const courses = Object.values(cat.courses)
      .filter((x) => x.tenant === tenantId && canSeeCourse(r.state, tenantId, userId, x.id))
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((x) => ({ ref: x.id, label: x.title }));
    const labs = Object.values(cat.exercises)
      .filter((x) => x.tenant === tenantId && x.kind === 'lab')
      .flatMap((x) => {
        const course = cat.courses[cat.lessons[x.lesson]?.course ?? ''];
        return course && canSeeCourse(r.state, tenantId, userId, course.id)
          ? [{ ref: x.id, label: `${course.title} › ${x.title}` }]
          : [];
      })
      .sort((a, b) => a.label.localeCompare(b.label));
    return { course: courses, lab: labs, session: courses };
  });
  const [title, setTitle] = useState(path.title);
  const [summary, setSummary] = useState(path.summary);
  const [language, setLanguage] = useState(path.language);
  const [order, setOrder] = useState<PathOrder>(path.order);
  const [sections, setSections] = useState<PathSection[]>(path.sections);
  const save = useAction(() =>
    dispatch(
      c.updatePath(userId, tenantId, path.id, {
        title,
        summary,
        sections,
        order,
        ...(language ? { language } : {}),
      }),
    ),
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  const labelOf = (kind: StepKind, ref: string) =>
    choices[kind].find((x) => x.ref === ref)?.label ?? ref;
  const edit = (i: number, change: (s: PathSection) => PathSection) =>
    setSections((all) => all.map((s, j) => (j === i ? change(s) : s)));

  return (
    <form className="card stack" onSubmit={submit} aria-label={t('common.edit')}>
      <label>
        {t('common.title')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <label>
        {t('common.summary')}
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={2}
          maxLength={1000}
        />
      </label>
      <LanguageSelect
        label={t('translate.writtenIn')}
        value={language}
        options={LOCALES}
        onChange={setLanguage}
      />
      <label>
        {t('paths.order')}
        <select value={order} onChange={(e) => setOrder(e.target.value as PathOrder)}>
          {PATH_ORDERS.map((o) => (
            <option key={o} value={o}>
              {t(`paths.order.${o}`)}
            </option>
          ))}
        </select>
      </label>
      {sections.map((section, i) => (
        <fieldset key={section.id} className="stack">
          <legend>{t('paths.sectionN', { n: i + 1 })}</legend>
          <label>
            {t('paths.sectionTitle')}
            <input
              value={section.title}
              maxLength={120}
              onChange={(e) => edit(i, (s) => ({ ...s, title: e.target.value }))}
            />
          </label>
          <ol className="path-edit">
            {section.steps.map((step, j) => {
              const label = labelOf(step.kind, step.ref);
              const move = (to: number) =>
                edit(i, (s) => {
                  const steps = [...s.steps];
                  const [moved] = steps.splice(j, 1);
                  steps.splice(to, 0, moved!);
                  return { ...s, steps };
                });
              return (
                <li key={`${step.kind}:${step.ref}:${j}`} className="inline">
                  <span className="tag">{t(`paths.kind.${step.kind}`)}</span>
                  <span>{label}</span>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!!step.optional || step.kind === 'session'}
                      disabled={step.kind === 'session'}
                      onChange={(e) =>
                        edit(i, (s) => ({
                          ...s,
                          steps: s.steps.map((x, k) =>
                            k === j ? { ...x, optional: e.target.checked } : x,
                          ),
                        }))
                      }
                    />
                    {t('paths.optional')}
                  </label>
                  <button
                    type="button"
                    className="secondary"
                    disabled={j === 0}
                    aria-label={t('paths.moveUp', { step: label })}
                    onClick={() => move(j - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={j === section.steps.length - 1}
                    aria-label={t('paths.moveDown', { step: label })}
                    onClick={() => move(j + 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={t('paths.removeStep', { step: label })}
                    onClick={() =>
                      edit(i, (s) => ({ ...s, steps: s.steps.filter((_, k) => k !== j) }))
                    }
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ol>
          <AddStep
            n={i + 1}
            choices={choices}
            onAdd={(kind, ref) =>
              edit(i, (s) => ({
                ...s,
                steps: [
                  ...s.steps,
                  { kind, ref, ...(kind === 'session' ? { optional: true } : {}) },
                ],
              }))
            }
          />
          {sections.length > 1 && (
            <button
              type="button"
              className="secondary"
              onClick={() => setSections((all) => all.filter((_, j) => j !== i))}
            >
              {t('paths.removeSection', { n: i + 1 })}
            </button>
          )}
        </fieldset>
      ))}
      <p className="hint">{t('paths.sessionsHint')}</p>
      <div className="inline">
        <button
          type="button"
          className="secondary"
          onClick={() =>
            setSections((all) => [...all, { id: newId('section', 8), title: '', steps: [] }])
          }
        >
          {t('paths.addSection')}
        </button>
        <button type="submit" disabled={save.pending}>
          {t('common.save')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function AddStep({
  n,
  choices,
  onAdd,
}: {
  n: number;
  choices: Record<StepKind, Choice[]>;
  onAdd: (kind: StepKind, ref: string) => void;
}) {
  const { t } = useI18n();
  const [kind, setKind] = useState<StepKind>('course');
  const [ref, setRef] = useState('');
  const options = choices[kind];
  const chosen = options.some((x) => x.ref === ref) ? ref : (options[0]?.ref ?? '');
  return (
    <div className="inline">
      <label>
        {t('paths.stepKind', { n })}
        <select value={kind} onChange={(e) => setKind(e.target.value as StepKind)}>
          {STEP_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`paths.kind.${k}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('paths.stepRef', { n })}
        <select value={chosen} onChange={(e) => setRef(e.target.value)} disabled={!options.length}>
          {options.map((x) => (
            <option key={x.ref} value={x.ref}>
              {x.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="secondary"
        disabled={!chosen}
        onClick={() => onAdd(kind, chosen)}
      >
        {t('paths.addStep', { n })}
      </button>
    </div>
  );
}
