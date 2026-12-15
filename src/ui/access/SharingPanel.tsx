import { useState, type FormEvent } from 'react';
import type { ObjectRef } from '@/core';
import {
  accessDrafts as a,
  resourceOf,
  type Classification,
  type Grant,
  type Permission,
} from '@/modules/access';
import { groupsState } from '@/modules/groups';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** Audience and grants of any resource (course, path, later videos...). */
export function SharingPanel({ resource }: { resource: ObjectRef }) {
  const { t } = useI18n();
  const { tenantId, userId, tenant, dispatch } = useOrg();
  const name = useDisplayNames();
  const res = useRuntimeState((r) => resourceOf(r.state, tenantId, resource));
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups).filter((g) => g.tenant === tenantId && !g.archived),
  );
  const [target, setTarget] = useState('tenant');
  const [permission, setPermission] = useState<Permission>('view');
  const action = useAction(dispatch);

  if (!res) return null;

  const label = ({ to }: Grant) => {
    if (to.kind === 'tenant') return t('share.everyone');
    if (to.kind === 'group') {
      return t('share.group', { name: groups.find((x) => x.id === to.id)?.name ?? to.id });
    }
    return t('share.user', { name: name(to.id) });
  };

  const share = (e: FormEvent) => {
    e.preventDefault();
    const [kind, id] = target.split(':');
    const to =
      kind === 'tenant' ? { kind: 'tenant' as const } : { kind: kind as 'group' | 'user', id: id! };
    void action.run(a.grant(userId, tenantId, resource, { to, permission }));
  };

  return (
    <section className="card stack" aria-labelledby="sharing-title">
      <h2 id="sharing-title">{t('share.title')}</h2>
      <label>
        {t('share.audience')}
        <select
          value={res.classification}
          onChange={(e) =>
            void action.run(
              a.classify(userId, tenantId, resource, e.target.value as Classification),
            )
          }
        >
          <option value="internal">{t('affiliation.internal')}</option>
          <option value="external">{t('affiliation.external')}</option>
        </select>
      </label>
      <p className="hint">{t('org.affiliationHelp')}</p>
      <h3>{t('share.grants')}</h3>
      {res.grants.length === 0 ? (
        <p className="muted">{t('share.none')}</p>
      ) : (
        <ul className="plain">
          {res.grants.map((g) => (
            <li key={`${g.to.kind}:${'id' in g.to ? g.to.id : ''}:${g.permission}`} className="row">
              <span>
                {label(g)} · {t(`share.perm.${g.permission}`)}
              </span>
              <button
                type="button"
                className="secondary"
                onClick={() => void action.run(a.revoke(userId, tenantId, resource, g))}
              >
                {t('common.remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline" onSubmit={share}>
        <label>
          {t('share.with')}
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="tenant">{t('share.everyone')}</option>
            {groups.map((g) => (
              <option key={g.id} value={`group:${g.id}`}>
                {t('share.group', { name: g.name })}
              </option>
            ))}
            {Object.keys(tenant.members).map((id) => (
              <option key={id} value={`user:${id}`}>
                {name(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('share.permission')}
          <select value={permission} onChange={(e) => setPermission(e.target.value as Permission)}>
            <option value="view">{t('share.perm.view')}</option>
            <option value="review">{t('share.perm.review')}</option>
            <option value="edit">{t('share.perm.edit')}</option>
          </select>
        </label>
        <button type="submit">{t('share.add')}</button>
      </form>
      <ErrorText error={action.error} />
    </section>
  );
}
