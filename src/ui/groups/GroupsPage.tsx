import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  canManageGroup,
  groupDrafts as g,
  groupsState,
  type Group,
  type GroupRole,
} from '@/modules/groups';
import { can, type Tenant } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { PersonLink } from '../people/PersonLink';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSignedIn } from '../session/SessionProvider';

export function GroupsPage() {
  const { user, tenant } = useSignedIn();
  if (!tenant) return <Navigate to="/" replace />;
  return <Groups tenant={tenant} userId={user.id} />;
}

function Groups({ tenant, userId }: { tenant: Tenant; userId: string }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const mayCreate = useRuntimeState((r) => can(r.state, tenant.id, userId, 'groups.manage'));
  const seeAll = useRuntimeState((r) => can(r.state, tenant.id, userId, 'tenant.manage'));
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups).filter(
      (x) => x.tenant === tenant.id && !x.archived && (seeAll || x.members[userId]),
    ),
  );
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const create = useAction(async () => {
    await runtime.dispatch(
      g.create(userId, tenant.id, newId('grp'), name, description || undefined),
    );
    setName('');
    setDescription('');
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void create.run();
  };

  return (
    <section className="stack">
      <h1>{t('groups.title')}</h1>
      <p className="lead">{t('groups.intro')}</p>
      {mayCreate && (
        <form className="card inline" onSubmit={submit} aria-label={t('groups.create')}>
          <label>
            {t('common.name')}
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
          </label>
          <label>
            {t('common.description')}
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </label>
          <button type="submit" disabled={create.pending}>
            {t('groups.create')}
          </button>
          <ErrorText error={create.error} />
        </form>
      )}
      {groups.length === 0 ? (
        <p className="muted">{t('groups.none')}</p>
      ) : (
        <div className="grid-2">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} tenant={tenant} userId={userId} />
          ))}
        </div>
      )}
    </section>
  );
}

function GroupCard({ group, tenant, userId }: { group: Group; tenant: Tenant; userId: string }) {
  const { t, tn } = useI18n();
  const runtime = useRuntime();
  const name = useDisplayNames();
  const manage = useRuntimeState((r) => canManageGroup(r.state, group, userId));
  const grantStats = useRuntimeState((r) => can(r.state, tenant.id, userId, 'stats.grant'));
  const [candidate, setCandidate] = useState('');
  const [role, setRole] = useState<GroupRole>('member');
  const roles: GroupRole[] = grantStats ? ['member', 'manager', 'viewer'] : ['member', 'manager'];
  const action = useAction((draft: Parameters<typeof runtime.dispatch>[0]) =>
    runtime.dispatch(draft),
  );
  const outside = Object.keys(tenant.members).filter((id) => !group.members[id]);

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (candidate)
      void action
        .run(g.addMember(userId, tenant.id, group.id, candidate, role))
        .then(() => setCandidate(''));
  };

  return (
    <article className="card stack" aria-labelledby={`${group.id}-title`}>
      <h2 id={`${group.id}-title`}>{group.name}</h2>
      {group.description && <p className="muted">{group.description}</p>}
      <p>{tn('groups.members', Object.keys(group.members).length)}</p>
      {manage && (
        <p>
          <Link to={`/certificates/new?group=${group.id}`}>{t('certs.prepare')}</Link>
        </p>
      )}
      <ul className="plain">
        {Object.entries(group.members).map(([id, role]) => (
          <li key={id} className="row">
            <span>
              <PersonLink person={id} />
              {role !== 'member' && <span className="tag">{t(`groups.${role}`)}</span>}
            </span>
            {(manage || id === userId) && (
              <button
                type="button"
                className="secondary"
                aria-label={`${t('common.remove')} ${name(id)}`}
                onClick={() => void action.run(g.removeMember(userId, tenant.id, group.id, id))}
              >
                {t('common.remove')}
              </button>
            )}
          </li>
        ))}
      </ul>
      {manage && outside.length > 0 && (
        <form className="inline" onSubmit={add}>
          <label>
            {t('groups.addMember')}
            <select value={candidate} onChange={(e) => setCandidate(e.target.value)}>
              <option value="">{t('groups.choose')}</option>
              {outside.map((id) => (
                <option key={id} value={id}>
                  {name(id)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('groups.role')}
            <select value={role} onChange={(e) => setRole(e.target.value as GroupRole)}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {t(`groups.role.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={!candidate}>
            {t('groups.add')}
          </button>
        </form>
      )}
      {manage && grantStats && <p className="muted">{t('groups.viewerHint')}</p>}
      {manage && (
        <button
          type="button"
          className="secondary"
          onClick={() => void action.run(g.archive(userId, tenant.id, group.id))}
        >
          {t('groups.archive')}
        </button>
      )}
      <ErrorText error={action.error} />
    </article>
  );
}
