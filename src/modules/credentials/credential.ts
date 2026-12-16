import type { Badge } from '../recognition';
import { OB_CONTEXT, VC_CONTEXT } from './contextUrls';
import { didKey } from './didKey';
import { achievementId, achievementKey, credentialId } from './ids';
import type { IdentityObject, Recipient } from './types';

export interface AchievementInput {
  /** Kind and id, for the achievement id: see `achievementKey` */
  kind: string;
  id: string;
  name: string;
  description: string;
  criteria: string;
  image: string;
}

export interface CredentialInput {
  tenant: string;
  organisation: string;
  issuerKey: string;
  achievement: AchievementInput;
  learnerKey: string;
  request: string;
  awardedAt: string;
  recipient?: Recipient;
}

/** A badge of the organisation as an achievement. */
export const badgeAchievement = (badge: Badge): AchievementInput => ({
  kind: 'badge',
  id: badge.id,
  name: badge.name,
  description: badge.description || badge.name,
  criteria: badge.description || badge.name,
  image: badgeImage(badge),
});

/** OB 3.0 identifiers of the recipient: the name in clear, the email only hashed. */
export function identifiersOf(recipient: Recipient): IdentityObject[] {
  return [
    { type: 'IdentityObject', identityHash: recipient.name, identityType: 'name', hashed: false },
    ...(recipient.email
      ? [
          {
            type: 'IdentityObject' as const,
            identityHash: recipient.email.hash,
            identityType: 'emailAddress',
            hashed: true,
            salt: recipient.email.salt,
          },
        ]
      : []),
  ];
}

/** The badge's look as an SVG data URI, so the credential needs no hosted image. */
export function badgeImage(badge: Pick<Badge, 'icon' | 'color'>): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<circle cx="50" cy="50" r="48" fill="${badge.color}"/>` +
    `<text x="50" y="66" font-size="44" text-anchor="middle">${escapeXml(badge.icon)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const escapeXml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** An Open Badges 3.0 credential (VC Data Model 2.0), ready to be signed. */
export function buildCredential(input: CredentialInput) {
  const { achievement: a } = input;
  return {
    '@context': [VC_CONTEXT, OB_CONTEXT],
    id: credentialId(input.request),
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: a.name,
    issuer: { id: didKey(input.issuerKey), type: ['Profile'], name: input.organisation },
    validFrom: input.awardedAt,
    awardedDate: input.awardedAt,
    credentialSubject: {
      id: didKey(input.learnerKey),
      type: ['AchievementSubject'],
      ...(input.recipient ? { identifier: identifiersOf(input.recipient) } : {}),
      achievement: {
        id: achievementId(input.tenant, achievementKey(a.kind, a.id)),
        type: ['Achievement'],
        name: a.name,
        description: a.description,
        criteria: { narrative: a.criteria },
        image: { id: a.image, type: 'Image' },
      },
    },
  };
}
