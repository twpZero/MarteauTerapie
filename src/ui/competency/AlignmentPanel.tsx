import { useState, type FormEvent } from 'react';
import type { ObjectRef } from '@/core';
import { alignmentsFor, competencyDrafts as d } from '@/modules/competency';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useFramework, useLocalized } from './common';
import { SkillPicker } from './SkillPicker';

/** Competencies granted when a learner finishes this course, lesson, exercise or path. */
export function AlignmentPanel({ target }: { target: ObjectRef }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const framework = useFramework();
  const aligned = useRuntimeState((r) => alignmentsFor(r.state, tenantId, target));
  const any = Object.values(framework.competencies).some((c) => !c.archived);
  const localized = useLocalized();
  const [competency, setCompetency] = useState('');
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(10);
  const action = useAction(dispatch);
  if (!any) return null;
  const max = framework.competencies[competency]?.levels ?? 10;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(d.align(userId, tenantId, target, competency, { level, points }))
      .then((ok) => ok && setCompetency(''));
  };
  const titleId = `align-${target.kind}-${target.id}`;
  return (
    <section className="card stack" aria-labelledby={titleId}>
      <h2 id={titleId}>{t('align.title')}</h2>
      <p className="muted">{t('align.intro')}</p>
      {aligned.length === 0 ? (
        <p className="muted">{t('align.none')}</p>
      ) : (
        <ul className="plain">
          {aligned.map((a) => {
            const name = localized.name(framework.competencies[a.competency], a.competency);
            return (
              <li key={a.id} className="row">
                <span>
                  {name}{' '}
                  <span className="muted">
                    ({t('align.item', { level: a.level, points: a.points })})
                  </span>
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void action.run(d.unalign(userId, tenantId, target, a.competency))}
                  aria-label={`${t('common.delete')}: ${name}`}
                >
                  {t('common.delete')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {competency ? (
        <form
          className="inline"
          onSubmit={submit}
          aria-label={t('align.grant', {
            name: localized.name(framework.competencies[competency], competency),
          })}
        >
          <strong>{localized.name(framework.competencies[competency], competency)}</strong>
          <label>
            {t('align.level')}
            <input
              type="number"
              min={0}
              max={max}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
          </label>
          <label>
            {t('align.points')}
            <input
              type="number"
              min={0}
              max={1000}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
            />
          </label>
          <button type="submit" disabled={action.pending}>
            {t('align.add')}
          </button>
          <button type="button" className="secondary" onClick={() => setCompetency('')}>
            {t('align.other')}
          </button>
        </form>
      ) : (
        <SkillPicker
          chosen={aligned.map((a) => a.competency)}
          onPick={setCompetency}
          searchLabel={t('align.search')}
        />
      )}
      <ErrorText error={action.error} />
    </section>
  );
}
