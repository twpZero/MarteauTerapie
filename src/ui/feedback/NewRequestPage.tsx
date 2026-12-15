import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { tenantOf as competenciesOf } from '@/modules/competency';
import { FEEDBACK_KINDS, feedbackDrafts as f, type FeedbackKind } from '@/modules/feedback';
import { groupsState } from '@/modules/groups';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);

export function NewRequestPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const options = useRuntimeState((r) => ({
    skills: Object.values(competenciesOf(r.state, tenantId).competencies)
      .filter((c) => !c.archived)
      .sort(byName),
    courses: Object.values(catalogOf(r.state).courses)
      .filter((c) => c.tenant === tenantId && c.owner === userId && !c.archived)
      .map((c) => ({ id: c.id, name: c.title }))
      .sort(byName),
    groups: Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived)
      .sort(byName),
  }));
  const people = Object.keys(tenant.members)
    .filter((id) => id !== userId)
    .sort((a, b) => name(a).localeCompare(name(b)));

  const [kind, setKind] = useState<FeedbackKind>('skill');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [competency, setCompetency] = useState('');
  const [course, setCourse] = useState('');
  const [link, setLink] = useState('');
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [criteria, setCriteria] = useState(t('fb.defaultCriterion'));

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  const save = useAction(async () => {
    if (!open && reviewers.length === 0 && groups.length === 0) throw new Error(t('fb.nobody'));
    const id = newId('feedback');
    await dispatch(
      f.open(userId, tenantId, id, {
        kind,
        title,
        message,
        ...(competency ? { competency } : {}),
        ...(course ? { course } : {}),
        ...(link.trim() ? { link: link.trim() } : {}),
        reviewers,
        groups,
        open,
        criteria: criteria
          .split('\n')
          .map((c) => c.trim())
          .filter(Boolean),
      }),
    );
    navigate(`/feedback/${id}`);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };

  return (
    <section className="stack">
      <p>
        <Link to="/feedback">← {t('fb.title')}</Link>
      </p>
      <h1>{t('fb.ask')}</h1>
      <form className="stack" onSubmit={submit} aria-label={t('fb.ask')}>
        <div className="inline">
          <label>
            {t('fb.kind')}
            <select value={kind} onChange={(e) => setKind(e.target.value as FeedbackKind)}>
              {FEEDBACK_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`fb.kind.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('fb.skill')}
            <select
              value={competency}
              onChange={(e) => setCompetency(e.target.value)}
              required={kind === 'skill'}
            >
              <option value="">{kind === 'skill' ? '' : t('fb.noSkill')}</option>
              {options.skills.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {kind === 'teaching' && options.courses.length > 0 && (
            <label>
              {t('fb.course')}
              <select value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="">{t('fb.noCourse')}</option>
                {options.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="hint">{t('fb.skillHint')}</p>
        <label>
          {t('common.title')}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={120}
          />
        </label>
        <label>
          {t('fb.message')}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={2000}
          />
        </label>
        <label>
          {t('fb.link')}
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://"
            maxLength={500}
          />
        </label>
        <label>
          {t('fb.criteria')}
          <textarea
            value={criteria}
            onChange={(e) => setCriteria(e.target.value)}
            rows={3}
            required
          />
        </label>
        <p className="hint">{t('fb.criteriaHint')}</p>
        <fieldset className="stack">
          <legend>{t('fb.who')}</legend>
          <label className="check">
            <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
            {t('fb.anyone')}
          </label>
          {people.length > 0 && (
            <div className="checks">
              {people.map((id) => (
                <label key={id} className="check">
                  <input
                    type="checkbox"
                    checked={reviewers.includes(id)}
                    onChange={() => setReviewers((l) => toggle(l, id))}
                  />
                  {name(id)}
                </label>
              ))}
            </div>
          )}
          {options.groups.length > 0 && (
            <div className="checks">
              {options.groups.map((g) => (
                <label key={g.id} className="check">
                  <input
                    type="checkbox"
                    checked={groups.includes(g.id)}
                    onChange={() => setGroups((l) => toggle(l, g.id))}
                  />
                  {t('fb.group', { name: g.name })}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <p>
          <button type="submit" disabled={save.pending}>
            {t('fb.send')}
          </button>
        </p>
        <ErrorText error={save.error} />
      </form>
    </section>
  );
}
