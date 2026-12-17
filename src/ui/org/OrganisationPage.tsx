import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  can,
  inviteUsable,
  ROLES,
  tenancyDrafts as d,
  type Affiliation,
  type Member,
  type Role,
  type Tenant,
} from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { AccountRecovery } from '../recovery/AccountRecovery';
import { Guests } from './Guests';
import { inviteToken, newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { PersonLink } from '../people/PersonLink';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSignedIn } from '../session/SessionProvider';
import { inviteLink } from '../sync/links';
import { SyncPanel } from '../sync/SyncPanel';
import { useSync, useSyncStatus } from '../sync/SyncProvider';

export function OrganisationPage() {
  const { user, tenant } = useSignedIn();
  if (!tenant) return <Navigate to="/" replace />;
  return <Organisation tenant={tenant} userId={user.id} />;
}

function Organisation({ tenant, userId }: { tenant: Tenant; userId: string }) {
  const { t } = useI18n();
  const manage = useRuntimeState((r) => can(r.state, tenant.id, userId, 'tenant.manage'));
  const invite = useRuntimeState((r) => can(r.state, tenant.id, userId, 'members.invite'));
  const recover = useRuntimeState((r) => can(r.state, tenant.id, userId, 'accounts.recover'));

  return (
    <section className="stack">
      <h1>{tenant.name}</h1>
      {manage && <RenameForm tenant={tenant} userId={userId} />}
      <SyncPanel tenantId={tenant.id} manage={manage} />
      <Members tenant={tenant} userId={userId} manage={manage} />
      {invite && <Invites tenant={tenant} userId={userId} manage={manage} />}
      {invite && <Guests tenant={tenant} userId={userId} />}
      {recover && <AccountRecovery tenant={tenant} userId={userId} />}
      <p className="hint">{t('org.affiliationHelp')}</p>
    </section>
  );
}

