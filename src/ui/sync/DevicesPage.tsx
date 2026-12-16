import { useEffect, useState, type FormEvent } from 'react';
import { addDeviceKey, identityOf } from '@/modules/identity';
import { ErrorText } from '../common/ErrorText';
import { RecoveryKitSection } from '../recovery/RecoveryKitSection';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession, useSignedIn } from '../session/SessionProvider';
import { pairingCode, pairLink } from './links';
import { useSync, useSyncStatus, type PairingRequest } from './SyncProvider';

/** This device's keys and sync settings, and pairing another device of the same person. */
export function DevicesPage() {
  const { t, tn } = useI18n();
  const { user } = useSignedIn();
  return (
    <section className="stack">
      <h1>{t('devices.title')}</h1>
      <p className="lead">{t('devices.intro')}</p>
      <p data-testid="device-count">{tn('devices.keys', user.keys.length)}</p>
      <AddDevice />
      <RecoveryKitSection />
      <SignalingForm />
    </section>
  );
}

function AddDevice() {
  const { t } = useI18n();
  const sync = useSync();
  const { user, myTenants } = useSignedIn();
  const orgs = Object.fromEntries(
    myTenants.flatMap((o) => {
      const key = sync.keyFor(o.id);
      return key ? [[o.id, key] as const] : [];
    }),
  );
  const [nonce, setNonce] = useState<string | undefined>();
  const room = Object.keys(orgs)[0];

  return (
    <section className="card stack" aria-labelledby="add-device">
      <h2 id="add-device">{t('devices.add')}</h2>
      {!room ? (
        <p className="hint">{t('devices.needsSync')}</p>
      ) : !nonce ? (
        <>
          <p>{t('devices.addHelp')}</p>
          <button type="button" onClick={() => setNonce(newId('pair', 16))}>
            {t('devices.start')}
          </button>
        </>
      ) : (
        <>
          <p>{t('devices.openLink')}</p>
          <code className="wrap" data-testid="pair-link">
            {pairLink(user.id, nonce, orgs)}
          </code>
          <p className="hint">{t('devices.linkWarning')}</p>
          <Requests tenantId={room} nonce={nonce} onDone={() => setNonce(undefined)} />
        </>
      )}
    </section>
  );
}

/** Pairing requests from devices that opened this link, with the code each one shows. */
function Requests({
  tenantId,
  nonce,
  onDone,
}: {
  tenantId: string;
  nonce: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const { user } = useSignedIn();
  const status = useSyncStatus(tenantId);
  const requests = status.others
    .map((o) => o.pairing)
    .filter((p): p is PairingRequest => p?.user === user.id && p.nonce === nonce);
  const unique = [...new Map(requests.map((r) => [r.publicKey, r])).values()];

  if (unique.length === 0) {
    return (
      <p aria-busy="true" data-testid="pair-waiting">
        {t('devices.waiting')}
      </p>
    );
  }
  return (
    <ul className="plain stack">
      {unique.map((r) => (
        <Request key={r.publicKey} request={r} onDone={onDone} />
      ))}
    </ul>
  );
}

function Request({ request, onDone }: { request: PairingRequest; onDone: () => void }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const { user } = useSignedIn();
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
    await runtime.dispatch(addDeviceKey(user.id, request.publicKey));
    onDone();
  });
  if (known) return null;
  return (
    <li className="card stack">
      <p>
        {t('devices.compare')} <strong data-testid="pair-code-approve">{code}</strong>
      </p>
      <button type="button" onClick={() => void approve.run()} disabled={approve.pending || !code}>
        {t('devices.approve')}
      </button>
      <ErrorText error={approve.error} />
    </li>
  );
}

function SignalingForm() {
  const { t } = useI18n();
  const { device } = useSession();
  const [value, setValue] = useState(
    () => device.settings.get<string[]>('sync.signaling')?.join(', ') ?? '',
  );
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    const list = value
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (list.some((v) => !/^wss?:\/\//.test(v))) throw new Error(t('devices.signalingInvalid'));
    await device.settings.set('sync.signaling', list.length ? list : undefined);
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="signaling">
      <h2 id="signaling">{t('devices.signaling')}</h2>
      <p className="hint">{t('devices.signalingHelp')}</p>
      <label>
        {t('devices.signalingServers')}
        <input
          value={value}
          placeholder="wss://…"
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <button type="submit" disabled={save.pending}>
        {t('devices.save')}
      </button>
      {saved && <p role="status">{t('devices.signalingSaved')}</p>}
      <ErrorText error={save.error} />
    </form>
  );
}
