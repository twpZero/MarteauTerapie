import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LOCALES, type Locale } from '@/core';
import { canAccess } from '@/modules/access';
import {
  canEditCourse,
  catalogDrafts as c,
  countPassages,
  courseOf,
  itemsToTranslate,
  languagesOf,
  pathOf,
  translationOf,
  type Course,
  type LearningPath,
} from '@/modules/catalog';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { LanguageSelect } from './LanguageSelect';
import { PassageField } from './PassageField';
import { Suggestions } from './Suggestions';
import { TranslationFile } from './TranslationFile';
import type { Row } from './xliff';
import { translationEvents, type Draft, type Drafts } from './save';

/** Translates a course with its lessons and exercises, or a path, next to the original. */
export function TranslatePage({ kind }: { kind: 'course' | 'path' }) {
  const { courseId, pathId } = useParams();
  const id = courseId ?? pathId ?? '';
  const { tenantId, userId } = useOrg();
  const subject = useRuntimeState((r) => {
    if (kind === 'course') {
      return canEditCourse(r.state, tenantId, userId, id)
        ? courseOf(r.state, tenantId, id)
        : undefined;
    }
    return canAccess(r.state, tenantId, userId, { kind: 'path', id }, 'edit')
      ? pathOf(r.state, tenantId, id)
      : undefined;
  });
  if (!subject) return <NotFound />;
  return <Translate key={subject.id} kind={kind} subject={subject} />;
}

function Translate({ kind, subject }: { kind: 'course' | 'path'; subject: Course | LearningPath }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const targets = LOCALES.filter((l) => l !== subject.language);
  const [chosen, setChosen] = useState<Locale>();
  const target = chosen && targets.includes(chosen) ? chosen : targets[0]!;
  const [leftOnly, setLeftOnly] = useState(false);
  const rows = useRuntimeState((r): Row[] =>
    itemsToTranslate(r.state, subject.id).map((item) => ({
      item,
      passages: translationOf(r.state, item, target),
    })),
  );
  const action = useAction(dispatch);
  const base = kind === 'course' ? `/courses/${subject.id}` : `/paths/${subject.id}`;
  const ref = { kind, id: subject.id };

  const head = (
    <>
      <p>
        <Link to={base}>← {subject.title}</Link>
      </p>
      <header className="page-head">
        <h1>
          {subject.language
            ? t('translate.title', { language: t(`language.${target}`) })
            : t('translate.link')}
        </h1>
        <p className="lead">{t('translate.intro')}</p>
      </header>
    </>
  );
  if (!subject.language) {
    return (
      <section className="stack">
        {head}
        <OriginalLanguage kind={kind} subject={subject} />
      </section>
    );
  }

  const count = countPassages(rows.flatMap((x) => x.passages));
  const published = languagesOf(subject).includes(target);
  const language = t(`language.${target}`);
  // A lesson and its exercises are translated and saved together
  const groups: Row[][] = [];
  for (const row of rows) {
    if ('spec' in row.item) groups.at(-1)!.push(row);
    else groups.push([row]);
  }
  const firstLeft = groups.findIndex((g) => {
    const n = countPassages(g.flatMap((x) => x.passages));
    return n.done < n.total;
  });

  return (
    <section className="stack">
      {head}
      <div className="card stack">
        {targets.length > 1 && (
          <LanguageSelect
            label={t('translate.target')}
            value={target}
            options={targets}
            onChange={setChosen}
          />
        )}
        <p className="inline translate-count">
          <progress max={Math.max(count.total, 1)} value={count.done} aria-hidden="true" />
          <span>{t('translate.count', { done: count.done, total: count.total })}</span>
          <label className="check">
            <input
              type="checkbox"
              checked={leftOnly}
              onChange={(e) => setLeftOnly(e.target.checked)}
            />
            {t('translate.leftOnly')}
          </label>
        </p>
        <div className="inline">
          <button
            type="button"
            className={published ? 'secondary' : undefined}
            disabled={action.pending}
            onClick={() =>
              void action.run(
                published
                  ? c.unpublishTranslation(userId, tenantId, ref, target)
                  : c.publishTranslation(userId, tenantId, ref, target),
              )
            }
          >
            {published
              ? t('translate.unpublish', { language })
              : t('translate.publish', { language })}
          </button>
          <Link className="button secondary" to={`${base}?in=${target}`}>
            {t('common.preview')}
          </Link>
        </div>
        <p className="hint">{published ? t('translate.isPublished') : t('translate.isDraft')}</p>
        <ErrorText error={action.error} />
        <Suggestions
          key={target}
          id={subject.id}
          original={subject.language}
          target={target}
          missing={rows.flatMap((x) => x.passages).filter((p) => p.status === 'missing').length}
        />
        <TranslationFile
          key={`file-${target}`}
          id={subject.id}
          title={subject.title}
          original={subject.language}
          target={target}
          rows={rows}
        />
      </div>
      {groups.map((group, i) => (
        <Group
          key={group[0]!.item.id}
          rows={group}
          original={subject.language!}
          target={target}
          leftOnly={leftOnly}
          startOpen={i === Math.max(firstLeft, 0)}
        />
      ))}
    </section>
  );
}

