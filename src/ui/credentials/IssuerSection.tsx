import { generateSigningIdentity } from '@/core';
import { credentialDrafts, issuerOf, keyFingerprint, pendingRequests } from '@/modules/credentials';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { issuerKeyName } from './proofs';

/** Makes the organisation's key on this device. */
export function useIssuerSetup(tenantId: string, userId: string) {
  const runtime = useRuntime();
  const { device } = useSession();
  return useAction(async () => {
    // A key of its own, never a profile key: it can be replaced without touching anyone.
    const key = await generateSigningIdentity();
    await device.keys.save(issuerKeyName(tenantId), key);
    await runtime.dispatch(credentialDrafts.createIssuer(userId, tenantId, key.publicKey));
  });
}

/** Integrations page: the organisation's badge issuer key and the requests waiting for it. */
export function IssuerSection({ tenantId, userId }: { tenantId: string; userId: string }) {
  const { t, tn } = useI18n();
  const name = useDisplayNames();
  const { device } = useSession();
  const issuer = useRuntimeState((r) => issuerOf(r.state, tenantId));
  const pending = useRuntimeState((r) => pendingRequests(r.state, tenantId).length);
  const here = !!issuer && device.keys.get(issuerKeyName(tenantId))?.publicKey === issuer.publicKey;

  const setUp = useIssuerSetup(tenantId, userId);

  return (
    <section className="card stack" aria-labelledby="issuer">
      <h2 id="issuer">{t('cred.issuerTitle')}</h2>
      <p className="hint">{t('cred.issuerIntro')}</p>
      {issuer && (
        <dl className="facts">
          <dt>{t('cred.issuerId')}</dt>
          <dd>
            <code className="wrap" data-testid="issuer-did">
              {issuer.did}
            </code>
          </dd>
          <dt>{t('verify.fingerprint')}</dt>
          <dd>
            <code data-testid="issuer-fingerprint">{keyFingerprint(issuer.publicKey)}</code>
            <span className="hint file-piece__who">{t('cred.publishFingerprint')}</span>
          </dd>
          <dt>{t('cred.issuerSince')}</dt>
          <dd>
            {t('cred.issuerBy', {
              name: name(issuer.createdBy),
              date: new Date(issuer.at).toLocaleDateString(),
            })}
          </dd>
          <dt>{t('cred.pendingTitle')}</dt>
          <dd data-testid="pending-count">{tn('cred.pendingCount', pending)}</dd>
        </dl>
      )}
      {issuer && <p role="status">{here ? t('cred.keyHere') : t('cred.keyElsewhere')}</p>}
      {(!issuer || !here) && (
        <>
          {issuer && <p className="hint">{t('cred.replaceHelp')}</p>}
          <button type="button" onClick={() => void setUp.run()} disabled={setUp.pending}>
            {issuer ? t('cred.replace') : t('cred.setUp')}
          </button>
        </>
      )}
      <ErrorText error={setUp.error} />
    </section>
  );
}
