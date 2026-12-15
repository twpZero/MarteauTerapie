import {
  exportSymmetricKey,
  fromBase64Url,
  generateBoxKeyPair,
  generateSymmetricKey,
  importSymmetricKey,
  open,
  seal,
  toBase64Url,
  unwrapWith,
  wrapFor,
  type BoxKeyPair,
  type DomainEvent,
  type EventDraft,
  type PayloadVault,
  type Sealed,
  type StateView,
  type SymmetricKey,
} from '@/core';
import {
  boxesOf,
  coachingPlan,
  currentCoachingKey,
  currentMemberKey,
  currentStaffKey,
  keepsRecords,
  keyringDrafts as d,
  keyringOf,
  keyringPlan,
  type KeyInfo,
} from '@/modules/keyring';
import { memberOf, tenancyOf } from '@/modules/tenancy';
import { coachingReaders } from '@/modules/trainers';

/** What the keyring needs from the runtime it serves. */
export interface KeyringHost {
  readonly state: StateView;
  dispatch(draft: EventDraft): Promise<unknown>;
  useVault(vault: PayloadVault): unknown;
  /** Tries again to open sealed events. */
  reopen(): Promise<void>;
}

export interface KeyringSettings {
  get<T>(key: string): T | undefined;
  set(key: string, value: unknown): Promise<void>;
}

/** Box key pairs of this device's profiles, by user id. */
const BOXES = 'keyring.boxes';

const PROBLEMS = {
  'not-staff': 'Only staff can open records',
  'no-key-yet': 'This device has not received the key yet',
  'not-reader': 'Only the trainer, their coaches and managers can open these records',
} as const;

export class KeyringError extends Error {
  constructor(readonly code: keyof typeof PROBLEMS) {
    super(PROBLEMS[code]);
  }
}

export type KeyRef = 'staff' | `member:${string}` | `coaching:${string}`;

/**
 * This device's keys for private records. Box key pairs stay on the device (their private
 * half cannot be read); shared keys are unwrapped from the log when needed and kept in
 * memory only.
 */
export class Keyring implements PayloadVault {
  private readonly held = new Map<string, SymmetricKey>();
  private host: KeyringHost | undefined;
  private lock: Promise<unknown> = Promise.resolve();

  constructor(private readonly settings: KeyringSettings) {}

  /** Serves `host` as its vault. Returns false if it already did. */
  attach(host: KeyringHost): boolean {
    if (this.host === host) return false;
    this.host = host;
    host.useVault(this);
    return true;
  }

  private get state(): StateView {
    if (!this.host) throw new Error('Keyring is not attached to a runtime');
    return this.host.state;
  }

  private dispatch(draft: EventDraft) {
    return this.host!.dispatch(draft);
  }

  /** One key operation at a time on this device, so it never makes two keys at once. */
  private exclusive<T>(task: () => Promise<T>): Promise<T> {
    const run = this.lock.then(task, task);
    this.lock = run.catch(() => undefined);
    return run;
  }

  // ---- PayloadVault ----------------------------------------------------------

  seal(event: DomainEvent, keyRef: string): Promise<Sealed> {
    return this.exclusive(async () => {
      const { tenant } = event.context;
      const key =
        keyRef === 'staff'
          ? await this.staffKey(tenant, event.actor)
          : keyRef.startsWith('member:')
            ? await this.memberKey(tenant, event.actor, keyRef.slice('member:'.length))
            : keyRef.startsWith('coaching:')
              ? await this.coachingKey(tenant, event.actor, keyRef.slice('coaching:'.length))
              : undefined;
      if (!key) throw new Error(`Unknown key reference: ${keyRef}`);
      return seal(event.payload, key);
    });
  }

  async open(tenant: string, sealed: Sealed): Promise<unknown> {
    const key = await this.obtain(tenant, sealed.keyId);
    return key ? open(sealed, key) : undefined;
  }

  // ---- keeping ---------------------------------------------------------------

