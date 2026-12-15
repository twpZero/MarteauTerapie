import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { RequirementExpr } from '@/core';
import { tenantOf as competenciesOf } from '@/modules/competency';
import {
  AUDIENCES,
  recognitionDrafts as r,
  tenantRecognition,
  TRIGGERS,
  type Audience,
  type Badge,
  type CustomRule,
  type LevelStep,
  type Milestone,
  type RuleGrant,
  type Track,
  type Trigger,
} from '@/modules/recognition';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { RequirementBuilder } from '../requirements/RequirementBuilder';
import { useRequirementKinds } from '../requirements/useRequirements';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { BadgeIcon } from './BadgeIcon';

function useRecognition() {
  const { tenantId } = useOrg();
  return useRuntimeState((x) => tenantRecognition(x.state, tenantId));
}

export function ManageRecognitionPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const manager = useRuntimeState((x) => can(x.state, tenantId, userId, 'recognition.manage'));
  if (!manager) return <NotFound />;
  return (
    <section className="stack">
      <p>
        <Link to="/badges">← {t('rec.title')}</Link>
      </p>
      <h1>{t('rm.title')}</h1>
      <Badges />
      <Tracks />
      <Milestones />
      <Rules />
    </section>
  );
}

/** A titled card with a list, an "add" button and an inline form for the item edited. */
function Section<T extends { id: string }>({
  id,
  title,
  intro,
  addLabel,
  items,
  name,
  label,
  form,
  actions,
}: {
  id: string;
  title: string;
  intro?: string;
  addLabel: string;
  items: T[];
  /** Plain name, for button labels */
  name: (item: T) => string;
  label: (item: T) => ReactNode;
  form: (item: T | undefined, done: () => void) => ReactNode;
  actions?: (item: T) => ReactNode;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<string | null>(null);
  const done = () => setEditing(null);
  return (
    <section className="card stack" aria-labelledby={id}>
      <div className="row">
        <h2 id={id}>{title}</h2>
        <button type="button" onClick={() => setEditing('')}>
          {addLabel}
        </button>
      </div>
      {intro && <p className="muted">{intro}</p>}
      {editing === '' && form(undefined, done)}
      <ul className="plain stack">
        {items.map((item) => (
          <li key={item.id} className="stack">
            <div className="row">
              <span>{label(item)}</span>
              <span className="inline">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setEditing(item.id)}
                  aria-label={`${t('common.edit')}: ${name(item)}`}
                >
                  {t('common.edit')}
                </button>
                {actions?.(item)}
              </span>
            </div>
            {editing === item.id && form(item, done)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FormButtons({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  const { t } = useI18n();
  return (
    <div className="inline">
      <button type="submit" disabled={pending}>
        {t('common.save')}
      </button>
      <button type="button" className="secondary" onClick={onCancel}>
        {t('manage.cancel')}
      </button>
    </div>
  );
}

function AudienceSelect({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  const { t } = useI18n();
  return (
    <label>
      {t('rec.audience')}
      <select value={value} onChange={(e) => onChange(e.target.value as Audience)}>
        {AUDIENCES.map((a) => (
          <option key={a} value={a}>
            {t(`rec.audience.${a}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---- badges -------------------------------------------------------------------------

function Badges() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const rec = useRecognition();
  const action = useAction(dispatch);
  const badges = Object.values(rec.badges).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Section
        id="badges-title"
        title={t('rm.badges')}
        addLabel={t('rm.newBadge')}
        items={badges}
        name={(b) => b.name}
        label={(b) => (
          <span className="row">
            <BadgeIcon badge={b} />
            <Link to={`/badges/${b.id}`}>{b.name}</Link>
            {b.archived && <span className="tag muted-tag">{t('skills.archived')}</span>}
          </span>
        )}
        form={(b, done) => <BadgeForm badge={b} onDone={done} />}
        actions={(b) => (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              void action.run(
                b.archived
                  ? r.restoreBadge(userId, tenantId, b.id)
                  : r.archiveBadge(userId, tenantId, b.id),
              )
            }
            aria-label={`${b.archived ? t('manage.restore') : t('manage.archive')}: ${b.name}`}
          >
            {b.archived ? t('manage.restore') : t('manage.archive')}
          </button>
        )}
      />
      <ErrorText error={action.error} />
    </>
  );
}

function BadgeForm({ badge, onDone }: { badge?: Badge | undefined; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [name, setName] = useState(badge?.name ?? '');
  const [description, setDescription] = useState(badge?.description ?? '');
  const [icon, setIcon] = useState(badge?.icon ?? '🏅');
  const [color, setColor] = useState(badge?.color ?? '#1a7f5a');
  const [audience, setAudience] = useState<Audience>(badge?.audience ?? 'everyone');
  const [criteria, setCriteria] = useState<RequirementExpr | null>(badge?.criteria ?? null);
  const save = useAction(async () => {
    await dispatch(
      r.saveBadge(userId, tenantId, badge?.id ?? newId('badge'), {
        name,
        description,
        icon,
        color,
        audience,
        criteria,
      }),
    );
    onDone();
  });
  const title = badge ? t('rm.editBadge', { name: badge.name }) : t('rm.newBadge');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack bordered" onSubmit={submit} aria-label={title}>
      <h3>{title}</h3>
      <div className="inline">
        <label>
          {t('rm.name')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <label>
          {t('rm.icon')}
          <input value={icon} onChange={(e) => setIcon(e.target.value)} required size={4} />
        </label>
        <label>
          {t('rm.color')}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <AudienceSelect value={audience} onChange={setAudience} />
      </div>
      <label>
        {t('rm.description')}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={2000}
        />
      </label>
      <RequirementBuilder
        legend={t('rm.criteria')}
        value={criteria}
        onChange={setCriteria}
        exclude={badge?.id}
      />
      <p className="hint">{t('rm.criteriaHint')}</p>
      <FormButtons pending={save.pending} onCancel={onDone} />
      <ErrorText error={save.error} />
    </form>
  );
}

// ---- level tracks -------------------------------------------------------------------

function Tracks() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const rec = useRecognition();
  const action = useAction(dispatch);
  return (
    <>
      <Section
        id="tracks-title"
        title={t('rm.tracks')}
        addLabel={t('rm.newTrack')}
        items={Object.values(rec.tracks)}
        name={(x) => x.name}
        label={(x) => (
          <span>
            {x.name} <span className="muted">({x.steps.map((s) => s.name).join(' → ')})</span>
            {x.archived && <span className="tag muted-tag">{t('skills.archived')}</span>}
          </span>
        )}
        form={(x, done) => <TrackForm track={x} onDone={done} />}
        actions={(x) => (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              void action.run(
                x.archived
                  ? r.restoreTrack(userId, tenantId, x.id)
                  : r.archiveTrack(userId, tenantId, x.id),
              )
            }
            aria-label={`${x.archived ? t('manage.restore') : t('manage.archive')}: ${x.name}`}
          >
            {x.archived ? t('manage.restore') : t('manage.archive')}
          </button>
        )}
      />
      <ErrorText error={action.error} />
    </>
  );
}

type DraftStep = Omit<LevelStep, 'requires'> & { requires: RequirementExpr | null };

function TrackForm({ track, onDone }: { track?: Track | undefined; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [name, setName] = useState(track?.name ?? '');
  const [description, setDescription] = useState(track?.description ?? '');
  const [audience, setAudience] = useState<Audience>(track?.audience ?? 'learners');
  const [steps, setSteps] = useState<DraftStep[]>(
    track?.steps ?? [{ id: newId('step'), name: '', requires: null }],
  );
  const save = useAction(async () => {
    await dispatch(
      r.saveTrack(userId, tenantId, track?.id ?? newId('track'), {
        name,
        description,
        audience,
        steps: steps as LevelStep[],
      }),
    );
    onDone();
  });
  const setStep = (i: number, patch: Partial<DraftStep>) =>
    setSteps((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const title = track ? t('rm.editTrack', { name: track.name }) : t('rm.newTrack');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack bordered" onSubmit={submit} aria-label={title}>
      <h3>{title}</h3>
      <div className="inline">
        <label>
          {t('rm.name')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <AudienceSelect value={audience} onChange={setAudience} />
      </div>
      <label>
        {t('rm.description')}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={2000}
        />
      </label>
      {steps.map((step, i) => (
        <div key={step.id} className="stack bordered">
          <div className="row">
            <label>
              {t('rm.stepName', { n: i + 1 })}
              <input
                value={step.name}
                onChange={(e) => setStep(i, { name: e.target.value })}
                required
                maxLength={80}
              />
            </label>
            {steps.length > 1 && (
              <button
                type="button"
                className="secondary"
                onClick={() => setSteps((list) => list.filter((_, j) => j !== i))}
              >
                {t('rm.removeStep', { n: i + 1 })}
              </button>
            )}
          </div>
          <RequirementBuilder
            legend={t('rm.stepRequires', { n: i + 1 })}
            value={step.requires}
            onChange={(requires) => setStep(i, { requires })}
            exclude={track?.id}
          />
        </div>
      ))}
      <p>
        <button
          type="button"
          className="secondary"
          onClick={() =>
            setSteps((list) => [...list, { id: newId('step'), name: '', requires: null }])
          }
        >
          {t('rm.addStep')}
        </button>
      </p>
      <FormButtons pending={save.pending} onCancel={onDone} />
      <ErrorText error={save.error} />
    </form>
  );
}

// ---- milestones ---------------------------------------------------------------------

function Milestones() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const rec = useRecognition();
  const action = useAction(dispatch);
  return (
    <>
      <Section
        id="milestones-title"
        title={t('rm.milestones')}
        addLabel={t('rm.newMilestone')}
        items={Object.values(rec.milestones)}
        name={(m) => m.name}
        label={(m) => m.name}
        form={(m, done) => <MilestoneForm milestone={m} onDone={done} />}
        actions={(m) => (
          <button
            type="button"
            className="secondary"
            onClick={() => void action.run(r.removeMilestone(userId, tenantId, m.id))}
            aria-label={`${t('common.delete')}: ${m.name}`}
          >
            {t('common.delete')}
          </button>
        )}
      />
      <ErrorText error={action.error} />
    </>
  );
}

function MilestoneForm({
  milestone,
  onDone,
}: {
  milestone?: Milestone | undefined;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [name, setName] = useState(milestone?.name ?? '');
  const [description, setDescription] = useState(milestone?.description ?? '');
  const [requires, setRequires] = useState<RequirementExpr | null>(milestone?.requires ?? null);
  const save = useAction(async () => {
    await dispatch(
      r.saveMilestone(userId, tenantId, milestone?.id ?? newId('milestone'), {
        name,
        description,
        requires: requires!,
      }),
    );
    onDone();
  });
  const title = milestone ? t('rm.editMilestone', { name: milestone.name }) : t('rm.newMilestone');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack bordered" onSubmit={submit} aria-label={title}>
      <h3>{title}</h3>
      <label>
        {t('rm.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
      </label>
      <label>
        {t('rm.description')}
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={2000}
        />
      </label>
      <RequirementBuilder
        legend={t('rm.requires')}
        value={requires}
        onChange={setRequires}
        exclude={milestone?.id}
      />
      <FormButtons pending={save.pending} onCancel={onDone} />
      <ErrorText error={save.error} />
    </form>
  );
}

// ---- organisation rules -------------------------------------------------------------

const TRIGGER_TYPES = Object.keys(TRIGGERS) as Trigger[];

function useGrantText() {
  const { t } = useI18n();
  const { tenantId } = useOrg();
  const names = useRuntimeState((x) => ({
    skills: competenciesOf(x.state, tenantId).competencies,
    badges: tenantRecognition(x.state, tenantId).badges,
  }));
  return (g: RuleGrant) =>
    g.kind === 'badge'
      ? t('rm.grantBadge', { name: names.badges[g.ref]?.name ?? g.ref })
      : t('rm.grantSkill', {
          name: names.skills[g.ref]?.name ?? g.ref,
          level: g.level,
          points: g.points,
        });
}

function Rules() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const rec = useRecognition();
  const action = useAction(dispatch);
  const grantText = useGrantText();
  return (
    <>
      <Section
        id="rules-title"
        title={t('rm.rules')}
        intro={t('rm.rulesIntro')}
        addLabel={t('rm.newRule')}
        items={Object.values(rec.rules)}
        name={(x) => x.description}
        label={(x) => (
          <span>
            {x.description}{' '}
            <span className="muted">
              ({t(`trigger.${x.trigger as Trigger}`)} → {x.grants.map(grantText).join(', ')})
            </span>
            {!x.enabled && <span className="tag muted-tag">{t('rm.disabled')}</span>}
          </span>
        )}
        form={(x, done) => <RuleForm rule={x} onDone={done} />}
        actions={(x) => (
          <button
            type="button"
            className="secondary"
            onClick={() => void action.run(r.removeRule(userId, tenantId, x.id))}
            aria-label={`${t('common.delete')}: ${x.description}`}
          >
            {t('common.delete')}
          </button>
        )}
      />
      <ErrorText error={action.error} />
    </>
  );
}

function RuleForm({ rule, onDone }: { rule?: CustomRule | undefined; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const kinds = useRequirementKinds();
  const grantText = useGrantText();
  const [description, setDescription] = useState(rule?.description ?? '');
  const [trigger, setTrigger] = useState<Trigger>((rule?.trigger as Trigger) ?? TRIGGER_TYPES[2]!);
  const [object, setObject] = useState(rule?.object ?? '');
  const [enabled, setEnabled] = useState(rule?.enabled ?? true);
  const [grants, setGrants] = useState<RuleGrant[]>(rule?.grants ?? []);
  const [pick, setPick] = useState('');
  const [level, setLevel] = useState(1);
  const [points, setPoints] = useState(10);
  const save = useAction(async () => {
    await dispatch(
      r.saveRule(userId, tenantId, rule?.id ?? newId('rule'), {
        description,
        enabled,
        trigger,
        ...(object ? { object } : {}),
        grants,
      }),
    );
    onDone();
  });
  const skills = kinds.find((k) => k.kind === 'competency')?.options ?? [];
  const badges = kinds.find((k) => k.kind === 'badge')?.options ?? [];
  const objects = (kinds.find((k) => k.kind === 'completed')?.options ?? []).concat(
    trigger === 'recognition.badge.awarded' ? badges : [],
  );
  const addGrant = () => {
    const [kind, ref = ''] = pick.split('|');
    if (!ref) return;
    setGrants((list) => [
      ...list,
      kind === 'badge' ? { kind: 'badge', ref } : { kind: 'competency', ref, level, points },
    ]);
    setPick('');
  };
  const title = rule ? t('rm.editRule') : t('rm.newRule');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack bordered" onSubmit={submit} aria-label={title}>
      <h3>{title}</h3>
      <label>
        {t('rm.description')}
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          maxLength={200}
        />
      </label>
      <div className="inline">
        <label>
          {t('rm.when')}
          <select value={trigger} onChange={(e) => setTrigger(e.target.value as Trigger)}>
            {TRIGGER_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`trigger.${type}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('rm.onlyFor')}
          <select value={object} onChange={(e) => setObject(e.target.value)}>
            <option value="">{t('rm.anything')}</option>
            {objects.map((o) => (
              <option key={o.ref} value={o.ref}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          {t('rm.enabled')}
        </label>
      </div>
      <fieldset className="stack">
        <legend>{t('rm.then')}</legend>
        <ul className="plain">
          {grants.map((g, i) => (
            <li key={`${g.kind}|${g.ref}`} className="row">
              <span>{grantText(g)}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => setGrants((list) => list.filter((_, j) => j !== i))}
                aria-label={`${t('common.delete')}: ${grantText(g)}`}
              >
                {t('common.delete')}
              </button>
            </li>
          ))}
        </ul>
        <div className="inline">
          <label>
            {t('rm.whatToGrant')}
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="" />
              <optgroup label={t('req.kind.competency')}>
                {skills.map((o) => (
                  <option key={o.ref} value={`competency|${o.ref}`}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('req.kind.badge')}>
                {badges.map((o) => (
                  <option key={o.ref} value={`badge|${o.ref}`}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          {pick.startsWith('competency|') && (
            <>
              <label>
                {t('rm.level')}
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                />
              </label>
              <label>
                {t('rm.points')}
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                />
              </label>
            </>
          )}
          <button type="button" className="secondary" onClick={addGrant} disabled={!pick}>
            {t('rm.addGrant')}
          </button>
        </div>
      </fieldset>
      <FormButtons pending={save.pending} onCancel={onDone} />
      <ErrorText error={save.error} />
    </form>
  );
}
