import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { inviteUsable, tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSignedIn } from '../session/SessionProvider';
import { useSync, useSyncStatus } from './SyncProvider';

/**
 * Opened from an invite link. Connects to the organisation's room with the key in the
 * link, waits for a member's device to share the organisation, then lets the person join.
 */
export function JoinPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const org = params.get('org') ?? '';
  const code = params.get('code') ?? '';
  const key = params.get('key') ?? '';
  if (!org || !code || !key) {
    return (
      <section className="card narrow stack">
        <h1>{t('join.title')}</h1>
        <p role="alert">{t('join.badLink')}</p>
        <Link to="/">{t('common.back')}</Link>
      </section>
    );
  }
  return <Join org={org} code={code} sharedKey={key} />;
}

function Join({ org, code, sharedKey }: { org: string; code: string; sharedKey: string }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const navigate = useNavigate();
  const sync = useSync();
  const { user, switchTenant } = useSignedIn();
  const status = useSyncStatus(org);
  const [failed, setFailed] = useState<string | null>(null);
  const tenant = useRuntimeState((r) => tenancyOf(r.state).tenants[org]);
  const usable = tenant ? inviteUsable(tenant.invites[code], new Date().toISOString()) : false;
  const member = !!tenant?.members[user.id];

  useEffect(() => {
    // Members need this profile's public key and name to accept its events.
    sync.introduce(org, user.id);
    sync.enable(org, sharedKey).catch((e: unknown) => setFailed(String(e)));
  }, [sync, org, sharedKey, user.id]);

  const join = useAction(async () => {
    if (!member) await runtime.dispatch(tenancyDrafts.join(user.id, org, code));
    await switchTenant(org);
    void navigate('/');
  });

  return (
    <section className="card narrow stack">
      <h1>{tenant ? t('join.titleNamed', { name: tenant.name }) : t('join.title')}</h1>
      <ErrorText error={failed} />
      {!tenant ? (
        <p aria-busy="true" data-testid="join-status">
          {status.link === 'live' ? t('join.receiving') : t('join.waiting')}
        </p>
      ) : member ? (
        <p>{t('join.already')}</p>
      ) : usable ? (
        <p>{t('join.ready')}</p>
      ) : (
        <p role="alert">{t('join.unusable')}</p>
      )}
      {tenant && (member || usable) && (
        <button type="button" onClick={() => void join.run()} disabled={join.pending}>
          {member ? t('join.open') : t('join.join')}
        </button>
      )}
      <ErrorText error={join.error} />
      <p className="hint">{t('join.help')}</p>
    </section>
  );
}
