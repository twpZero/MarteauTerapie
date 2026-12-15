# 4. Local signed profiles instead of accounts (v1)

Status: accepted

## Context

GitHub Pages has no server, so there is nothing to log in against. We still need to know
who did what, and progress or badges must not be forgeable.

## Decision

- A profile is a key pair generated in the browser. The private key is a non-extractable
  WebCrypto key stored in IndexedDB; the public key is published in the registration event.
- Every event is signed; a guard checks that the signer's key belongs to the actor.
- Organisations are joined with invite codes created by managers (or by teachers, for
  students).
- Several profiles can live on one device (shared classroom computers, demos).

## Consequences

- No passwords, no server, no personal data needed to start.
- Losing the device loses the key: adding a second device key (supported) or a recovery
  key (later) is the mitigation.
- A real identity provider (OIDC, SSO, GitHub) can later issue or vouch for keys without
  changing modules: only the session layer changes.
- Invite codes are visible to members of the organisation; they are single or limited
  use and revocable.
