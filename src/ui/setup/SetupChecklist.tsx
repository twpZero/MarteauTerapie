import { useState } from 'react';
import { Link } from 'react-router-dom';
import { competencyDrafts, SEED_FRAMEWORKS, tenantOf } from '@/modules/competency';
import { can, tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, pick, trainersDrafts } from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { SETUP_STEPS, setupOf, type FrameworkUpdate, type SetupStep } from './setup';

const hiddenKey = (tenant: string) => `mt.setup.hidden.${tenant}`;

const LINKS: Record<SetupStep, string> = {
  frameworks: '/competencies/manage',
  trainers: '/trainers/framework',
  provider: '/time',
  groups: '/groups',
  invites: '/organisation',
};

/** First steps of a new organisation, for its owners and admins, and framework updates. */
export function SetupChecklist({ tenantId, userId }: { tenantId: string; userId: string }) {
  const { t, locale } = useI18n();
  const runtime = useRuntime();
  const manages = useRuntimeState((r) => can(r.state, tenantId, userId, 'tenant.manage'));
  const runsTrainers = useRuntimeState((r) => can(r.state, tenantId, userId, 'trainers.manage'));
  const org = useRuntimeState((r) => tenancyOf(r.state).tenants[tenantId]?.name ?? '');
  const setup = useRuntimeState((r) => setupOf(r.state, tenantId));
  const [hidden, setHidden] = useState(() => localStorage.getItem(hiddenKey(tenantId)) === '1');

  const importAll = useAction(async () => {
    const imported = tenantOf(runtime.state, tenantId).frameworks;
    for (const f of SEED_FRAMEWORKS) {
      if (!imported[f.id]) {
        await runtime.dispatch(competencyDrafts.importFramework(userId, tenantId, f));
      }
    }
  });
  const enableTrainers = useAction(() =>
    runtime.dispatch(trainersDrafts.importFramework(userId, tenantId, cyberTrainers)),
  );
  const update = useAction((u: FrameworkUpdate) =>
    runtime.dispatch(
      u.kind === 'trainers'
        ? trainersDrafts.importFramework(userId, tenantId, cyberTrainers)
        : competencyDrafts.importFramework(
            userId,
            tenantId,
            SEED_FRAMEWORKS.find((f) => f.id === u.id)!,
          ),
    ),
  );

  const done = SETUP_STEPS.filter((s) => setup.done[s]).length;
  const complete = done === SETUP_STEPS.length;
  if (!manages || ((complete || hidden) && setup.updates.length === 0)) return null;
  const name = (u: FrameworkUpdate) =>
    u.kind === 'trainers' ? pick(cyberTrainers.title, locale) : u.name;

  const action = (step: SetupStep) => {
    if (step === 'frameworks') {
      return (
        <button type="button" disabled={importAll.pending} onClick={() => void importAll.run()}>
          {t('manage.importAll')}
        </button>
      );
    }
    if (step === 'trainers' && runsTrainers) {
      return (
        <button
          type="button"
          disabled={enableTrainers.pending}
          onClick={() => void enableTrainers.run()}
        >
          {t('setup.enable')}
        </button>
      );
    }
    return null;
  };

  return (
    <section className="card stack" aria-labelledby="setup-title">
      <h2 id="setup-title">{t('setup.title', { org })}</h2>
      {!complete && !hidden && (
        <>
          <p className="inline">
            <span>{t('setup.progress', { done, total: SETUP_STEPS.length })}</span>
            <meter min={0} max={SETUP_STEPS.length} value={done} aria-hidden="true" />
          </p>
          <ol className="plain setup-steps">
            {SETUP_STEPS.map((step) => {
              const ok = setup.done[step];
              return (
                <li key={step} className={`row ${ok ? 'met' : 'unmet'}`}>
                  <span>
                    <span aria-hidden="true">{ok ? '✓' : '○'} </span>
                    <Link to={LINKS[step]}>{t(`setup.step.${step}`)}</Link>
                    <span className="sr-only"> · {ok ? t('setup.done') : t('setup.todo')}</span>
                    <br />
                    <span className="hint">{t(`setup.hint.${step}`)}</span>
                  </span>
                  {!ok && action(step)}
                </li>
              );
            })}
          </ol>
          <p>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                localStorage.setItem(hiddenKey(tenantId), '1');
                setHidden(true);
              }}
            >
              {t('setup.hide')}
            </button>
          </p>
        </>
      )}
      {setup.updates.length > 0 && (
        <>
          <h3>{t('setup.updates')}</h3>
          <ul className="plain stack">
            {setup.updates.map((u) => (
              <li key={u.id} className="row">
                <span>{t('setup.update', { name: name(u), from: u.from, to: u.to })}</span>
                <button
                  type="button"
                  disabled={update.pending || (u.kind === 'trainers' && !runsTrainers)}
                  onClick={() => void update.run(u)}
                  aria-label={t('setup.applyUpdate', { name: name(u) })}
                >
                  {t('setup.apply')}
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">{t('setup.updatesHint')}</p>
        </>
      )}
      <ErrorText error={importAll.error ?? enableTrainers.error ?? update.error} />
    </section>
  );
}
