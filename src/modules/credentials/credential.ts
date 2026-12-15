import type { Badge } from '../recognition';
import { OB_CONTEXT, VC_CONTEXT } from './contextUrls';
import { didKey } from './didKey';
import { achievementId, credentialId } from './ids';

export interface CredentialInput {
  tenant: string;
  organisation: string;
  issuerKey: string;
  badge: Badge;
  learnerKey: string;
  request: string;
  awardedAt: string;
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
  const { badge } = input;
  const image = { id: badgeImage(badge), type: 'Image' };
  return {
    '@context': [VC_CONTEXT, OB_CONTEXT],
    id: credentialId(input.request),
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: badge.name,
    issuer: { id: didKey(input.issuerKey), type: ['Profile'], name: input.organisation },
    validFrom: input.awardedAt,
    awardedDate: input.awardedAt,
    credentialSubject: {
      id: didKey(input.learnerKey),
      type: ['AchievementSubject'],
      achievement: {
        id: achievementId(input.tenant, badge.id),
        type: ['Achievement'],
        name: badge.name,
        description: badge.description || badge.name,
        criteria: { narrative: badge.description || badge.name },
        image,
      },
    },
  };
}
