import { useEffect, useState } from 'react';
import { identityOf, recoveriesOf } from '@/modules/identity';
import { tenancyDrafts as d, type Tenant } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { pairingCode, recoveryLink } from '../sync/links';
import { useSync, useSyncStatus, type PairingRequest } from '../sync/SyncProvider';

/**
 * For owners and admins: give a member who lost every device a new one, and see every
 * recovery of the organisation's members.
 */
export function AccountRecovery({ tenant, userId }: { tenant: Tenant; userId: string }) {
  const { t, locale } = useI18n();
  const sync = useSync();
  const name = useDisplayNames();
  const iAmOwner = tenant.members[userId]?.roles.includes('owner') ?? false;
  const members = Object.values(tenant.members)
    .filter((m) => m.userId !== userId && (iAmOwner || !m.roles.includes('owner')))
    .sort((a, b) => name(a.userId).localeCompare(name(b.userId)));
  const recoveries = useRuntimeState((r) => recoveriesOf(r.state, Object.keys(tenant.members)));
  const [member, setMember] = useState('');
  const [link, setLink] = useState<{ user: string; nonce: string }>();
  const key = sync.keyFor(tenant.id);
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'long' });
  const chosen = member || members[0]?.userId || '';

  return (
    <section className="card stack" aria-labelledby="account-recovery">
      <h2 id="account-recovery">{t('recovery.admin')}</h2>
      <p className="hint">{t('recovery.adminHelp')}</p>
      {!key ? (
        <p className="hint">{t('devices.needsSync')}</p>
      ) : link ? (
        <>
          <p>{t('recovery.sendLink', { name: name(link.user) })}</p>
          <code className="wrap" data-testid="recovery-link">
            {recoveryLink(link.user, link.nonce, { [tenant.id]: key })}
          </code>
          <Requests
            tenant={tenant.id}
            userId={userId}
            member={link.user}
            nonce={link.nonce}
            onDone={() => setLink(undefined)}
          />
          <button type="button" className="secondary" onClick={() => setLink(undefined)}>
            {t('common.cancel')}
          </button>
        </>
      ) : (
        members.length > 0 && (
          <div className="inline">
            <label>
              {t('recovery.member')}
              <select value={chosen} onChange={(e) => setMember(e.target.value)}>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {name(m.userId)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setLink({ user: chosen, nonce: newId('recover', 16) })}
            >
              {t('recovery.makeLink')}
            </button>
          </div>
        )
      )}
      <h3>{t('recovery.orgLog')}</h3>
      {recoveries.length === 0 ? (
        <p className="hint">{t('recovery.none')}</p>
      ) : (
        <ul>
          {recoveries.map((r) => (
            <li key={r.event}>
              {r.via === 'kit'
                ? t('recovery.memberByKit', { name: name(r.user), date: day(r.at) })
                : t('recovery.memberByAdmin', {
                    name: name(r.user),
                    admin: name(r.by),
                    date: day(r.at),
                  })}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Devices that opened the link, each with the code to compare with the member. */
function Requests({
  tenant,
  userId,
  member,
  nonce,
  onDone,
}: {
  tenant: string;
  userId: string;
  member: string;
  nonce: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const status = useSyncStatus(tenant);
  const requests = status.others
    .map((o) => o.pairing)
    .filter((p): p is PairingRequest => p?.user === member && p.nonce === nonce);
  const unique = [...new Map(requests.map((r) => [r.publicKey, r])).values()];
  if (unique.length === 0) return <p aria-busy="true">{t('devices.waiting')}</p>;
  return (
    <ul className="plain stack">
      {unique.map((r) => (
        <Request key={r.publicKey} tenant={tenant} userId={userId} request={r} onDone={onDone} />
      ))}
    </ul>
  );
}

function Request({
  tenant,
  userId,
  request,
  onDone,
}: {
  tenant: string;
  userId: string;
  request: PairingRequest;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const name = useDisplayNames();
  const [code, setCode] = useState('');
  const known = useRuntimeState((r) => !!identityOf(r.state).keyOwner[request.publicKey]);
  useEffect(() => {
    let live = true;
    void pairingCode(request.publicKey, request.nonce).then((c) => live && setCode(c));
    return () => {
      live = false;
    };
  }, [request]);
  const approve = useAction(async () => {
    await runtime.dispatch(d.recover(userId, tenant, request.user, request.publicKey));
    onDone();
  });
  if (known) return null;
  return (
    <li className="card stack">
      <p>
        {t('recovery.compare', { name: name(request.user) })}{' '}
        <strong data-testid="recovery-code">{code}</strong>
      </p>
      <button type="button" onClick={() => void approve.run()} disabled={approve.pending || !code}>
        {t('recovery.giveAccess', { name: name(request.user) })}
      </button>
      <ErrorText error={approve.error} />
    </li>
  );
}
