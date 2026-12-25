import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { memberOf, tenancyDrafts } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { TargetJobCard } from '../competency/TargetJob';
import { DigestCard } from '../digest/DigestCard';
import { Inbox } from '../inbox/Inbox';
import { NextStepCard } from '../next/NextStepCard';
import { SetupChecklist } from '../setup/SetupChecklist';
import { newId, parseInviteToken } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { RequireOrg } from '../session/RequireOrg';
import { useSignedIn } from '../session/SessionProvider';
import { useSync } from '../sync/SyncProvider';

export function Home() {
  const { t } = useI18n();
  const { user, tenant } = useSignedIn();
  const member = useRuntimeState((r) =>
    tenant ? memberOf(r.state, tenant.id, user.id) : undefined,
  );

  return (
    <section className="stack">
      <header className="page-head">
        <h1>{t('home.hello', { name: user.displayName })}</h1>
        {tenant && member ? (
          <p className="muted" data-testid="my-roles">
            {t('home.yourRoles', {
              org: tenant.name,
              roles: member.roles.map((r) => t(`role.${r}`)).join(', '),
            })}
          </p>
        ) : (
          <p className="muted">{t('home.noOrg')}</p>
        )}
      </header>
      {tenant && member && (
        <RequireOrg>
          <div className="home">
            <div className="stack">
              <NextStepCard />
              <Inbox tenantId={tenant.id} userId={user.id} />
              <SetupChecklist tenantId={tenant.id} userId={user.id} />
            </div>
            <div className="stack">
              <TargetJobCard />
              <DigestCard key={`${tenant.id}.${user.id}`} />
            </div>
          </div>
        </RequireOrg>
      )}
      {tenant && member ? (
        <details className="card other-org">
          <summary>{t('home.otherOrg')}</summary>
          <OrganisationEntry />
        </details>
      ) : (
        <OrganisationEntry />
      )}
    </section>
  );
}

function OrganisationEntry() {
  const { t } = useI18n();
  const runtime = useRuntime();
  const { user, switchTenant } = useSignedIn();
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const sync = useSync();
  const navigate = useNavigate();

  const create = useAction(async () => {
    const id = newId('org');
    await runtime.dispatch(tenancyDrafts.create(user.id, id, name));
    // New organisations sync from the start: invite links then work across devices.
    await sync.enable(id);
    await switchTenant(id);
    setName('');
  });
  const join = useAction(async () => {
    const pasted = token.trim();
    const link = pasted.indexOf('#/join?');
    if (link >= 0) {
      void navigate(pasted.slice(link + 1));
      return;
    }
    const parsed = parseInviteToken(token);
    if (!parsed) throw new Error(t('home.badInvite'));
    await runtime.dispatch(tenancyDrafts.join(user.id, parsed.tenant, parsed.code)).catch(() => {
      throw new Error(t('home.badInvite'));
    });
    await switchTenant(parsed.tenant);
    setToken('');
  });

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    void create.run();
  };
  const onJoin = (e: FormEvent) => {
    e.preventDefault();
    void join.run();
  };

  return (
    <div className="grid-2">
      <form className="card stack" onSubmit={onCreate}>
        <h2>{t('home.createOrg')}</h2>
        <label>
          {t('home.orgName')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <button type="submit" disabled={create.pending}>
          {t('home.create')}
        </button>
        <ErrorText error={create.error} />
      </form>
      <form className="card stack" onSubmit={onJoin}>
        <h2>{t('home.joinOrg')}</h2>
        <label>
          {t('home.inviteToken')}
          <input value={token} onChange={(e) => setToken(e.target.value)} required />
        </label>
        <button type="submit" disabled={join.pending}>
          {t('home.join')}
        </button>
        <ErrorText error={join.error} />
        <p className="hint">{t('home.syncNote')}</p>
      </form>
    </div>
  );
}