function RenameForm({ tenant, userId }: { tenant: Tenant; userId: string }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const [name, setName] = useState(tenant.name);
  const rename = useAction(() => runtime.dispatch(d.rename(userId, tenant.id, name)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void rename.run();
  };
  return (
    <form className="inline" onSubmit={submit}>
      <label>
        {t('common.name')}
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
      </label>
      <button type="submit">{t('org.rename')}</button>
      <ErrorText error={rename.error} />
    </form>
  );
}

function Members({ tenant, userId, manage }: { tenant: Tenant; userId: string; manage: boolean }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const name = useDisplayNames();
  const iAmOwner = tenant.members[userId]?.roles.includes('owner') ?? false;
  const action = useAction((draft: Parameters<typeof runtime.dispatch>[0]) =>
    runtime.dispatch(draft),
  );

  const toggleRole = (m: Member, role: Role, on: boolean) => {
    const roles = on ? [...m.roles, role] : m.roles.filter((r) => r !== role);
    void action.run(d.setRoles(userId, tenant.id, m.userId, roles));
  };

  const members = Object.values(tenant.members).sort((a, b) =>
    name(a.userId).localeCompare(name(b.userId)),
  );
  return (
    <>
      <h2>{t('org.members')}</h2>
      <ErrorText error={action.error} />
      <table className="table">
        <thead>
          <tr>
            <th scope="col">{t('org.col.member')}</th>
            <th scope="col">{t('org.col.roles')}</th>
            <th scope="col">{t('org.col.affiliation')}</th>
            <th scope="col">{t('org.col.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.userId}>
              <td>
                <PersonLink person={m.userId} />
                {m.userId === userId && <span className="muted"> ({t('common.you')})</span>}
                {m.guest && <span className="muted"> ({t('guests.noAccount')})</span>}
              </td>
              <td>
                {manage ? (
                  <fieldset className="checks">
                    <legend className="visually-hidden">
                      {t('org.rolesOf', { name: name(m.userId) })}
                    </legend>
                    {ROLES.map((role) => (
                      <label key={role}>
                        <input
                          type="checkbox"
                          checked={m.roles.includes(role)}
                          disabled={role === 'owner' && !iAmOwner}
                          onChange={(e) => toggleRole(m, role, e.target.checked)}
                        />
                        {t(`role.${role}`)}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  m.roles.map((r) => t(`role.${r}`)).join(', ')
                )}
              </td>
              <td>
                {manage ? (
                  <select
                    aria-label={t('org.affiliationOf', { name: name(m.userId) })}
                    value={m.affiliation}
                    onChange={(e) =>
                      void action.run(
                        d.setAffiliation(
                          userId,
                          tenant.id,
                          m.userId,
                          e.target.value as Affiliation,
                        ),
                      )
                    }
                  >
                    <option value="internal">{t('affiliation.internal')}</option>
                    <option value="external">{t('affiliation.external')}</option>
                  </select>
                ) : (
                  t(`affiliation.${m.affiliation}`)
                )}
              </td>
              <td>
                {m.userId === userId ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => void action.run(d.remove(userId, tenant.id, userId))}
                  >
                    {t('org.leave')}
                  </button>
                ) : (
                  manage && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => void action.run(d.remove(userId, tenant.id, m.userId))}
                    >
                      {t('org.removeMember', { name: name(m.userId) })}
                    </button>
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Invites({ tenant, userId, manage }: { tenant: Tenant; userId: string; manage: boolean }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  // "trainer" is a teacher who joins the trainer programme on arrival
  const [role, setRole] = useState<Role | 'trainer'>('student');
  const [affiliation, setAffiliation] = useState<Affiliation>('internal');
  const [maxUses, setMaxUses] = useState(1);
  const [created, setCreated] = useState<string | null>(null);
  const now = new Date().toISOString();
  const sync = useSync();
  // Re-render when sync is turned on, so links appear.
  const synced = useSyncStatus(tenant.id).link !== 'off';
  const key = synced ? sync.keyFor(tenant.id) : undefined;
  const linkFor = (code: string) => (key ? inviteLink(tenant.id, code, key) : undefined);

  const create = useAction(async () => {
    const code = newId('inv', 16);
    await runtime.dispatch(
      d.invite(userId, tenant.id, {
        code,
        roles: [role === 'trainer' ? 'teacher' : role],
        affiliation,
        maxUses,
        ...(role === 'trainer' ? { trainer: true } : {}),
      }),
    );
    setCreated(code);
  });
  const revoke = useAction((code: string) =>
    runtime.dispatch(d.revokeInvite(userId, tenant.id, code)),
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void create.run();
  };
  const roles: (Role | 'trainer')[] = manage
    ? ['admin', 'teacher', 'trainer', 'student', 'analyst']
    : ['student'];
  const invites = Object.values(tenant.invites);

  return (
    <>
      <h2>{t('org.invites')}</h2>
      <form className="card inline" onSubmit={submit} aria-label={t('org.newInvite')}>
        <label>
          {t('org.inviteRole')}
          <select value={role} onChange={(e) => setRole(e.target.value as Role | 'trainer')}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r === 'trainer' ? t('org.inviteTrainer') : t(`role.${r}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('org.inviteAffiliation')}
          <select
            value={affiliation}
            onChange={(e) => setAffiliation(e.target.value as Affiliation)}
          >
            <option value="internal">{t('affiliation.internal')}</option>
            <option value="external">{t('affiliation.external')}</option>
          </select>
        </label>
        <label>
          {t('org.inviteUses')}
          <input
            type="number"
            min={1}
            max={500}
            value={maxUses}
            onChange={(e) => setMaxUses(Math.max(1, Number(e.target.value)))}
          />
        </label>
        <button type="submit" disabled={create.pending}>
          {t('org.createInvite')}
        </button>
        <ErrorText error={create.error} />
        {role === 'trainer' && <p className="hint">{t('org.inviteTrainerHint')}</p>}
      </form>
      {created && (
        <div className="token stack">
          <p>
            {t('org.inviteReady')}{' '}
            <code data-testid="invite-token">{inviteToken(tenant.id, created)}</code>{' '}
            <CopyButton text={inviteToken(tenant.id, created)} label={t('org.copyCode')} />
          </p>
          {linkFor(created) ? (
            <p>
              {t('org.inviteLinkReady')}{' '}
              <code data-testid="invite-link" className="wrap">
                {linkFor(created)}
              </code>{' '}
              <CopyButton text={linkFor(created) ?? ''} label={t('org.copyLink')} />
            </p>
          ) : (
            <p className="hint">{t('org.inviteNeedsSync')}</p>
          )}
          {key && <p className="hint">{t('org.inviteLinkWarning')}</p>}
        </div>
      )}
      {invites.length === 0 ? (
        <p className="muted">{t('org.noInvites')}</p>
      ) : (
        <ul className="plain">
          {invites.map((i) => (
            <li key={i.code} className="row">
              <code>{inviteToken(tenant.id, i.code)}</code>
              <span>
                {i.trainer ? t('org.inviteTrainer') : i.roles.map((r) => t(`role.${r}`)).join(', ')}
              </span>
              <span>{t(`affiliation.${i.affiliation}`)}</span>
              <span>{t('org.uses', { uses: i.uses, max: i.maxUses })}</span>
              {inviteUsable(i, now) && linkFor(i.code) && (
                <CopyButton
                  text={linkFor(i.code) ?? ''}
                  label={t('org.copyLinkFor', { code: i.code })}
                  short={t('org.copyLink')}
                />
              )}
              {inviteUsable(i, now) ? (
                <button type="button" className="secondary" onClick={() => void revoke.run(i.code)}>
                  {t('org.revoke')}
                </button>
              ) : (
                i.revoked && <span className="muted">{t('org.revoked')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={revoke.error} />
    </>
  );
}

function CopyButton({ text, label, short }: { text: string; label: string; short?: string }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const copy = async () => {
    await navigator.clipboard?.writeText(text);
    setDone(true);
  };
  return (
    <button
      type="button"
      className="secondary"
      aria-label={label}
      onClick={() => void copy().catch(() => undefined)}
    >
      {done ? t('common.copied') : (short ?? t('common.copy'))}
    </button>
  );
}
