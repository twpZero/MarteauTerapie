/** Random url-safe identifier with a readable prefix. */
export function newId(prefix: string, length = 12): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return `${prefix}-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
}

/** Invite token shared with people: "<organisation id>.<code>". */
export function inviteToken(tenant: string, code: string): string {
  return `${tenant}.${code}`;
}

export function parseInviteToken(token: string): { tenant: string; code: string } | undefined {
  const trimmed = token.trim();
  const dot = trimmed.indexOf('.');
  if (dot <= 0 || dot === trimmed.length - 1) return undefined;
  return { tenant: trimmed.slice(0, dot), code: trimmed.slice(dot + 1) };
}
