import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { learnersInScope } from '@/modules/stats';
import {
  certificateBatches,
  certificateReference,
  inForce,
  providerReady,
  standingOf,
  validUntil,
  type Certificate,
  type CertificateBatch,
} from '@/modules/timekeeping';
import { localDay } from '@/modules/trainers';
import { downloadText, fileSlug, toCsv } from '../common/csv';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useReaderState } from '../translate/useReading';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { ProviderForm, useTimeRights } from '../time/parts';
import { decimalHours, duration, longDay } from '../time/period';
import { ToCertify } from './ChooseTraining';
import { Dates } from './Dates';
import { CheckSetup } from './DocumentCheck';
import { Requests } from './Requests';
import { searchBatches, statusOf } from './registry';

const PAGE = 30;

/** Every certificate the viewer may see: found by name, training, reference or employer. */
export function CertificatesPage() {
  const rights = useTimeRights();
  return rights.team ? <TeamCertificates /> : <MyCertificatesPage />;
}

function useCertificateName() {
  const official = useOfficialName();
  return (c: Certificate) => c.learnerName ?? official(c.learner);
}

function TeamCertificates() {
  const { t, tn, locale } = useI18n();
  const { tenantId, tenant } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const nameOf = useCertificateName();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const year = params.get('year') ?? '';
  const [shown, setShown] = useState(PAGE);
  const all = useReaderState((r) =>
    certificateBatches(
      r.state,
      tenantId,
      // Those who left keep their certificates: whoever sees everyone finds them too
      scope.all ? undefined : learnersInScope(r.state, tenantId, scope),
    ),
  );
  const ready = useRuntimeState((r) => providerReady(r.state, tenantId));
  const years = [...new Set(all.flatMap((b) => b.certificates.map((c) => c.at.slice(0, 4))))]
    .sort()
    .reverse();
  const found = searchBatches(all, query, year, nameOf);
  const count = found.reduce((n, b) => n + b.certificates.length, 0);
  const set = (key: string, value: string) => {
    setShown(PAGE);
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const exportCsv = () =>
    downloadText(
      `${fileSlug(t('certs.title'), tenant.name, year)}.csv`,
      toCsv(
        [
          [
            t('certs.reference'),
            t('certs.person'),
            t('certs.training'),
            t('time.cert.nature'),
            t('time.from'),
            t('time.to'),
            t('time.realisedHours'),
            t('time.modality'),
            t('certs.employer'),
            t('certs.signedOn'),
            t('certs.status'),
          ],
          ...found.flatMap((b) =>
            b.certificates.map((c) => [
              certificateReference(c.id),
              nameOf(c),
              b.title,
              t(`certs.nature.${c.nature ?? 'training'}`),
              c.from,
              c.to,
              decimalHours(c.minutes),
              t(`time.modality.${c.modality}`),
              c.employer ?? '',
              c.at.slice(0, 10),
              t(`certs.status.${statusOf(c)}`),
            ]),
          ),
        ],
        locale,
      ),
    );

  return (
    <section className="stack">
      <h1>{t('certs.title')}</h1>
      <p className="muted">{t('certs.intro')}</p>
      <p>
        <Link to="/certificates/new">{t('certs.chooseTitle')}</Link>
        {all.length > 0 && (
          <>
            {' · '}
            <Link to="/certificates/register">{t('renewal.title')}</Link>
          </>
        )}
        {rights.certifies && (
          <>
            {' · '}
            <Link to="/certificates/report">{t('report.title')}</Link>
          </>
        )}
      </p>
      {rights.certifies && !ready && <ProviderForm open />}
      <CheckSetup />
      <Requests />
      <ToCertify />
      {all.length === 0 ? (
        <p className="card">{t('certs.empty')}</p>
      ) : (
        <>
          <h2>{t('certs.issued')}</h2>
          <search className="inline cert-search">
            <label className="grow">
              {t('certs.search')}
              <input
                type="search"
                value={query}
                placeholder={t('certs.searchHint')}
                onChange={(e) => set('q', e.target.value)}
              />
            </label>
            {years.length > 1 && (
              <label>
                {t('certs.year')}
                <select value={year} onChange={(e) => set('year', e.target.value)}>
                  <option value="">{t('certs.allYears')}</option>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
            )}
          </search>
          <p role="status" className="muted">
            {tn('certs.found', count)}
          </p>
          <ul className="plain stack">
            {found.slice(0, shown).map((b) => (
              <li key={b.key} className="card cert-batch">
                <Batch batch={b} nameOf={nameOf} open={!!query.trim()} />
              </li>
            ))}
          </ul>
          <div className="inline">
            {found.length > shown && (
              <button type="button" className="secondary" onClick={() => setShown(shown + PAGE)}>
                {t('certs.more')}
              </button>
            )}
            {found.length > 0 && (
              <button type="button" className="secondary" onClick={exportCsv}>
                {t('certs.exportCsv')}
              </button>
            )}
          </div>
        </>
      )}
      {rights.certifies && ready && <ProviderForm />}
    </section>
  );
}

/** One training: its people in a fold, or the person directly when there is only one. */
function Batch({
  batch,
  nameOf,
  open,
}: {
  batch: CertificateBatch;
  nameOf: (c: Certificate) => string;
  open: boolean;
}) {
  const { t, tn, locale } = useI18n();
  const people = [...batch.certificates].sort((a, b) => nameOf(a).localeCompare(nameOf(b), locale));
  const valid = people.filter(inForce);
  const employers = [...new Set(valid.flatMap((c) => c.employer ?? []))].sort((a, b) =>
    a.localeCompare(b, locale),
  );
  const files = valid[0] && (
    <p className="cert-files">
      <Link to={`/certificates/file?certificate=${valid[0].id}`}>{t('file.open')}</Link>
      {employers.map((employer) => (
        <Link
          key={employer}
          to={`/certificates/employer?of=${valid[0]!.id}&employer=${encodeURIComponent(employer)}`}
        >
          {t('file.employerOpen', { employer })}
        </Link>
      ))}
    </p>
  );
  const facts = (
    <span className="muted">
      <Dates from={batch.from} to={batch.to} /> ·{' '}
      {t('time.signedOn', { date: longDay(locale, batch.at) })}
    </span>
  );
  if (people.length === 1)
    return (
      <div className="cert-one">
        <strong>{batch.title}</strong> {facts}
        <Person certificate={people[0]!} name={nameOf(people[0]!)} />
        {files}
      </div>
    );
  // A search opens what it found; the key lets the fold follow it
  return (
    <details key={String(open)} open={open}>
      <summary>
        <strong>{batch.title}</strong> · {tn('certs.people', people.length)} {facts}
      </summary>
      <ul className="plain cert-people">
        {people.map((c) => (
          <li key={c.id}>
            <Person certificate={c} name={nameOf(c)} />
          </li>
        ))}
      </ul>
      {valid.length > 1 && (
        <Link className="button secondary" to={`/certificates/print?of=${valid[0]!.id}`}>
          {tn('certs.printAll', valid.length)}
        </Link>
      )}
      {files}
    </details>
  );
}

function Person({ certificate: c, name }: { certificate: Certificate; name: string }) {
  const { t } = useI18n();
  const status = statusOf(c);
  return (
    <span className="cert-person">
      <Link to={`/certificates/${c.id}`}>{name}</Link>
      <span className="muted">
        {duration(c.minutes)}
        {c.employer ? ` · ${c.employer}` : ''} · {certificateReference(c.id)}
      </span>
      {status !== 'inForce' && <span className="tag tag--warn">{t(`certs.status.${status}`)}</span>}
    </span>
  );
}

/** Until when it counts, for a training to renew. */
function Validity({ certificate }: { certificate: Certificate }) {
  const { t, locale } = useI18n();
  const [today] = useState(() => localDay(Date.now()));
  const until = validUntil(certificate);
  if (!until || !inForce(certificate)) return null;
  const standing = standingOf(until, today);
  return (
    <>
      {' · '}
      {t(standing === 'expired' ? 'renewal.expiredOn' : 'renewal.validUntil', {
        date: longDay(locale, until),
      })}
    </>
  );
}

/** One's own certificates, the latest first. */
export function MyCertificatesPage() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const mine = useReaderState((r) =>
    certificateBatches(r.state, tenantId, [userId]).flatMap((b) =>
      b.certificates.map((c) => ({ certificate: c, title: b.title })),
    ),
  );
  return (
    <section className="stack">
      <h1>{t('certs.mine')}</h1>
      <p className="muted">{t('certs.mineIntro')}</p>
      {mine.length === 0 ? (
        <p className="card">{t('certs.mineEmpty')}</p>
      ) : (
        <ul className="plain stack">
          {mine.map(({ certificate: c, title }) => (
            <li key={c.id} className="card cert-batch">
              <span className="cert-person">
                <Link to={`/certificates/${c.id}`}>{title}</Link>
                <span className="muted">
                  <Dates from={c.from} to={c.to} /> · {duration(c.minutes)} ·{' '}
                  {t('time.signedOn', { date: longDay(locale, c.at) })}
                  <Validity certificate={c} />
                </span>
                {!inForce(c) && (
                  <span className="tag tag--warn">{t(`certs.status.${statusOf(c)}`)}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
