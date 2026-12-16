import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { generateSigningIdentity, type SigningIdentity } from '@/core';
import { identityOf } from '@/modules/identity';
import { ErrorText } from '../common/ErrorText';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { pairingCode, parseOrgs } from './links';
import { useSetPairing, useSync } from './SyncProvider';

/**
 * Opened on a new device from a pairing link. This device makes its own key (it never
 * leaves the device), asks to be added to the profile, and shows a code to compare.
 */
export function PairPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const user = params.get('user') ?? '';
  const nonce = params.get('nonce') ?? '';
  const orgsParam = params.getAll('org').join('|');
  const orgs = useMemo(() => parseOrgs(orgsParam ? orgsParam.split('|') : []), [orgsParam]);
  const recovery = params.get('recovery') === '1';
  const { localProfiles } = useSession();

  if (!user || !nonce || Object.keys(orgs).length === 0) {
    return (
      <section className="card narrow stack">
        <h1>{t('pair.title')}</h1>
        <p role="alert">{t('pair.badLink')}</p>
        <Link to="/">{t('common.back')}</Link>
      </section>
    );
  }
  if (localProfiles.some((p) => p.id === user)) {
    return (
      <section className="card narrow stack">
        <h1>{t('pair.title')}</h1>
        <p>{t('pair.already')}</p>
        <Link to="/">{t('nav.home')}</Link>
      </section>
    );
  }
  return <Pair user={user} nonce={nonce} orgs={orgs} recovery={recovery} />;
}

function Pair({
  user,
  nonce,
  orgs,
  recovery,
}: {
  user: string;
  nonce: string;
  orgs: Record<string, string>;
  /** Approved by an administrator rather than by another device of the person. */
  recovery: boolean;
}) {
  const { t } = useI18n();
  const sync = useSync();
  const setPairing = useSetPairing();
  const navigate = useNavigate();
  const { adoptProfile, switchTenant } = useSession();
  const [identity, setIdentity] = useState<SigningIdentity | undefined>();
  const [code, setCode] = useState('');
  const [failed, setFailed] = useState<string | null>(null);
  const publicKey = identity?.publicKey;
  const approved = useRuntimeState(
    (r) => !!publicKey && identityOf(r.state).keyOwner[publicKey] === user,
  );
  const name = useRuntimeState((r) => identityOf(r.state).users[user]?.displayName);

  useEffect(() => {
    let live = true;
    void generateSigningIdentity().then(
      (id) => live && setIdentity(id),
      (e: unknown) => live && setFailed(String(e)),
    );
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!publicKey) return;
    let live = true;
    void pairingCode(publicKey, nonce).then((c) => live && setCode(c));
    Promise.all(Object.entries(orgs).map(([org, key]) => sync.enable(org, key))).catch(
      (e: unknown) => live && setFailed(String(e)),
    );
    setPairing({ user, nonce, publicKey });
    return () => {
      live = false;
      setPairing(undefined);
    };
  }, [publicKey, nonce, orgs, user, sync, setPairing]);

  useEffect(() => {
    if (!approved || !identity) return;
    void (async () => {
      setPairing(undefined);
      await adoptProfile(user, identity);
      await switchTenant(Object.keys(orgs)[0]);
      void navigate('/');
    })().catch((e: unknown) => setFailed(String(e)));
  }, [approved, identity, user, orgs, adoptProfile, switchTenant, setPairing, navigate]);

  return (
    <section className="card narrow stack">
      <h1>{name ? t('pair.titleNamed', { name }) : t('pair.title')}</h1>
      <p>{recovery ? t('pair.recoveryHelp') : t('pair.help')}</p>
      <p className="pair-code" aria-live="polite">
        {t('pair.code')} <strong data-testid="pair-code">{code || '…'}</strong>
      </p>
      <p aria-busy="true">{name ? t('pair.waitingApproval') : t('pair.connecting')}</p>
      <ErrorText error={failed} />
    </section>
  );
}
