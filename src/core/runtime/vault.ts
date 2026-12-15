import type { Sealed } from '../crypto/encryption';
import type { DomainEvent } from '../events/types';

/** How a private event's payload is stored: sealed, so only key holders can read it. */
export interface SealedPayload {
  sealed: Sealed;
}

export function isSealedPayload(payload: unknown): payload is SealedPayload {
  const s = (payload as Partial<SealedPayload> | null)?.sealed;
  return (
    !!s &&
    typeof s === 'object' &&
    s.v === 1 &&
    typeof s.keyId === 'string' &&
    typeof s.iv === 'string' &&
    typeof s.data === 'string'
  );
}

/**
 * Keys for private payloads, provided by the app. Core only knows key references
 * ("staff", "member:sara"...) that event types return from `sealWith`.
 */
export interface PayloadVault {
  /** Seals `event.payload` (still clear) for `keyRef`, on behalf of `event.actor`. */
  seal(event: DomainEvent, keyRef: string): Promise<Sealed>;
  /** The clear payload, or undefined when this device holds no key for it. */
  open(tenant: string, sealed: Sealed): Promise<unknown>;
}