/** Content from before translations doesn't say its language: ask once. */
function OriginalLanguage({
  kind,
  subject,
}: {
  kind: 'course' | 'path';
  subject: Course | LearningPath;
}) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [language, setLanguage] = useState<Locale>(locale);
  const save = useAction(() => {
    const info = { title: subject.title, summary: subject.summary, language };
    return dispatch(
      'sections' in subject
        ? c.updatePath(userId, tenantId, subject.id, {
            ...info,
            sections: subject.sections,
            order: subject.order,
          })
        : c.updateCourse(userId, tenantId, subject.id, info),
    );
  });
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        void save.run();
      }}
    >
      <p>{t(kind === 'course' ? 'translate.askCourse' : 'translate.askPath')}</p>
      <div className="inline">
        <LanguageSelect
          label={t('translate.writtenIn')}
          value={language}
          options={LOCALES}
          onChange={setLanguage}
        />
        <button type="submit" disabled={save.pending}>
          {t('translate.start')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function Group({
  rows,
  original,
  target,
  leftOnly,
  startOpen,
}: {
  rows: Row[];
  original: Locale;
  target: Locale;
  leftOnly: boolean;
  startOpen: boolean;
}) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [open, setOpen] = useState(startOpen);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [saved, setSaved] = useState(false);
  const head = rows[0]!.item;
  const isLesson = 'blocks' in head;
  const count = countPassages(rows.flatMap((x) => x.passages));
  const changes = Object.values(drafts).reduce((n, x) => n + Object.keys(x).length, 0);

  const save = useAction(async (toSave: Drafts) => {
    for (const draft of translationEvents(userId, tenantId, target, rows, toSave)) {
      await dispatch(draft);
    }
    // What was typed while saving stays
    setDrafts((all) =>
      Object.fromEntries(
        Object.entries(all).map(([id, texts]) => [
          id,
          Object.fromEntries(Object.entries(texts).filter(([k, v]) => toSave[id]?.[k] !== v)),
        ]),
      ),
    );
    setSaved(true);
  });
  const set = (id: string, key: string, draft: Draft | undefined) => {
    setSaved(false);
    setDrafts((all) => {
      const { [key]: _old, ...rest } = all[id] ?? {};
      return { ...all, [id]: draft ? { ...rest, [key]: draft } : rest };
    });
  };
  // Read them all, then accept them in one click; what is being edited isn't touched
  const toAccept: Drafts = Object.fromEntries(
    rows.map(({ item, passages }) => [
      item.id,
      Object.fromEntries(
        passages
          .filter((p) => p.status === 'suggested' && !drafts[item.id]?.[p.key])
          .map((p) => [p.key, { text: p.translation!.text }]),
      ),
    ]),
  );
  const suggested = Object.values(toAccept).reduce((n, x) => n + Object.keys(x).length, 0);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run(drafts);
  };

  const visible = rows
    .map((row) => ({
      ...row,
      passages: row.passages.filter(
        (p) => !leftOnly || p.status !== 'done' || drafts[row.item.id]?.[p.key],
      ),
    }))
    .filter((row) => row.passages.length > 0);
  if (visible.length === 0) return null;

  return (
    <details
      className="card translate-group"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <h2>{isLesson ? head.title : t('translate.about')}</h2>
        <span className={count.done === count.total ? 'tag ok-tag' : 'tag muted-tag'}>
          {t('translate.countShort', { done: count.done, total: count.total })}
        </span>
      </summary>
      {open && (
        <form
          className="stack"
          onSubmit={submit}
          aria-label={isLesson ? head.title : t('translate.about')}
        >
          {visible.map((row) => (
            <div key={row.item.id} className="stack">
              {'spec' in row.item && <h3>{t('translate.exercise', { title: row.item.title })}</h3>}
              {row.passages.map((p) => (
                <PassageField
                  key={p.key}
                  item={row.item}
                  passage={p}
                  original={original}
                  target={target}
                  draft={drafts[row.item.id]?.[p.key]}
                  onChange={(draft) => set(row.item.id, p.key, draft)}
                  onConfirm={() =>
                    void save.run({
                      [row.item.id]: { [p.key]: { text: p.translation!.text } },
                    })
                  }
                />
              ))}
            </div>
          ))}
          <div className="inline">
            <button type="submit" disabled={save.pending || changes === 0}>
              {isLesson ? t('editor.saveLesson') : t('common.save')}
            </button>
            {suggested > 1 && (
              <button
                type="button"
                className="secondary"
                disabled={save.pending}
                onClick={() => void save.run(toAccept)}
              >
                {t('suggest.acceptAll', { count: suggested })}
              </button>
            )}
            {saved && changes === 0 && <span role="status">{t('common.saved')}</span>}
          </div>
          <ErrorText error={save.error} />
        </form>
      )}
    </details>
  );
}
