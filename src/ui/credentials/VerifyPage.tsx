import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { SignedCredential } from '@/modules/credentials';
import { useAction } from '../common/useAction';
import { ErrorText } from '../common/ErrorText';
import { useI18n } from '../i18n/I18nProvider';
import { verifyCredential, type CheckFailure } from './proofs';

interface Result {
  ok: boolean;
  reason?: CheckFailure;
  credential?: Partial<SignedCredential> & {
    name?: string;
    validFrom?: string;
    credentialSubject?: {
      id?: string;
      achievement?: { name?: string; description?: string };
      identifier?: { identityType?: string; identityHash?: string; hashed?: boolean }[];
    };
  };
}

/** Checks an Open Badges credential's proof. Works without a profile, for anyone shown one. */
export function VerifyPage() {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | undefined>();

  const check = useAction(async () => {
    let doc: unknown;
    try {
      doc = JSON.parse(text);
    } catch {
      throw new Error(t('verify.notJson'));
    }
    const v = await verifyCredential(doc);
    setResult(
      v.ok
        ? { ok: true, credential: doc as Result['credential'] }
        : { ok: false, reason: v.reason },
    );
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void check.run();
  };
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setText(await file.text());
    setResult(undefined);
  };

  const c = result?.credential;
  const ids = c?.credentialSubject?.identifier ?? [];
  const named = ids.find((x) => x.identityType === 'name' && !x.hashed)?.identityHash;
  const email = ids.some((x) => x.identityType === 'emailAddress' && x.hashed);
  return (
    <section className="stack narrow">
      <h1>{t('verify.title')}</h1>
      <p className="lead">{t('verify.intro')}</p>
      <form className="card stack" onSubmit={submit}>
        <label>
          {t('verify.file')}
          <input type="file" accept=".json,application/json" onChange={(e) => void pick(e)} />
        </label>
        <label>
          {t('verify.paste')}
          <textarea
            rows={8}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setResult(undefined);
            }}
            required
          />
        </label>
        <button type="submit" disabled={check.pending}>
          {t('verify.check')}
        </button>
        <ErrorText error={check.error} />
      </form>
      {result && (
        <div className="card stack" role="status" data-testid="verify-result">
          {result.ok && c ? (
            <>
              <p className="ok">{t('verify.valid')}</p>
              <dl className="facts">
                <dt>{t('verify.achievement')}</dt>
                <dd>{c.credentialSubject?.achievement?.name ?? c.name}</dd>
                <dt>{t('verify.issuer')}</dt>
                <dd>
                  {c.issuer?.name} <code className="wrap">{c.issuer?.id}</code>
                </dd>
                <dt>{t('verify.subject')}</dt>
                <dd>
                  {named && <strong>{named} </strong>}
                  <code className="wrap">{c.credentialSubject?.id}</code>
                  {email && <span className="hint"> · {t('verify.hashedEmail')}</span>}
                </dd>
                <dt>{t('verify.since')}</dt>
                <dd>{c.validFrom && new Date(c.validFrom).toLocaleDateString()}</dd>
              </dl>
              <p className="hint">{t('verify.trust')}</p>
            </>
          ) : (
            <p className="error">{t(`verify.reason.${result.reason ?? 'invalid'}`)}</p>
          )}
        </div>
      )}
    </section>
  );
}
