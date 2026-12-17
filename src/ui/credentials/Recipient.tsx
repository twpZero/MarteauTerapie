import { useState } from 'react';
import { toBase64Url } from '@/core';
import type { Recipient } from '@/modules/credentials';
import { legalNameOf } from '@/modules/tenancy';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';

const hex = (bytes: ArrayBuffer) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/**
 * An email as Open Badges hashes it: sha256 of the lower-cased address followed by a
 * random salt. Done here, so the address itself never leaves this device.
 */
export async function hashEmail(email: string): Promise<NonNullable<Recipient['email']>> {
  const salt = toBase64Url(crypto.getRandomValues(new Uint8Array(18)));
  const data = new TextEncoder().encode(`${email.trim().toLowerCase()}${salt}`);
  return { hash: `sha256$${hex(await crypto.subtle.digest('SHA-256', data))}`, salt };
}

/**
 * Name (and optional email) the holder wants on their credentials: their legal name when
 * they gave one, as verifiable badges are official documents, else their display name.
 */
export function useRecipient() {
  const { user, tenant } = useSession();
  const legal = useRuntimeState((r) =>
    user && tenant ? legalNameOf(r.state, tenant.id, user.id) : undefined,
  );
  const [edited, setName] = useState<string>();
  const name = edited ?? legal ?? user?.displayName ?? '';
  const [email, setEmail] = useState('');
  const build = async (): Promise<Recipient> => ({
    name: name.trim(),
    ...(email.trim() ? { email: await hashEmail(email) } : {}),
  });
  return { name, setName, email, setEmail, build, ready: name.trim().length > 0 };
}

export function RecipientFields({ recipient }: { recipient: ReturnType<typeof useRecipient> }) {
  const { t } = useI18n();
  return (
    <fieldset className="stack-tight">
      <legend>{t('cred.recipient')}</legend>
      <label>
        {t('cred.recipientName')}
        <input
          required
          maxLength={120}
          autoComplete="name"
          value={recipient.name}
          onChange={(e) => recipient.setName(e.target.value)}
        />
      </label>
      <label>
        {t('cred.recipientEmail')}
        <input
          type="email"
          autoComplete="email"
          value={recipient.email}
          onChange={(e) => recipient.setEmail(e.target.value)}
        />
      </label>
      <p className="hint">{t('cred.recipientHint')}</p>
    </fieldset>
  );
}
