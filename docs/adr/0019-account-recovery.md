# 19. Account recovery

Status: accepted. Builds on [ADR 4](0004-local-profiles.md) (local profiles, a key per
device) and [ADR 2](0002-static-hosting-encrypted-sync.md) (device pairing).

## Context

A person's devices each hold a signing key that never leaves them. Pairing adds a device
from another one. Someone who loses their only device, or all of them, had no way back:
their account, records and credentials stayed tied to keys they no longer had. There is
no server to reset a password.

## Decisions

### A recovery kit, under a passphrase (M35)

- The person makes a kit from the devices page: a file holding a new signing key, the
  only exportable one, and the keys of their organisations' sync rooms, sealed with
  AES-GCM under a key derived from their passphrase (PBKDF2-SHA-256, 600,000 iterations,
  as OWASP recommends). The account and the person's name stay in clear, to tell kits
  apart.
- The kit's public key is registered on the account (`identity.recovery.set`). It can do
  one thing: sign `identity.key.added` for a new device, marked `via: kit`. Anything else
  it signs is refused on every device. The new device then makes its own key, as when
  pairing.
- A new kit retires the previous one: its key no longer belongs to the account.
- Passphrases have 12 characters at least; the page suggests four random words.

### A recovery link, from an administrator (M35)

- An owner or admin (`accounts.recover`) makes a recovery link for a member: a pairing
  link the administrator approves instead of another device of the member. The new
  device shows a code; the administrator compares it with the member, by phone or in
  person, then gives it access (`tenancy.member.recovered`). A rule adds the device's key
  to the account, marked `via: admin`, with who did it and for which organisation.
- An administrator can't recover their own account this way, and only an owner can
  recover an owner's.

### Every recovery is logged (M35)

- Both ways end in the same event, so the identity projection keeps one list of
  recoveries: who, how, by whom, when, the device's key.
- The person sees the recoveries of their account on their devices page, on every
  device; owners and admins see those of their members on the organisation page.

## Consequences

- An administrator can give a member's account a new device: that's the point, and
  the reason it is logged and shown to the member. Organisations that can't accept it
  keep only kits by leaving `accounts.recover` empty.
- Keys of lost devices stay valid. Taking a key back is the next step: it needs care,
  since events signed before the loss must stay valid on devices that sync later.
- Records sealed for the person reach the new device as for any new device: another
  device holding the keys shares them with it.
