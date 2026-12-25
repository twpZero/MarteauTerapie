import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { EventDraft } from '@/core';
import {
  mayShare,
  permissionOf,
  resourceOf,
  setPermissionDrafts,
  type Grantee,
  type Permission,
  type Resource,
} from '@/modules/access';
import { catalogOf } from '@/modules/catalog';
import { groupsState, type Group } from '@/modules/groups';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';

const PERMISSIONS: Permission[] = ['view', 'review', 'edit'];

interface Row {
  key: string;
  title: string;
  kind: 'course' | 'path';
  link: string;
  resource: Resource;
}

const granteeKey = (to: Grantee) => (to.kind === 'tenant' ? 'tenant' : `${to.kind}:${to.id}`);

/**
 * Who may see each course and path, as a grid: one row per course or path the user may
 * share, one column for the whole organisation and one per group. Rows can be changed
 * together.
 */
export function AccessGridPage() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const rows = useReaderState((r): Row[] => {
    const cat = catalogOf(r.state);
    const of = (kind: 'course' | 'path', id: string, title: string): Row[] => {
      const ref = { kind, id };
      const resource = resourceOf(r.state, tenantId, ref);
      return resource && mayShare(r.state, tenantId, userId, ref)
        ? [{ key: `${kind}:${id}`, title, kind, link: `/${kind}s/${id}`, resource }]
        : [];
    };
    return [
      ...Object.values(cat.paths)
        .filter((p) => p.tenant === tenantId && !p.archived)
        .flatMap((p) => of('path', p.id, p.title)),
      ...Object.values(cat.courses)
        .filter((c) => c.tenant === tenantId && !c.archived)
        .flatMap((c) => of('course', c.id, c.title)),
    ].sort((x, y) => x.kind.localeCompare(y.kind) || x.title.localeCompare(y.title));
  });
  const groups = useRuntimeState((r) =>
    Object.values(groupsState(r.state).groups)
      .filter((g) => g.tenant === tenantId && !g.archived)
      .sort((x, y) => x.name.localeCompare(y.name)),
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const run = useAction(async (drafts: EventDraft[]) => {
    for (const d of drafts) await dispatch(d);
  });

  if (rows.length === 0) return <NotFound />;
  const columns: { to: Grantee; name: string; group?: Group }[] = [
    { to: { kind: 'tenant' }, name: t('accessGrid.everyone') },
    ...groups.map((g) => ({ to: { kind: 'group' as const, id: g.id }, name: g.name, group: g })),
  ];
  const chosen = rows.filter((r) => selected.has(r.key));
  const toggle = (key: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const all = selected.size === rows.length;

  return (
    <section className="stack">
      <p>
        <Link to="/catalog">← {t('catalog.title')}</Link>
      </p>
      <h1>{t('accessGrid.title')}</h1>
      <p className="lead">{t('accessGrid.intro')}</p>
      <BulkBar
        rows={chosen}
        columns={columns}
        pending={run.pending}
        onApply={(drafts) => void run.run(drafts)}
        userId={userId}
      />
      <ErrorText error={run.error} />
      <div className="scroll">
        <table className="table access-grid">
          <caption className="visually-hidden">{t('accessGrid.title')}</caption>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label={t('accessGrid.selectAll')}
                  checked={all}
                  onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.key)))}
                />
              </th>
              <th scope="col">{t('accessGrid.content')}</th>
              {columns.map((c) => (
                <th scope="col" key={granteeKey(c.to)}>
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={t('accessGrid.select', { name: row.title })}
                    checked={selected.has(row.key)}
                    onChange={() => toggle(row.key)}
                  />
                </td>
                <th scope="row">
                  <Link to={row.link}>{row.title}</Link>{' '}
                  <span className="muted">· {t(`accessGrid.kind.${row.kind}`)}</span>
                </th>
                {columns.map((c) => {
                  const held = permissionOf(row.resource, c.to);
                  return (
                    <td key={granteeKey(c.to)} className={held ? 'is-granted' : undefined}>
                      <select
                        aria-label={t('accessGrid.cell', { name: row.title, who: c.name })}
                        value={held ?? ''}
                        disabled={run.pending}
                        onChange={(e) =>
                          void run.run(
                            setPermissionDrafts(
                              userId,
                              row.resource,
                              c.to,
                              (e.target.value || undefined) as Permission | undefined,
                            ),
                          )
                        }
                      >
                        <option value="">—</option>
                        {PERMISSIONS.map((p) => (
                          <option key={p} value={p}>
                            {t(`share.perm.${p}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">{t('accessGrid.hint')}</p>
    </section>
  );
}

/** Change one grantee's permission on the selected rows at once. */
function BulkBar({
  rows,
  columns,
  pending,
  onApply,
  userId,
}: {
  rows: Row[];
  columns: { to: Grantee; name: string }[];
  pending: boolean;
  onApply: (drafts: EventDraft[]) => void;
  userId: string;
}) {
  const { t, tn } = useI18n();
  const [who, setWho] = useState('tenant');
  const [what, setWhat] = useState<'' | Permission>('view');
  const to = columns.find((c) => granteeKey(c.to) === who)?.to ?? { kind: 'tenant' };
  const none = rows.length === 0;
  return (
    <form
      className="card inline"
      aria-label={t('accessGrid.bulk')}
      onSubmit={(e) => {
        e.preventDefault();
        onApply(
          rows.flatMap((r) => setPermissionDrafts(userId, r.resource, to, what || undefined)),
        );
      }}
    >
      <strong>{tn('accessGrid.selected', rows.length)}</strong>
      <label>
        {t('accessGrid.who')}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          {columns.map((c) => (
            <option key={granteeKey(c.to)} value={granteeKey(c.to)}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('share.permission')}
        <select value={what} onChange={(e) => setWhat(e.target.value as '' | Permission)}>
          <option value="">{t('accessGrid.noAccess')}</option>
          {PERMISSIONS.map((p) => (
            <option key={p} value={p}>
              {t(`share.perm.${p}`)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={none || pending}>
        {t('accessGrid.apply')}
      </button>
    </form>
  );
}
