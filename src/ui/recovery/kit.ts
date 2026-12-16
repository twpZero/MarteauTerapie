import {
  generateExportableSigningIdentity,
  importSigningIdentity,
  openWithPassphrase,
  PASSPHRASE_ITERATIONS,
  sealWithPassphrase,
  type PassphraseSealed,
  type SigningIdentity,
} from '@/core';

/** What a person keeps to get their account back without any of their devices. */
export interface RecoveryKit {
  type: 'marteau-recovery-kit';
  v: 1;
  /** In clear, to tell kits apart; everything that grants access is sealed. */
  user: string;
  name: string;
  created: string;
  sealed: PassphraseSealed;
}

interface KitSecret {
  publicKey: string;
  /** The kit's signing key, PKCS #8. */
  secret: string;
  /** Organisation -> key of its sync room. */
  orgs: Record<string, string>;
}

/** Twelve characters at least: four words or more make a passphrase that's easy to keep. */
export const MIN_PASSPHRASE = 12;

export async function createKit(
  user: { id: string; displayName: string },
  orgs: Record<string, string>,
  passphrase: string,
  iterations = PASSPHRASE_ITERATIONS,
): Promise<{ kit: RecoveryKit; publicKey: string }> {
  const { identity, secret } = await generateExportableSigningIdentity();
  const content: KitSecret = { publicKey: identity.publicKey, secret, orgs };
  const kit: RecoveryKit = {
    type: 'marteau-recovery-kit',
    v: 1,
    user: user.id,
    name: user.displayName,
    created: new Date().toISOString(),
    sealed: await sealWithPassphrase(content, passphrase, iterations),
  };
  return { kit, publicKey: identity.publicKey };
}

/** The kit in a file, or undefined when the text isn't one. */
export function parseKit(text: string): RecoveryKit | undefined {
  try {
    const kit = JSON.parse(text) as Partial<RecoveryKit>;
    return kit.type === 'marteau-recovery-kit' &&
      kit.v === 1 &&
      typeof kit.user === 'string' &&
      typeof kit.name === 'string' &&
      typeof kit.created === 'string' &&
      typeof kit.sealed?.data === 'string'
      ? (kit as RecoveryKit)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Throws when the passphrase is wrong. */
export async function openKit(
  kit: RecoveryKit,
  passphrase: string,
): Promise<{ key: SigningIdentity; orgs: Record<string, string> }> {
  const content = await openWithPassphrase<KitSecret>(kit.sealed, passphrase);
  return {
    key: await importSigningIdentity(content.secret, content.publicKey),
    orgs: content.orgs,
  };
}

export const kitFileName = (name: string) =>
  `recovery-kit-${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'account'
  }.json`;
