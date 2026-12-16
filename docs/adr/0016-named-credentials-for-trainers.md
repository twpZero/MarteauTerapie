# 16. Named credentials, and credentials for trainers

Status: accepted. Builds on [ADR 6](0006-interop-credentials-and-xapi.md) (Open Badges
credentials) and [ADR 15](0015-trainers-across-the-platform.md).

## Context

Credentials were issued for the organisation's badges only, to a `did:key` and nothing
else. A verifier saw a key, not a person, and trainers had nothing to show a client but
a portfolio in their own words. Open Badges 3.0 names the recipient with
`credentialSubject.identifier`, a list of `IdentityObject`s (a type, a value, hashed or
not, and a salt).

## Decisions

### Who receives the credential (M31)

- Every new credential names its recipient: the name in clear (`identityType: 'name'`,
  not hashed), as the holder writes it when asking, their display name by default. A
  legal name can differ from the name used on the platform, so the holder chooses.
- An email can be added, only hashed: `sha256$` of the lower-cased address followed by a
  random salt, computed on the holder's device. The request event is readable by every
  member, so the address itself is never sent; the holder gives it to whoever needs to
  check it. The module refuses a request whose email isn't a salted hash.
- The issuing device signs exactly the recipient the request carries: a credential whose
  identifiers differ from the request is refused, like one for another key.
- Credentials issued before carry no identifier and stay valid.

### Credentials for trainers (M31)

- A request has a kind: an organisation badge (as before), or a trainer micro-badge,
  achievement or grade. The trainer asks from their own page, for what they hold; the
  organisation's issuing device signs it like any other request.
- Each trainer award now keeps the event that granted it. A request names that event, so
  a micro-badge taken back and confirmed again needs a new request, as for badges.
- Achievement ids stay derived from the organisation and the thing certified:
  `trainers/badge/H1.1`, `trainers/achievement/first-blood`, `trainers/grade/2`, apart
  from badge ids, which keep their earlier ids.
- The credential is written in the issuing device's language: a micro-badge's id and
  title, its step as the description, its key points and evidence as the criteria; an
  achievement's title and how it's earned; a grade's title with its rank, what it opens
  and its exam.
- A teacher brief includes the credentials of the micro-badges it lists. Whoever opens
  the link sees each one checked, as for portfolio badges.

## Consequences

- A verifier sees who the credential is for without a directory, and can match an email
  they're given without the platform publishing it.
- A name in clear is personal data inside a document the holder shares: it's theirs to
  share, and the platform keeps it only in the request and the credential.
