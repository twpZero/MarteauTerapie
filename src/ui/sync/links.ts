import { sha256 } from '@/core';

/** Base of the app's links, wherever it is hosted. */
const base = () => `${window.location.origin}${window.location.pathname}`;

/**
 * Invite link. Everything after "#" stays in the browser: the organisation key is never
 * sent to the web server, only to whoever receives the link.
 */
export function inviteLink(tenant: string, code: string, key: string): string {
  const q = new URLSearchParams({ org: tenant, code, key });
  return `${base()}#/join?${q.toString()}`;
}

/** What a sign-in QR code opens: the session, with the code of the moment. */
export function signInLink(tenant: string, session: string, code: string): string {
  return `${base()}#/sign-in/${tenant}/${session}?code=${code}`;
}

/** Link that lets another device of the same person sync and ask for approval. */
export function pairLink(user: string, nonce: string, orgs: Record<string, string>): string {
  const q = new URLSearchParams({ user, nonce });
  Object.entries(orgs).forEach(([tenant, key]) => q.append('org', `${tenant}~${key}`));
  return `${base()}#/pair?${q.toString()}`;
}

/** Link an administrator sends to a member who lost every device: pairing, approved by them. */
export function recoveryLink(user: string, nonce: string, orgs: Record<string, string>): string {
  return `${pairLink(user, nonce, orgs)}&recovery=1`;
}

export function parseOrgs(values: string[]): Record<string, string> {
  return Object.fromEntries(
    values
      .map((v) => v.split('~'))
      .filter((p): p is [string, string] => p.length === 2 && !!p[0] && !!p[1]),
  );
}

/** Six digits both devices show, so a person can tell their new device is the one asking. */
export async function pairingCode(publicKey: string, nonce: string): Promise<string> {
  const hash = await sha256(`${publicKey}:${nonce}`);
  const n = [...hash.slice(0, 8)].reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) % 1_000_000, 7);
  return String(n)
    .padStart(6, '0')
    .replace(/(\d{3})(\d{3})/, '$1 $2');
}

/**
 * Link that lets an attendee take over the account staff kept for them. The claim code
 * is only in the link: the log keeps its hash.
 */
export function claimLink(tenant: string, guest: string, code: string, key: string): string {
  const q = new URLSearchParams({ org: tenant, guest, code, key });
  return `${base()}#/claim?${q.toString()}`;
}
