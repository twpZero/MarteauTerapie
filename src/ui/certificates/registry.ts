import {
  certificateReference,
  inForce,
  type Certificate,
  type CertificateBatch,
} from '@/modules/timekeeping';

/** Lower case, without accents or punctuation, so "Rene" finds "René" and "mt7k3f" a reference. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const bare = (s: string) => fold(s).replace(/[^\p{L}\p{N}]/gu, '');

export type CertificateStatus = 'inForce' | 'revoked' | 'replaced';

export const statusOf = (c: Certificate): CertificateStatus =>
  inForce(c) ? 'inForce' : c.revoked ? 'revoked' : 'replaced';

/**
 * The batches a search finds: every word must match the training's title, or the same
 * person's name, reference or employer. A person found alone narrows their batch to them.
 */
export function searchBatches(
  batches: CertificateBatch[],
  query: string,
  year: string,
  nameOf: (c: Certificate) => string,
): CertificateBatch[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return batches.flatMap((b) => {
    const title = fold(b.title);
    const certificates = b.certificates.filter((c) => {
      if (year && !c.at.startsWith(year)) return false;
      const text = `${title} ${fold(nameOf(c))} ${fold(c.employer ?? '')}`;
      const reference = bare(certificateReference(c.id));
      return words.every((w) => text.includes(w) || (!!bare(w) && reference.includes(bare(w))));
    });
    return certificates.length ? [{ ...b, certificates }] : [];
  });
}

/** Where to draw a certificate up again, starting from what it certified. */
export const correctionLink = (c: Certificate) => `/certificates/new?replaces=${c.id}`;
