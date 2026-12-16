import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { credentialDrafts, issuerOf, requestFor, type CredentialKind } from '@/modules/credentials';
import type { Award, Badge } from '@/modules/recognition';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { downloadJson, verifyCredential } from './proofs';
import { RecipientFields, useRecipient } from './Recipient';

/** The current request for an award, if any: a later award needs a new one. */
export function useCredentialRequest(kind: CredentialKind, id: string, award: string) {
  const { tenantId, userId } = useOrg();
  const issuer = useRuntimeState((r) => issuerOf(r.state, tenantId));
  const request = useRuntimeState((r) => requestFor(r.state, tenantId, userId, id, kind));
  return { issuer, current: request?.award === award ? request : undefined };
}

/**
 * Where a credential stands for one award: a button to ask for it, waiting for the
 * issuing device, or ready to download.
 */
export function CredentialState({
  kind,
  id,
  award,
  name,
  recipient,
}: {
  kind: CredentialKind;
  id: string;
  award: string;
  name: string;
  recipient: ReturnType<typeof useRecipient>;
}) {
  const { t } = useI18n();
  const runtime = useRuntime();
  const { tenantId, userId } = useOrg();
  const { issuer, current } = useCredentialRequest(kind, id, award);
  const ask = useAction(async () =>
    runtime.dispatch(
      credentialDrafts.request(userId, tenantId, newId('cred'), id, award, {
        kind,
        recipient: await recipient.build(),
      }),
    ),
  );
  if (!issuer) return <p className="muted">{t('cred.noIssuer')}</p>;
  if (!current) {
    return (
      <>
        <button
          type="button"
          onClick={() => void ask.run()}
          disabled={ask.pending || !recipient.ready}
          aria-label={kind === 'badge' ? undefined : t('cred.requestFor', { name })}
        >
          {t('cred.request')}
        </button>
        <ErrorText error={ask.error} />
      </>
    );
  }
  if (!current.issued) {
    return (
      <p aria-busy="true" data-testid="credential-pending">
        {t('cred.pending')}
      </p>
    );
  }
  return <Issued credential={current.issued.credential} name={name} named={kind !== 'badge'} />;
}

/** On a badge you hold: get it as an Open Badges credential to keep or show elsewhere. */
export function CredentialPanel({ badge, award }: { badge: Badge; award: Award }) {
  const { t } = useI18n();
  const recipient = useRecipient();
  const { issuer, current } = useCredentialRequest('badge', badge.id, award.event);
  return (
    <section className="card stack" aria-labelledby="credential">
      <h2 id="credential">{t('cred.title')}</h2>
      <p className="hint">{t('cred.intro')}</p>
      {issuer && !current && <RecipientFields recipient={recipient} />}
      <CredentialState
        kind="badge"
        id={badge.id}
        award={award.event}
        name={badge.name}
        recipient={recipient}
      />
    </section>
  );
}

function Issued({
  credential,
  name,
  named,
}: {
  credential: unknown;
  name: string;
  /** In a list: the button says which credential it downloads */
  named: boolean;
}) {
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
        <button
          type="button"
          onClick={() => downloadJson(file, credential)}
          aria-label={named ? t('cred.downloadFor', { name }) : undefined}
        >
          {t('cred.download')}
        </button>
        <Link to="/verify">{t('cred.verifyLink')}</Link>
      </div>
    </>
  );
}
