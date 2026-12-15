# 6. Open Badges credentials and xAPI forwarding without a server

Status: accepted

## Context

Learners want to show their badges elsewhere, and organisations want their learning
records in their own Learning Record Store (LRS). The platform is a static site: it cannot
host issuer keys, key lists or status lists, and anything written to the event log is
readable by every member of the organisation.

## Decision

### Badge credentials (Open Badges 3.0)

- Credentials are `OpenBadgeCredential`s on the VC Data Model 2.0 (`validFrom`), with the
  bundled `credentials/v2` and `ob/v3p0/context-3.0.3` contexts.
- Proof: Data Integrity `eddsa-rdfc-2022` (Ed25519, RDF canonicalisation). This is the
  route the Open Badges 3.0 conformance suite tests for Ed25519 keys. The VC-JWT route
  expects RS256 and a key list published on the issuer's domain, which a static site
  cannot do per organisation. The implementation reproduces the W3C test vector.
- The issuer is the organisation, identified by a `did:key`: the identifier is the public
  key, so verifiers need nothing hosted. Learners are identified by the `did:key` of their
  profile key.
- The issuer's private key is a non-extractable WebCrypto key on one owner's or admin's
  device. A learner requests a credential (`credentials.credential.requested`); that device
  signs it while an owner or admin is signed in, and publishes it
  (`credentials.credential.issued`). Every device checks that a published credential names
  the current issuer key, the learner and the badge; the signature itself is checked
  where the credential is shown, and by anyone on the verify page.
- The JSON-LD canonicaliser (about 35 kB gzipped) loads only when a credential is signed
  or checked.

### Learning records (xAPI)

- Learning events map to xAPI statements: completions, attempts and passes, labs and
  objectives, badges and levels, feedback. Answers, flags, page views and administration
  are never sent. Statement ids derive from event ids, so a statement can only exist once
  in the LRS, and sending twice is harmless.
- Forwarding runs on one admin device, with the LRS key and secret in that device's
  settings, never in the event log. It reads the runtime log, so derived events (badges,
  passes) are included, and remembers which events it sent, so events that arrive late
  through sync still go out.

## Consequences

- Credentials verify with any Open Badges 3.0 verifier that supports `eddsa-rdfc-2022`
  and `did:key`, with no hosting.
- Requests wait until the issuing device is open. Moving the issuer key to another admin
  means making a new key; credentials already issued stay valid.
- Revoking a badge does not revoke its credential: that needs a hosted status list.
- Statements leave only while the forwarding device is open, and the LRS must accept
  requests from the site (CORS).
