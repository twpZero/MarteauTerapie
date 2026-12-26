import type { TrainingResults } from '@/modules/timekeeping';
import { isAssessed, type Certificate, type CertificatePayload } from '@/modules/timekeeping';
import { useRatingLabel } from '../assessment/ratingLabel';
import { useI18n } from '../i18n/I18nProvider';
import { SheetFacts, SheetFoot, SheetIntro, SheetVoid } from './sheet';

/**
 * The end-of-training attestation: what the training aimed at and what the person showed,
 * signed with the certificate of completion. Kept apart from it, as hours go to funders and
 * results to the person.
 */
export function AttestationDocument({
  learner,
  action,
  certificate,
  results,
}: {
  learner: string;
  action: string;
  certificate: CertificatePayload | Certificate;
  results: TrainingResults;
}) {
  const { t, locale } = useI18n();
  const ratingLabel = useRatingLabel();
  const progress = results.skills.some((s) => s.self);
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  return (
    <article className="certificate" aria-label={t('attest.title')}>
      <SheetVoid certificate={certificate} />
      <h1>{t('attest.title')}</h1>
      <SheetIntro certificate={certificate} />
      <SheetFacts learner={learner} action={action} certificate={certificate} />
      <h2>{t('attest.results')}</h2>
      {!isAssessed(results) && <p>{t('attest.notAssessed')}</p>}
      {results.skills.length > 0 && (
        <table className="certificate__results">
          <thead>
            <tr>
              <th scope="col">{t('attest.aims')}</th>
              <th scope="col">{t('attest.level')}</th>
              {progress && <th scope="col">{t('attest.self')}</th>}
            </tr>
          </thead>
          <tbody>
            {results.skills.map((s) => (
              <tr key={s.id}>
                <td>{s.title}</td>
                <td>{s.rating ? ratingLabel(s.rating) : t('attest.notRated')}</td>
                {progress && (
                  <td>
                    {[s.self?.before, s.self?.after]
                      .map((n) => (n ? ratingLabel(n) : '—'))
                      .join(' → ')}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {results.checks.length > 0 && (
        <table className="certificate__results">
          <thead>
            <tr>
              <th scope="col">{t('attest.checks')}</th>
              <th scope="col">{t('attest.result')}</th>
            </tr>
          </thead>
          <tbody>
            {results.checks.map((c, i) => (
              <tr key={i}>
                <td>{c.title}</td>
                <td>
                  {'score' in c
                    ? percent.format(c.score)
                    : t('attest.passed', { passed: c.passed, of: c.of })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(progress || results.skills.some((s) => s.rating)) && (
        <p className="certificate__small">
          {t('attest.scale', { levels: ([1, 2, 3, 4] as const).map(ratingLabel).join(', ') })}
        </p>
      )}
      <SheetFoot certificate={certificate} />
    </article>
  );
}
