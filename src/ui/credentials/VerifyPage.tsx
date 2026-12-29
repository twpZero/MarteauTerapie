import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  certificationUrl,
  keyFingerprint,
  readDocument,
  type SignedCredential,
} from '@/modules/credentials';
import { localDay } from '@/modules/trainers';
import { decimalHours, longDay } from '../time/period';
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

/**
 * Checks a printed document from its QR code, or an Open Badges credential's proof. Works
 * without a profile, for anyone shown one.
 */
export function VerifyPage() {
  const [params] = useSearchParams();
  const token = params.get('d');
  return token ? <DocumentCheck key={token} token={token} /> : <CredentialCheck />;
}

/** What a certificate says, straight from its signed link. */
function DocumentCheck({ token }: { token: string }) {
  const { t, locale } = useI18n();
  const [today] = useState(() => localDay(Date.now()));
  const [read, setRead] = useState<Awaited<ReturnType<typeof readDocument>> | 'pending'>('pending');
  useEffect(() => {
    let live = true;
    void readDocument(token).then((r) => live && setRead(r));
    return () => {
      live = false;
    };
  }, [token]);
  const c = typeof read === 'object' ? read.claims : undefined;
  return (
    <section className="stack narrow">
      <h1>{t('verify.documentTitle')}</h1>
      <div className="card stack" role="status" data-testid="document-result">
        {read === 'pending' ? (
          <p>{t('cred.checking')}</p>
        ) : !c || typeof read !== 'object' ? (
          <p className="error">{t('verify.documentBad')}</p>
        ) : (
          <>
            <p className="ok">{t('verify.documentOk')}</p>
            <dl className="certificate__facts">
              <dt>{t('certs.person')}</dt>
              <dd>
                <strong>{c.name}</strong>
              </dd>
              <dt>{t('certs.training')}</dt>
              <dd>{c.training}</dd>
              <dt>{t('time.cert.period')}</dt>
              <dd>
                {t('time.cert.fromTo', {
                  from: longDay(locale, c.from),
                  to: longDay(locale, c.to),
                })}
              </dd>
              <dt>{t('time.cert.duration')}</dt>
              <dd>
                {t('time.cert.hours', {
                  hours: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
                    decimalHours(c.minutes),
                  ),
                })}
              </dd>
              {c.certification && (
                <>
                  <dt>{t('certs.preparesFor')}</dt>
                  <dd>
                    <a href={certificationUrl(c.certification)} target="_blank" rel="noreferrer">
                      {c.certification}
                    </a>
                  </dd>
                </>
              )}
              {c.until && (
                <>
                  <dt>{t('renewal.until')}</dt>
                  <dd>
                    {longDay(locale, c.until)}{' '}
                    {c.until < today && (
                      <span className="tag tag--warn">{t('renewal.expired')}</span>
                    )}
                  </dd>
                </>
              )}
              <dt>{t('signin.provider')}</dt>
              <dd>{c.provider}</dd>
              <dt>{t('certs.signedOn')}</dt>
              <dd>{longDay(locale, c.signed)}</dd>
              <dt>{t('certs.reference')}</dt>
              <dd>{c.reference}</dd>
              <dt>{t('verify.fingerprint')}</dt>
              <dd>
                <code>{keyFingerprint(read.publicKey)}</code>
              </dd>
            </dl>
            <h2>{t('verify.limits')}</h2>
            <ul>
              <li>{t('verify.limitKey', { provider: c.provider })}</li>
              <li>{t('verify.limitCancelled')}</li>
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** An Open Badges credential, from its file. */
function CredentialCheck() {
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
