import { useState, type FormEvent } from 'react';
import { tenancyDrafts as d, type Affiliation, type Tenant } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime } from '../runtime/RuntimeProvider';
import { claimLink } from '../sync/links';
import { useSync, useSyncStatus } from '../sync/SyncProvider';

/**
 * Attendees who don't use the platform yet: staff add them by name so they appear in
 * groups, registers and evaluations, and send them a link to claim the account later.
 */
export function Guests({ tenant, userId }: { tenant: Tenant; userId: string }) {
  const { t, locale } = useI18n();
  const runtime = useRuntime();
  const sync = useSync();
  const synced = useSyncStatus(tenant.id).link !== 'off';
  const key = synced ? sync.keyFor(tenant.id) : undefined;
  const [name, setName] = useState('');
  const [affiliation, setAffiliation] = useState<Affiliation>('internal');
  // The code is only known right after it is made: the log keeps its hash.
  const [link, setLink] = useState<{ guest: string; name: string; code: string }>();

  const add = useAction(async () => {
    const guest = newId('guest', 16);
    const code = newId('claim', 20);
    await runtime.dispatch(d.addGuest(userId, tenant.id, guest, { name, affiliation, code }));
    setLink({ guest, name: name.trim(), code });
    setName('');
  });
  const relink = useAction(async (guest: string, guestName: string) => {
    const code = newId('claim', 20);
    await runtime.dispatch(d.relinkGuest(userId, tenant.id, guest, code));
    setLink({ guest, name: guestName, code });
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void add.run();
  };
  const guests = Object.values(tenant.members)
    .flatMap((m) => (m.guest ? [{ id: m.userId, ...m.guest }] : []))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'medium' });

  return (
    <section className="stack" aria-labelledby="guests">
      <h2 id="guests">{t('guests.title')}</h2>
      <p className="hint">{t('guests.help')}</p>
      <form className="card inline" onSubmit={submit} aria-label={t('guests.add')}>
        <label>
          {t('guests.name')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            autoComplete="off"
          />
        </label>
        <label>
          {t('org.inviteAffiliation')}
          <select
            value={affiliation}
            onChange={(e) => setAffiliation(e.target.value as Affiliation)}
          >
            <option value="internal">{t('affiliation.internal')}</option>
            <option value="external">{t('affiliation.external')}</option>
          </select>
        </label>
        <button type="submit" disabled={add.pending || !name.trim()}>
          {t('guests.add')}
        </button>
        <ErrorText error={add.error} />
      </form>
      {link && (
        <div className="token stack" role="status">
          {key ? (
            <>
              <p>{t('guests.linkReady', { name: link.name })}</p>
              <code className="wrap" data-testid="claim-link">
                {claimLink(tenant.id, link.guest, link.code, key)}
              </code>
              <p className="hint">{t('guests.linkWarning')}</p>
            </>
          ) : (
            <p className="hint">{t('guests.needsSync', { name: link.name })}</p>
          )}
        </div>
      )}
      {guests.length === 0 ? (
        <p className="muted">{t('guests.none')}</p>
      ) : (
        <ul className="plain">
          {guests.map((g) => (
            <li key={g.id} className="row">
              <span>{g.name}</span>
              <span className="muted">{t('guests.addedOn', { date: day(g.at) })}</span>
              <button
                type="button"
                className="secondary"
                aria-label={t('guests.relinkFor', { name: g.name })}
                onClick={() => void relink.run(g.id, g.name)}
                disabled={relink.pending}
              >
                {t('guests.relink')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={relink.error} />
    </section>
  );
}
