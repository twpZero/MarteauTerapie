import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/** Name-based UUID (version 8 layout over SHA-256): the same text always gives the same id. */
export function uuidFrom(text: string): string {
  const hex = bytesToHex(sha256(utf8ToBytes(text)))
    .slice(0, 32)
    .split('');
  hex[12] = '8';
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const h = hex.join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const credentialId = (request: string) => `urn:uuid:${uuidFrom(`credential:${request}`)}`;
export const achievementId = (tenant: string, badge: string) =>
  `urn:uuid:${uuidFrom(`achievement:${tenant}/${badge}`)}`;

/** What the achievement id is made from: badge ids as before, trainer steps under their kind. */
export const achievementKey = (kind: string, id: string) =>
  kind === 'badge' ? id : `trainers/${kind.replace(/^trainer-/, '')}/${id}`;
