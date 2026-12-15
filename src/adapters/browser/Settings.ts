import { openDatabase, requestToPromise, transactionDone } from './idb';

/** Small device-local preferences (active profile, active organisation, locale). */
export class Settings {
  private constructor(
    private readonly db: IDBDatabase,
    private readonly values: Map<string, unknown>,
  ) {}

  static async open(name = 'marteauterapie'): Promise<Settings> {
    const db = await openDatabase(name);
    const store = db.transaction('settings').objectStore('settings');
    const [keys, values] = await Promise.all([
      requestToPromise(store.getAllKeys()),
      requestToPromise(store.getAll()),
    ]);
    return new Settings(db, new Map(keys.map((k, i) => [String(k), values[i]])));
  }

  get<T>(key: string): T | undefined {
    return this.values.get(key) as T | undefined;
  }

  async set(key: string, value: unknown): Promise<void> {
    const tx = this.db.transaction('settings', 'readwrite');
    if (value === undefined) tx.objectStore('settings').delete(key);
    else tx.objectStore('settings').put(value, key);
    await transactionDone(tx);
    if (value === undefined) this.values.delete(key);
    else this.values.set(key, value);
  }

  close(): void {
    this.db.close();
  }
}
