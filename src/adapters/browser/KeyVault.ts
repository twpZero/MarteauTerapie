import type { SigningIdentity } from '@/core';
import { openDatabase, requestToPromise, transactionDone } from './idb';

interface StoredKey {
  userId: string;
  keyId: string;
  publicKey: string;
  privateKey: CryptoKey;
}

/**
 * Local profiles' signing keys. Private keys are non-extractable CryptoKeys:
 * IndexedDB can store them, but no script can read their bytes.
 */
export class KeyVault {
  private readonly cache = new Map<string, SigningIdentity>();

  private constructor(private readonly db: IDBDatabase) {}

  static async open(name = 'marteauterapie'): Promise<KeyVault> {
    const vault = new KeyVault(await openDatabase(name));
    const rows = await requestToPromise(
      vault.db.transaction('keys').objectStore('keys').getAll() as IDBRequest<StoredKey[]>,
    );
    rows.forEach(({ userId, ...identity }) => vault.cache.set(userId, identity));
    return vault;
  }

  get(userId: string): SigningIdentity | undefined {
    return this.cache.get(userId);
  }

  /** Users that have a key on this device (local profiles). */
  users(): string[] {
    return [...this.cache.keys()];
  }

  async save(userId: string, identity: SigningIdentity): Promise<void> {
    const tx = this.db.transaction('keys', 'readwrite');
    tx.objectStore('keys').put({ userId, ...identity } satisfies StoredKey);
    await transactionDone(tx);
    this.cache.set(userId, identity);
  }

  async remove(userId: string): Promise<void> {
    const tx = this.db.transaction('keys', 'readwrite');
    tx.objectStore('keys').delete(userId);
    await transactionDone(tx);
    this.cache.delete(userId);
  }

  close(): void {
    this.db.close();
  }
}
