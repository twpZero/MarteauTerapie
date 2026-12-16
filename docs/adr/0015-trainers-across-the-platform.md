# 15. Trainers across the platform

Status: accepted. Builds on [ADR 10](0010-trainer-programme.md) (the trainer programme).

## Context

The trainer programme lived on its own pages: trainers were enrolled one by one, and
nothing on a course or a session said who taught it or how far they had come. Trainers
are both employees and freelancers, and both write courses and run sessions. M26 to M30
bring the programme to where trainers work.

## Decisions

### Trainer invites, internal or external (M26)

- An invite can make a **trainer**: a teacher (`roles: ['teacher']`, `trainer: true`),
  internal or external like any invite. Only people who may invite teachers, owners and
  admins, who also run the programme, can create one.
- Joining with it enrols the new member in the programme by a rule
  (`trainers.enrol-invited`). The derived enrolment is signed by nobody and authored by the
  new member; it's accepted only from the rule and only when the member's invite says
  `trainer`, so nobody can enrol themselves by hand. Members now keep the invite they
  joined with (`invite`).
- Internal and external trainers create courses, labs and sessions alike, for any
  audience. Affiliation only limits what they **see**: an external trainer sees the
  internal content they own or that is shared with them, as before.

### Trainers on their content (M26)

- Courses show their author ("By …") on the catalogue and the course page; sessions list
  their teachers. A trainer who chose **Show my rank** appears with their rank ring, lit
  with the micro-badges they earned, and a link to their trainer page. Micro-badges have
  no icon of their own: the ring's wheel is their picture, as on the trainer pages.
- Others appear by name only: the same choice as on the trainer pages, so a trainer's
  progress is never shown to learners without their consent.
