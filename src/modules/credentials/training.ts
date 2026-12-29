import { OB_CONTEXT, VC_CONTEXT } from './contextUrls';
import { badgeImage, identifiersOf } from './credential';
import { didKey } from './didKey';
import type { DocumentClaims } from './documentToken';
import { achievementId, credentialId } from './ids';

/** Where France compétences describes a certification of its registers. */
export function certificationUrl(code: string): string {
  const [, register, number] = /^(RNCP|RS)(\d+)$/.exec(code) ?? [];
  return `https://www.francecompetences.fr/recherche/${register?.toLowerCase()}/${number}/`;
}

/**
 * A certificate of completion as an Open Badges 3.0 credential. It says the training was
 * followed; a certification the training prepares for is only aligned with, not awarded.
 */
export function buildTrainingCredential(input: {
  tenant: string;
  issuerKey: string;
  certificate: string;
  /** Shared by the certificates of one training */
  training: string;
  at: string;
  claims: DocumentClaims;
  /** Absent for people without an account: their name alone says who it is for */
  learnerKey?: string;
}) {
  const { claims: c } = input;
  const narrative = `${c.training}, ${c.from} – ${c.to}, ${Math.round((c.minutes / 60) * 100) / 100} h (${c.reference})`;
  return {
    '@context': [VC_CONTEXT, OB_CONTEXT],
    id: credentialId(input.certificate),
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: c.training,
    issuer: { id: didKey(input.issuerKey), type: ['Profile'], name: c.provider },
    validFrom: input.at,
    awardedDate: input.at,
    ...(c.until ? { validUntil: `${c.until}T23:59:59Z` } : {}),
    credentialSubject: {
      ...(input.learnerKey ? { id: didKey(input.learnerKey) } : {}),
      type: ['AchievementSubject'],
      activityStartDate: `${c.from}T00:00:00Z`,
      activityEndDate: `${c.to}T00:00:00Z`,
      identifier: identifiersOf({ name: c.name }),
      achievement: {
        id: achievementId(input.tenant, `training/${input.training}`),
        type: ['Achievement'],
        achievementType: 'CertificateOfCompletion',
        name: c.training,
        description: narrative,
        criteria: { narrative },
        image: { id: badgeImage({ icon: '🎓', color: '#9a3412' }), type: 'Image' },
        ...(c.certification
          ? {
              alignment: [
                {
                  type: ['Alignment'],
                  targetName: c.certification,
                  targetCode: c.certification,
                  targetFramework: 'France compétences',
                  targetUrl: certificationUrl(c.certification),
                },
              ],
            }
          : {}),
      },
    },
  };
}
