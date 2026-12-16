import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { identityOf } from '@/modules/identity';
import { claimHash, tenancyOf } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { useSync, useSyncStatus } from './SyncProvider';

/**
 * Opened from a claim link: an attendee takes over the account staff kept for them,
 * with everything already recorded under it (groups, attendance, evaluations).
 */
export function ClaimPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const org = params.get('org') ?? '';
  const guest = params.get('guest') ?? '';
  const code = params.get('code') ?? '';
  const key = params.get('key') ?? '';
  if (!org || !guest || !code || !key) {
    return (
      <section className="card narrow stack">
        <h1>{t('claim.title')}</h1>
        <p role="alert">{t('claim.badLink')}</p>
        <Link to="/">{t('common.back')}</Link>
      </section>
    );
  }
  return <Claim org={org} guest={guest} code={code} sharedKey={key} />;
}

function Claim({
  org,
  guest,
  code,
  sharedKey,
}: {
  org: string;
  guest: string;
  code: string;
  sharedKey: string;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const sync = useSync();
  const { createProfile, switchTenant } = useSession();
  const status = useSyncStatus(org);
  const [failed, setFailed] = useState<string | null>(null);
  const tenant = useRuntimeState((r) => tenancyOf(r.state).tenants[org]);
  const waiting = tenant?.members[guest]?.guest;
  const taken = useRuntimeState((r) => !!identityOf(r.state).users[guest]);
  const valid = !!waiting && waiting.claimHash === claimHash(code);
  // Starts from the name staff gave; the person can change it.
  const [edited, setName] = useState<string>();
  const name = edited ?? waiting?.name ?? '';

  useEffect(() => {
    sync.enable(org, sharedKey).catch((e: unknown) => setFailed(String(e)));
  }, [sync, org, sharedKey]);

  const claim = useAction(async () => {
    await createProfile(name.trim(), { userId: guest, tenant: org, code });
    // The others need this account's public key and name to accept its events.
    sync.introduce(org, guest);
    await switchTenant(org);
    void navigate('/');
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void claim.run();
  };

  return (
    <section className="card narrow stack">
      <h1>{tenant ? t('claim.titleNamed', { name: tenant.name }) : t('claim.title')}</h1>
      <ErrorText error={failed} />
      {taken ? (
        <>
          <p role="alert">{t('claim.taken')}</p>
          <Link to="/">{t('common.back')}</Link>
        </>
      ) : !tenant || !waiting ? (
        <p aria-busy="true" data-testid="claim-status">
          {status.link === 'live' ? t('join.receiving') : t('join.waiting')}
        </p>
      ) : !valid ? (
        <p role="alert">{t('claim.replaced')}</p>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p>{t('claim.ready', { name: waiting.name })}</p>
          <label>
            {t('onboarding.displayName')}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              autoComplete="name"
            />
          </label>
          <button type="submit" disabled={claim.pending || !name.trim()}>
            {t('claim.submit')}
          </button>
          <ErrorText error={claim.error} />
        </form>
      )}
      <p className="hint">{t('claim.help')}</p>
    </section>
  );
}