  /**
   * Duties of a profile on this device: publish its box; on staff devices, replace an
   * exposed staff key and wrap keys for devices that lack them; pass on the coaching keys
   * it holds. Then opens records whose keys have arrived.
   */
  keep(tenant: string, userId: string): Promise<void> {
    return this.exclusive(async () => {
      if (!memberOf(this.state, tenant, userId)) return;
      await this.publishBox(tenant, userId);
      if (keepsRecords(this.state, tenant, userId)) {
        if (keyringPlan(this.state, tenant).newStaffKey) await this.createStaffKey(tenant, userId);
        // Only a device that already holds the staff key can escrow a new member key.
        const staff = currentStaffKey(this.state, tenant);
        if (staff && (await this.obtain(tenant, staff.keyId))) {
          for (const member of keyringPlan(this.state, tenant).newMemberKeys) {
            await this.memberKey(tenant, userId, member);
          }
        }
        for (const { keyId, box } of keyringPlan(this.state, tenant).shares) {
          const key = await this.obtain(tenant, keyId);
          const info = keyringOf(this.state, tenant).keys[keyId];
          if (key && info) await this.wrapForBox(tenant, userId, info, key, box);
        }
      }
      for (const { keyId, box } of coachingPlan(this.state, tenant, userId)) {
        const key = await this.obtain(tenant, keyId);
        const info = keyringOf(this.state, tenant).keys[keyId];
        if (key && info) await this.wrapForBox(tenant, userId, info, key, box);
      }
      if (await this.collect(tenant)) await this.host!.reopen();
    });
  }

  /** Whether this device can read records sealed for `keyRef` right now. */
  async canRead(tenant: string, keyRef: KeyRef): Promise<boolean> {
    const info =
      keyRef === 'staff'
        ? currentStaffKey(this.state, tenant)
        : keyRef.startsWith('coaching:')
          ? currentCoachingKey(this.state, tenant, keyRef.slice('coaching:'.length))
          : currentMemberKey(this.state, tenant, keyRef.slice('member:'.length));
    return !!info && !!(await this.obtain(tenant, info.keyId));
  }

  // ---- internals -------------------------------------------------------------

  private boxes(): Record<string, BoxKeyPair> {
    return this.settings.get<Record<string, BoxKeyPair>>(BOXES) ?? {};
  }

  private async boxFor(userId: string): Promise<BoxKeyPair> {
    const saved = this.boxes()[userId];
    if (saved) return saved;
    const pair = await generateBoxKeyPair();
    await this.settings.set(BOXES, { ...this.boxes(), [userId]: pair });
    return pair;
  }

  private async publishBox(tenant: string, userId: string): Promise<void> {
    const { publicKey } = await this.boxFor(userId);
    if (!keyringOf(this.state, tenant).boxes[publicKey]) {
      await this.dispatch(d.publishBox(userId, tenant, publicKey));
    }
  }

  /** A key from the log: wrapped for a box of this device, or escrowed under a staff key. */
  private async obtain(
    tenant: string,
    keyId: string,
    depth = 0,
  ): Promise<SymmetricKey | undefined> {
    const held = this.held.get(keyId);
    if (held) return held;
    const info = keyringOf(this.state, tenant).keys[keyId];
    if (!info) return undefined;
    for (const pair of Object.values(this.boxes())) {
      const wrapped = info.shares[pair.publicKey];
      if (!wrapped) continue;
      try {
        return await this.hold(keyId, await unwrapWith(pair, wrapped));
      } catch {
        // Not for this box after all: try the next one.
      }
    }
    if (depth > 0) return undefined;
    for (const [staffId, sealed] of Object.entries(info.escrows)) {
      const staff = await this.obtain(tenant, staffId, depth + 1);
      if (!staff) continue;
      try {
        const { raw } = await open<{ raw: string }>(sealed, staff);
        return await this.hold(keyId, fromBase64Url(raw));
      } catch {
        // Damaged escrow: try another staff key.
      }
    }
    return undefined;
  }

  private async hold(keyId: string, raw: Uint8Array): Promise<SymmetricKey> {
    const key = await importSymmetricKey(keyId, toBase64Url(raw));
    this.held.set(keyId, key);
    return key;
  }

  /** Unwraps every key that reached this device. True when it got new ones. */
  private async collect(tenant: string): Promise<boolean> {
    const before = this.held.size;
    for (const keyId of keyringOf(this.state, tenant).order) await this.obtain(tenant, keyId);
    return this.held.size > before;
  }

