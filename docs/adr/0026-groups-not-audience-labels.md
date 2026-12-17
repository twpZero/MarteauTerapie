# 26. Groups, not audience labels

Status: accepted. Replaces the internal/external affiliation and classification of M1 and
the audience parts of M26, M32 and M36.

## Context

Since M1, every member was internal or external, and every course and path was
classified internal or external. Internal content never reached an external member
through a group or the whole organisation, only through a grant made to them by name.

In practice the labels duplicated what organisations and groups already say. A training
centre puts outside learners or a partner's staff in their own groups, or in their own
organisation, and shares content with those groups. The extra label had to be set on
every invite, attendee and course, was easy to get wrong, and made a grant silently do
nothing (the access grid needed a warning for it). Trainers asked why a group they had
just shared a course with could not open it.

## Decisions (M57)

- `canAccess` no longer looks at any label: the owner, admins, and whoever a grant names
  (a person, one of their groups, or the whole organisation) may access a resource.
- Members, invites and attendees have no affiliation; courses and paths have no
  classification. The forms, columns and selects for them are gone (new content, sharing
  panel, access grid, organisation members and invites, attendees). The sharing panel and
  the organisation page say instead that groups decide who follows what.
- `access.resource.registered` is written with an empty payload, and new courses and
  paths carry no classification. `access.resource.classified` and
  `tenancy.member.affiliationChanged` are no longer written.
- Older logs replay unchanged: events that carry `classification` or `affiliation`
  ('internal' or 'external') are still valid, and the label is ignored. Any other value
  is refused, so a typo cannot pass for a label. Projections no longer keep them.
- Certificates of completion name the training provider as employer by default for
  everyone; the trainer sets another employer on a learner's certificate when needed.

## Consequences

- Content that was internal and shared with a group or the organisation now reaches the
  external members of that group or organisation. Organisations that relied on the label
  should move outside learners to their own groups, or grant them content by name.
- A device still on an older version refuses new course, path, invite and attendee events
  (they lack the label it expects) until it updates, which the app does on its next load.
