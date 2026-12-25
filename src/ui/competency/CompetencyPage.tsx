import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ObjectRef } from '@/core';
import { catalogOf, courseOf, exerciseOf, lessonOf } from '@/modules/catalog';
import { sessionOf } from '@/modules/classroom';
import {
  competencyDrafts as d,
  foundationsOf,
  levelInfo,
  localizedStep,
  standingOf,
  stepOf,
  type Competency,
  type Evidence,
  type LevelGuide,
  type MappingRef,
} from '@/modules/competency';
import { can } from '@/modules/tenancy';
import { RequirementList } from '../requirements/RequirementList';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useRatingLabel } from '../assessment/ratingLabel';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { LevelPips, useFramework, useLocalized } from './common';

export function CompetencyPage() {
  const { competencyId = '' } = useParams();
  const framework = useFramework();
  const competency = framework.competencies[competencyId];
  if (!competency) return <NotFound />;
  return <Details competency={competency} />;
}

/** What each level means, when the competency has a scale, with the learner's place on it. */
function LevelScale({ competency: c, level }: { competency: Competency; level: number }) {
  const { t, locale } = useI18n();
  const framework = useFramework();
  const steps = Array.from({ length: c.levels }, (_, i) => stepOf(framework, c, i + 1));
  if (steps.some((s) => !s)) return null;
  return (
    <section className="stack" aria-labelledby="scale-title">
      <h2 id="scale-title">{t('scale.title')}</h2>
      {steps.some((s) => s!.hours) && <p className="hint">{t('scale.hoursNote')}</p>}
      <ol className="plain scale">
        {steps.map((step, i) => {
          const n = i + 1;
          const s = localizedStep(step!, c, locale, n);
          return (
            <li
              key={n}
              className={`card stack-tight${n <= level ? ' reached' : ''}`}
              aria-current={n === level ? 'step' : undefined}
            >
              <p className="row">
                <strong>{t('scale.level', { level: n, name: s.name })}</strong>
                {n === level && <span className="tag">{t('scale.yours')}</span>}
                {n === level + 1 && <span className="tag muted-tag">{t('scale.next')}</span>}
              </p>
              <p className="muted">
                {[
                  s.stage,
                  s.reference,
                  s.hours &&
                    t(s.orMore ? 'scale.hoursMore' : 'scale.hours', {
                      hours: new Intl.NumberFormat(locale).format(s.hours),
                    }),
                  t('scale.from', { points: c.thresholds[i] ?? 0 }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p>{s.sentence}</p>
              {s.guide && <GuideSheet guide={s.guide} level={n} />}
              {s.training && (
                <p className="hint">{t('scale.training', { training: s.training })}</p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** How to get to a level, as a Training Within Industry breakdown sheet. */
function GuideSheet({ guide, level }: { guide: LevelGuide; level: number }) {
  const { t } = useI18n();
  return (
    <details className="guide-sheet">
      <summary>{t('guide.summary', { level })}</summary>
      <dl>
        <dt>{t('guide.step')}</dt>
        <dd>{guide.step}</dd>
        <dt>{t('guide.keyPoints')}</dt>
        <dd>
          <ul>
            {guide.keyPoints.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </dd>
        <dt>{t('guide.why')}</dt>
        <dd>{guide.why}</dd>
        <dt>{t('guide.evidence')}</dt>
        <dd>{guide.evidence}</dd>
      </dl>
    </details>
  );
}

/** Where a learner goes to see some content, and its title. */
function useContent() {
  const { tenantId } = useOrg();
  return useReaderState((r) => (ref: ObjectRef): { title: string; to?: string } => {
    const s = r.state;
    if (ref.kind === 'course') {
      const c = courseOf(s, tenantId, ref.id);
      return { title: c?.title ?? ref.id, to: `/courses/${ref.id}` };
    }
    if (ref.kind === 'lesson') {
      const l = lessonOf(s, tenantId, ref.id);
      return {
        title: l?.title ?? ref.id,
        ...(l && { to: `/courses/${l.course}/lessons/${l.id}` }),
      };
    }
    if (ref.kind === 'exercise') {
      const x = exerciseOf(s, tenantId, ref.id);
      const l = x && lessonOf(s, tenantId, x.lesson);
      return {
        title: x?.title ?? ref.id,
        ...(l && { to: `/courses/${l.course}/lessons/${l.id}` }),
      };
    }
    if (ref.kind === 'session') {
      const session = sessionOf(s, tenantId, ref.id);
      return { title: session?.title ?? ref.id, to: `/sessions/${ref.id}` };
    }
    const p = catalogOf(s).paths[ref.id];
    return { title: p?.title ?? ref.id, to: `/paths/${ref.id}` };
  });
}

function Details({ competency: c }: { competency: Competency }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const framework = useFramework();
  const { name, label, describe } = useLocalized();
  const info = useRuntimeState((r) => levelInfo(r.state, tenantId, userId, c.id));
  const evidence = useRuntimeState((r) => standingOf(r.state, tenantId, userId, c.id).evidence);
  const reviewer = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.review'));
  const content = useContent();
  const parent = c.parent ? framework.competencies[c.parent] : undefined;
  const children = Object.values(framework.competencies).filter(
    (x) => x.parent === c.id && !x.archived,
  );
  const buildsOn = (c.buildsOn ?? []).flatMap((id) => framework.competencies[id] ?? []);
  const leadsTo = Object.values(framework.competencies).filter(
    (x) => x.buildsOn?.includes(c.id) && !x.archived,
  );
  // Foundations not started yet, while this one isn't either: what to learn first.
  const first = useRuntimeState((r) =>
    foundationsOf(c).filter(
      (id) => framework.competencies[id] && levelInfo(r.state, tenantId, userId, id).level === 0,
    ),
  );
  const aligned = Object.values(framework.alignments).filter((a) => a.competency === c.id);
  const refName = (ref: MappingRef) =>
    ref.kind === 'value'
      ? label(framework.values[ref.id], ref.id)
      : name(framework.competencies[ref.id], ref.id);
  const links = Object.values(framework.mappings).filter(
    (m) =>
      (m.from.kind === 'competency' && m.from.id === c.id) ||
      (m.to.kind === 'competency' && m.to.id === c.id) ||
      (m.from.kind === 'value' && c.tags.includes(m.from.id)) ||
      (m.to.kind === 'value' && c.tags.includes(m.to.id)),
  );
  const source = c.source ? framework.frameworks[c.source] : undefined;

  return (
    <section className="stack">
      <p>
        <Link to="/competencies">← {t('skills.title')}</Link>
      </p>
      <h1>{name(c)}</h1>
      {c.archived && <p className="tag muted-tag">{t('skills.archived')}</p>}
      {describe(c) && <p className="lead">{describe(c)}</p>}
      <div className="card stack">
        <p className="inline">
          <LevelPips level={info.level} levels={c.levels} />
          <span>{t('skills.level', { level: info.level, levels: c.levels })}</span>
          <span className="muted">
            {t('skills.points', { points: info.points })} ·{' '}
            {info.nextAt !== undefined
              ? t('skills.nextAt', { points: info.nextAt })
              : t('skills.maxed')}
          </span>
        </p>
        {info.locked && <RequirementList missing={info.missing} />}
        {!info.locked && info.level === 0 && first.length > 0 && (
          <p className="hint">
            {t('skills.first')}{' '}
            {first.map((id, i) => (
              <span key={id}>
                {i > 0 && ', '}
                <Link to={`/competencies/${id}`}>{name(framework.competencies[id])}</Link>
              </span>
            ))}
          </p>
        )}
      </div>
      <LevelScale competency={c} level={info.level} />

      <dl className="facts">
        {parent && (
          <>
            <dt>{t('skills.parent')}</dt>
            <dd>
              <Link to={`/competencies/${parent.id}`}>{name(parent)}</Link>
            </dd>
          </>
        )}
        {children.length > 0 && (
          <>
            <dt>{t('skills.children')}</dt>
            <dd>
              {children.map((x, i) => (
                <span key={x.id}>
                  {i > 0 && ', '}
                  <Link to={`/competencies/${x.id}`}>{name(x)}</Link>
                </span>
              ))}
            </dd>
          </>
        )}
        <LinkList title={t('skills.buildsOn')} items={buildsOn} />
        <LinkList title={t('skills.leadsTo')} items={leadsTo} />
        {c.tags.length > 0 && (
          <>
            <dt>{t('skills.tags')}</dt>
            <dd className="badges">
              {c.tags.map((tag) => {
                const v = framework.values[tag];
                const dim = v && framework.dimensions[v.dimension];
                return (
                  <span key={tag} className="tag" title={name(dim)}>
                    {label(v, tag)}
                  </span>
                );
              })}
            </dd>
          </>
        )}
        {links.length > 0 && (
          <>
            <dt>{t('skills.mappings')}</dt>
            <dd>
              <ul className="plain">
                {links.map((m) => (
                  <li key={m.id}>
                    {refName(m.from)} <em>{t(`skills.relation.${m.relation}`)}</em> {refName(m.to)}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {aligned.length > 0 && (
          <>
            <dt>{t('skills.aligned')}</dt>
            <dd>
              <ul className="plain">
                {aligned.map((a) => {
                  const item = content(a.target);
                  return (
                    <li key={a.id}>
                      {item.to ? <Link to={item.to}>{item.title}</Link> : item.title}{' '}
                      <span className="muted">
                        ({t('align.item', { level: a.level, points: a.points })})
                      </span>
                    </li>
                  );
                })}
              </ul>
            </dd>
          </>
        )}
      </dl>
      {source && (
        <p className="muted">
          {t('skills.source', { name: source.name })}
          {source.license && <> · {source.license}</>}
        </p>
      )}

      <section className="card stack" aria-labelledby="evidence-title">
        <h2 id="evidence-title">{t('skills.evidence')}</h2>
        {evidence.length === 0 ? (
          <p className="muted">{t('skills.noEvidence')}</p>
        ) : (
          <ul className="plain">
            {evidence.map((e) => (
              <EvidenceItem
                key={e.event}
                evidence={e}
                title={e.object && content(e.object).title}
              />
            ))}
          </ul>
        )}
      </section>
      {reviewer && !c.archived && <ReviewPanel competency={c} />}
    </section>
  );
}

function LinkList({ title, items }: { title: string; items: Competency[] }) {
  const { name } = useLocalized();
  if (items.length === 0) return null;
  return (
    <>
      <dt>{title}</dt>
      <dd>
        {items.map((x, i) => (
          <span key={x.id}>
            {i > 0 && ', '}
            <Link to={`/competencies/${x.id}`}>{name(x)}</Link>
          </span>
        ))}
      </dd>
    </>
  );
}

function EvidenceItem({ evidence: e, title }: { evidence: Evidence; title?: string }) {
  const { t } = useI18n();
  const name = useDisplayNames();
  const rating = useRatingLabel();
  const what =
    e.kind === 'revoke'
      ? t('skills.ev.revoke', { by: name(e.by) })
      : e.kind === 'points' && e.object?.kind === 'session'
        ? t('skills.ev.session', {
            rating: rating(e.rating ?? 0),
            by: name(e.by),
            session: title ?? e.object.id,
          })
        : e.kind === 'points'
          ? t('skills.ev.points')
          : e.source === 'rule' && title
            ? t('skills.ev.rule', { object: title })
            : t('skills.ev.grant', { by: name(e.by) });
  const amounts = [
    e.level ? `${t('skills.grantLevel')} ${e.level}` : '',
    e.points ? t('skills.points', { points: e.points }) : '',
  ].filter(Boolean);
  return (
    <li>
      <time dateTime={e.time}>{new Date(e.time).toLocaleDateString()}</time> · {what}
      {amounts.length > 0 && <span className="muted"> ({amounts.join(', ')})</span>}
      {e.note && <span className="muted"> · “{e.note}”</span>}
    </li>
  );
}

function ReviewPanel({ competency: c }: { competency: Competency }) {
  const { t } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'competencies.manage'));
  const learners = Object.keys(tenant.members).filter((id) => id !== userId);
  const [learner, setLearner] = useState(learners[0] ?? '');
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(0);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const action = useAction(dispatch);
  const after = (ok: boolean) => {
    setDone(ok);
    if (ok) setNote('');
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(
        d.grant(userId, tenantId, c.id, learner, {
          ...(level ? { level } : {}),
          ...(points ? { points } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        }),
      )
      .then(after);
  };
  if (learners.length === 0) return null;
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="review-title">
      <h2 id="review-title">{t('skills.review')}</h2>
      <div className="inline">
        <label>
          {t('skills.learner')}
          <select value={learner} onChange={(e) => setLearner(e.target.value)}>
            {learners.map((id) => (
              <option key={id} value={id}>
                {name(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('skills.grantLevel')}
          <input
            type="number"
            min={0}
            max={c.levels}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          />
        </label>
        <label>
          {t('skills.grantPoints')}
          <input
            type="number"
            min={0}
            max={1000}
            value={points}
            onChange={(e) => setPoints(Number(e.target.value))}
          />
        </label>
      </div>
      <label>
        {t('skills.note')}
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
      </label>
      <div className="inline">
        <button type="submit" disabled={action.pending || !learner}>
          {t('skills.grant')}
        </button>
        {manager && (
          <button
            type="button"
            className="secondary"
            disabled={action.pending || !learner}
            onClick={() =>
              void action.run(d.revoke(userId, tenantId, c.id, learner, note.trim())).then(after)
            }
          >
            {t('skills.revoke')}
          </button>
        )}
        {done && <span role="status">{t('skills.done')}</span>}
      </div>
      <ErrorText error={action.error} />
    </form>
  );
}