  private async staffKey(tenant: string, actor: string): Promise<SymmetricKey> {
    if (!keepsRecords(this.state, tenant, actor)) throw new KeyringError('not-staff');
    const current = currentStaffKey(this.state, tenant);
    if (!current) return this.createStaffKey(tenant, actor);
    const key = await this.obtain(tenant, current.keyId);
    if (!key) throw new KeyringError('no-key-yet');
    return key;
  }

  private async createStaffKey(tenant: string, actor: string): Promise<SymmetricKey> {
    await this.publishBox(tenant, actor);
    const key = await generateSymmetricKey(crypto.randomUUID());
    this.held.set(key.keyId, key);
    const ring = keyringOf(this.state, tenant);
    const staff = Object.values(tenancyOf(this.state).tenants[tenant]?.members ?? {})
      .map((m) => m.userId)
      .filter((u) => keepsRecords(this.state, tenant, u));
    // The author's own box first: it creates the key in the log.
    const mine = (await this.boxFor(actor)).publicKey;
    const boxes = [mine, ...staff.flatMap((u) => boxesOf(ring, u)).filter((b) => b !== mine)];
    const info: KeyInfo = {
      keyId: key.keyId,
      purpose: 'staff',
      createdBy: actor,
      shares: {},
      escrows: {},
    };
    for (const box of boxes) await this.wrapForBox(tenant, actor, info, key, box);
    return key;
  }

  private async memberKey(tenant: string, actor: string, member: string): Promise<SymmetricKey> {
    if (!memberOf(this.state, tenant, member)) throw new Error(`${member} is not a member`);
    const current = currentMemberKey(this.state, tenant, member);
    if (current) {
      const key = await this.obtain(tenant, current.keyId);
      if (key) return key;
      if (!keepsRecords(this.state, tenant, actor)) throw new KeyringError('not-staff');
    }
    const staff = await this.staffKey(tenant, actor);
    const key = await generateSymmetricKey(crypto.randomUUID());
    this.held.set(key.keyId, key);
    const raw = await exportSymmetricKey(key);
    // Escrowed under the staff key first, so every staff device can read the records.
    await this.dispatch(
      d.share(actor, tenant, key.keyId, {
        purpose: 'member',
        member,
        escrow: staff.keyId,
        sealed: await seal({ raw }, staff),
      }),
    );
    const info: KeyInfo = {
      keyId: key.keyId,
      purpose: 'member',
      member,
      createdBy: actor,
      shares: {},
      escrows: {},
    };
    for (const box of boxesOf(keyringOf(this.state, tenant), member)) {
      await this.wrapForBox(tenant, actor, info, key, box);
    }
    return key;
  }

  /**
   * A trainer's coaching key. A reader whose device does not hold the current key makes a
   * new one rather than wait: older records stay under the older keys, which the readers'
   * devices pass on to each other.
   */
  private async coachingKey(tenant: string, actor: string, trainer: string): Promise<SymmetricKey> {
    const readers = coachingReaders(this.state, tenant, trainer);
    if (!readers.includes(actor)) throw new KeyringError('not-reader');
    const current = currentCoachingKey(this.state, tenant, trainer);
    const held = current && (await this.obtain(tenant, current.keyId));
    if (held) return held;
    await this.publishBox(tenant, actor);
    const key = await generateSymmetricKey(crypto.randomUUID());
    this.held.set(key.keyId, key);
    const ring = keyringOf(this.state, tenant);
    const mine = (await this.boxFor(actor)).publicKey;
    const boxes = [mine, ...readers.flatMap((u) => boxesOf(ring, u)).filter((b) => b !== mine)];
    const info: KeyInfo = {
      keyId: key.keyId,
      purpose: 'coaching',
      member: trainer,
      createdBy: actor,
      shares: {},
      escrows: {},
    };
    for (const box of boxes) await this.wrapForBox(tenant, actor, info, key, box);
    return key;
  }

  private async wrapForBox(
    tenant: string,
    actor: string,
    info: KeyInfo,
    key: SymmetricKey,
    box: string,
  ): Promise<void> {
    const raw = fromBase64Url(await exportSymmetricKey(key));
    await this.dispatch(
      d.share(actor, tenant, key.keyId, {
        purpose: info.purpose,
        ...(info.member ? { member: info.member } : {}),
        box,
        wrapped: await wrapFor(box, raw),
      }),
    );
  }
}
