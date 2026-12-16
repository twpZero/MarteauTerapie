import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { identityOf, recoveriesOf, setRecoveryKey } from '@/modules/identity';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSignedIn } from '../session/SessionProvider';
import { useSync } from '../sync/SyncProvider';
import { createKit, kitFileName, MIN_PASSPHRASE, type RecoveryKit } from './kit';

/** Making a recovery kit, and the recoveries of this account. */
export function RecoveryKitSection() {
  const { t, locale } = useI18n();
  const runtime = useRuntime();
  const sync = useSync();
  const { user, myTenants } = useSignedIn();
  const name = useDisplayNames();
  const current = useRuntimeState((r) => identityOf(r.state).users[user.id]?.recovery);
  const recoveries = useRuntimeState((r) => recoveriesOf(r.state, [user.id]));
  const [passphrase, setPassphrase] = useState('');
  const [again, setAgain] = useState('');
  const [kit, setKit] = useState<RecoveryKit>();
  const make = useAction(async () => {
    if (passphrase !== again) throw new Error(t('recovery.mismatch'));
    const orgs = Object.fromEntries(
      myTenants.flatMap((o) => {
        const key = sync.keyFor(o.id);
        return key ? [[o.id, key] as const] : [];
      }),
    );
    const made = await createKit(user, orgs, passphrase);
    await runtime.dispatch(setRecoveryKey(user.id, made.publicKey));
    setKit(made.kit);
    setPassphrase('');
    setAgain('');
  });
  const url = useMemo(
    () =>
      kit
        ? URL.createObjectURL(
            new Blob([JSON.stringify(kit, null, 2)], { type: 'application/json' }),
          )
        : undefined,
    [kit],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void make.run();
  };
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'long' });

  return (
    <section className="card stack" aria-labelledby="recovery-kit">
      <h2 id="recovery-kit">{t('recovery.kit')}</h2>
      <p>{current ? t('recovery.kitMade', { date: day(current.at) }) : t('recovery.noKit')}</p>
      {kit && url ? (
        <div className="stack" role="status">
          <p>{t('recovery.ready')}</p>
          <p>
            <a className="button" href={url} download={kitFileName(user.displayName)}>
              {t('recovery.download')}
            </a>
          </p>
          <p className="hint">{t('recovery.keepApart')}</p>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} aria-label={t('recovery.make')}>
          <p className="hint">{t('recovery.passphraseHelp', { min: MIN_PASSPHRASE })}</p>
          <label>
            {t('recovery.passphrase')}
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSPHRASE}
              required
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
            />
          </label>
          <label>
            {t('recovery.passphraseAgain')}
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSPHRASE}
              required
              value={again}
              onChange={(e) => setAgain(e.target.value)}
            />
          </label>
          {current && <p className="hint">{t('recovery.replaces')}</p>}
          <button type="submit" disabled={make.pending} aria-busy={make.pending}>
            {current ? t('recovery.makeNew') : t('recovery.make')}
          </button>
          <ErrorText error={make.error} />
        </form>
      )}
      <h3>{t('recovery.log')}</h3>
      {recoveries.length === 0 ? (
        <p className="hint">{t('recovery.none')}</p>
      ) : (
        <ul>
          {recoveries.map((r) => (
            <li key={r.event}>
              {r.via === 'kit'
                ? t('recovery.byKit', { date: day(r.at) })
                : t('recovery.byAdmin', { date: day(r.at), admin: name(r.by) })}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
