import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { generateSigningIdentity, type SigningIdentity } from '@/core';
import { addDeviceKey, identityOf } from '@/modules/identity';
import { tenantsOf } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { useSync } from '../sync/SyncProvider';
import { openKit, parseKit, type RecoveryKit } from './kit';

interface Opened {
  kit: RecoveryKit;
  key: SigningIdentity;
  orgs: Record<string, string>;
}

/**
 * Opened on a new device, with no profile: the kit's key adds this device's own key to the
 * account, once the organisation's devices have sent the account here.
 */
export function RecoverPage() {
  const { t } = useI18n();
  const sync = useSync();
  const { localProfiles } = useSession();
  const [kit, setKit] = useState<RecoveryKit>();
  const [kitError, setKitError] = useState<string>();
  const [passphrase, setPassphrase] = useState('');
  const [opened, setOpened] = useState<Opened>();
  const open = useAction(async () => {
    if (!kit) return;
    const content = await openKit(kit, passphrase).catch(() => {
      throw new Error(t('recover.wrongPassphrase'));
    });
    await Promise.all(Object.entries(content.orgs).map(([org, key]) => sync.enable(org, key)));
    setOpened({ kit, ...content });
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void open.run();
  };
  const choose = async (file: File | undefined) => {
    if (!file) return;
    const read = parseKit(await file.text());
    setKit(read);
    setKitError(read ? undefined : t('recover.notKit', { name: file.name }));
  };

  if (kit && localProfiles.some((p) => p.id === kit.user)) {
    return (
      <section className="card narrow stack">
        <h1>{t('recover.title')}</h1>
        <p>{t('recover.already', { name: kit.name })}</p>
        <Link to="/">{t('nav.home')}</Link>
      </section>
    );
  }
  return (
    <section className="card narrow stack">
      <h1>{t('recover.title')}</h1>
      {opened ? (
        <Recovering opened={opened} />
      ) : (
        <>
          <p className="lead">{t('recover.intro')}</p>
          <form className="stack" onSubmit={submit} aria-label={t('recover.title')}>
            <label>
              {t('recover.kit')}
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => void choose(e.target.files?.[0])}
              />
            </label>
            {kit && <p className="hint">{t('recover.kitOf', { name: kit.name })}</p>}
            {kitError && (
              <p role="alert" className="error">
                {kitError}
              </p>
            )}
            <label>
              {t('recovery.passphrase')}
              <input
                type="password"
                autoComplete="current-password"
                required
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
              />
            </label>
            <button type="submit" disabled={!kit || open.pending} aria-busy={open.pending}>
              {open.pending ? t('recover.opening') : t('recover.submit')}
            </button>
            <ErrorText error={open.error} />
          </form>
          <p className="hint">{t('recover.noKit')}</p>
        </>
      )}
    </section>
  );
}

function Recovering({ opened }: { opened: Opened }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const navigate = useNavigate();
  const { adoptProfile, switchTenant } = useSession();
  const { kit, key, orgs } = opened;
  const account = useRuntimeState((r) => identityOf(r.state).users[kit.user]);
  const firstOrg = useRuntimeState((r) => tenantsOf(r.state, kit.user)[0]?.id);
  const [failed, setFailed] = useState<string | null>(null);
  const ready = account?.recovery?.publicKey === key.publicKey;
  // A newer kit was made after this one: this one no longer works.
  const replaced = !!account?.recovery && !ready && account.recovery.at > kit.created;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void (async () => {
      const device = await generateSigningIdentity();
      if (cancelled) return;
      await runtime.dispatch(addDeviceKey(kit.user, device.publicKey, 'kit'), { signer: key });
      await adoptProfile(kit.user, device);
      await switchTenant(Object.keys(orgs)[0] ?? firstOrg);
      void navigate('/');
    })().catch((e: unknown) => setFailed(String(e)));
    return () => {
      cancelled = true;
    };
    // Runs once the account has arrived; the rest doesn't change meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (replaced) return <p role="alert">{t('recover.replaced')}</p>;
  return (
    <>
      <p aria-busy="true">
        {ready ? t('recover.adding', { name: kit.name }) : t('recover.waiting', { name: kit.name })}
      </p>
      <ErrorText error={failed} />
    </>
  );
}
