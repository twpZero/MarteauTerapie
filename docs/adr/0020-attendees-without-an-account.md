# 20. Attendees without an account

Status: accepted. Builds on [ADR 4](0004-local-profiles.md) (local profiles) and
[ADR 8](0008-private-records-and-live-sessions.md) (private attendance and evaluations).

## Context

Classroom sessions often include people who don't use the platform yet: a new hire on
their first day, a partner's staff on a one-off course. Staff still need them in groups,
registers and evaluations, and those records should become the person's own when they
start using the platform, not stay with a placeholder.

Accounts are created on the person's device, with a key that never leaves it. Staff
can't make an account for someone else.

## Decisions

### Staff keep an id for the attendee (M36)

- Whoever can invite members (`members.invite`) adds an attendee by name and
  (`tenancy.guest.added`; older events also carry an affiliation, now ignored, see
  [ADR 26](0026-groups-not-audience-labels.md)). The attendee becomes a member with the student
  role, under a new id, marked as waiting for its owner. They show in groups, registers,
  evaluations and stats like any learner, under the name staff gave.
- The id can't be one that already has an account or another attendee.
- Removing an attendee works like removing any member.

### The attendee claims it with a link (M36)

- Adding the attendee makes a random claim code. The log keeps only its SHA-256 hash;
  the code is in the claim link alone, with the organisation and its sync key, like an
  invite link.
- A new link (`tenancy.guest.linked`) replaces the hash: older links stop working.
- Opening the link, the attendee's device syncs the organisation, checks the code, and
  creates the profile under the attendee's id, with a key made on the device. The
  registration carries the code; every device refuses a registration under an
  attendee's id without the matching code.
- A rule turns that registration into `tenancy.guest.claimed`: the member is no longer
  waiting, and keeps their roles, groups and records.

### Sealed records follow (M36)

- Attendance and evaluations for an attendee are sealed with a member key escrowed under
  the staff key, as for any learner. Once the attendee's device publishes its box, a
  staff device wraps their keys for it, and the attendee reads their past records.

## Consequences

- Anyone holding the link can take the account before the attendee does. The link goes
  to the attendee only, and a new link revokes it. Once claimed, the account is the
  attendee's: the link no longer does anything.
- The claim code's hash is in the log. Codes are long and random (20 characters), so the
  hash can't be reversed by guessing.
- An attendee who never claims stays a member without a key: they can't act, staff act
  about them. Removing them doesn't remove the records already made.
