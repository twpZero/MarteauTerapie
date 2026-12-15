import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { credentialDrafts, issuerOf, requestFor } from '@/modules/credentials';
import type { Award, Badge } from '@/modules/recognition';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { downloadJson, verifyCredential } from './proofs';

/** On a badge you hold: get it as an Open Badges credential to keep or show elsewhere. */
export function CredentialPanel({ badge, award }: { badge: Badge; award: Award }) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const { tenantId, userId } = useOrg();
  const issuer = useRuntimeState((r) => issuerOf(r.state, tenantId));
  const request = useRuntimeState((r) => requestFor(r.state, tenantId, userId, badge.id));
  const current = request?.award === award.event ? request : undefined;
  const ask = useAction(() =>
    runtime.dispatch(
      credentialDrafts.request(userId, tenantId, newId('cred'), badge.id, award.event),
    ),
  );

  return (
    <section className="card stack" aria-labelledby="credential">
      <h2 id="credential">{t('cred.title')}</h2>
      <p className="hint">{t('cred.intro')}</p>
      {!issuer ? (
        <p className="muted">{t('cred.noIssuer')}</p>
      ) : !current ? (
        <>
          <button type="button" onClick={() => void ask.run()} disabled={ask.pending}>
            {t('cred.request')}
          </button>
          <ErrorText error={ask.error} />
        </>
      ) : !current.issued ? (
        <p aria-busy="true" data-testid="credential-pending">
          {t('cred.pending')}
        </p>
      ) : (
        <Issued credential={current.issued.credential} name={badge.name} />
      )}
    </section>
  );
}

function Issued({ credential, name }: { credential: unknown; name: string }) {
  const { t } = useI18n();
  const [checked, setChecked] = useState<{ for: unknown; ok: boolean } | undefined>();
  useEffect(() => {
    void verifyCredential(credential).then((v) => setChecked({ for: credential, ok: v.ok }));
  }, [credential]);
  const ok = checked && checked.for === credential ? checked.ok : undefined;
  const file = `${name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.credential.json`;
  return (
    <>
      <p role="status" data-testid="credential-status">
        {ok === undefined ? t('cred.checking') : ok ? t('cred.verified') : t('cred.invalid')}
      </p>
      <div className="inline">
        <button type="button" onClick={() => downloadJson(file, credential)}>
          {t('cred.download')}
        </button>
        <Link to="/verify">{t('cred.verifyLink')}</Link>
      </div>
    </>
  );
}
