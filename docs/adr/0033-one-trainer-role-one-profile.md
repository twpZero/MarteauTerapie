# 33. One trainer role, one profile

Status: accepted. Changes how [ADR 10](0010-trainer-programme.md) and
[ADR 15](0015-trainers-across-the-platform.md) enrol trainers.

## Context

The people who teach had two names. A "teacher" was a role, which opens courses, sessions
and groups. A "trainer" was a teacher also enrolled in the trainer programme, by an owner or
through a special invite. The invite form offered both, and nobody could tell which to pick.

## Decisions

### The role is the programme (M66)

- There is one role, **Trainer** (Formateur). Whoever has it is in the programme: a
  logbook, stars and a grade of their own, once the organisation uses a trainer framework.
- The stored role stays `teacher`. The log is signed and never rewritten, so only the word
  people read changes. A test keeps the old words out of the interface.
- Two rules open a trainer's file: joining with the role, and receiving it later. They run
  on replay like every rule, so they also cover those who had the role before, without a
  migration. Nobody can enrol themselves: the role is given by an owner or an admin.
- Someone who loses the role leaves the team. Their file stays, and they find it again
  with the role.
- Older logs hold enrolments made by hand. They still apply: they set the coaches, and the
  day from which platform sessions add to the hours declared at the starting assessment. A
  withdrawal made by hand no longer counts for someone who has the role.
- Someone enrolled by hand without the role stays in the programme, and can be withdrawn.
  They don't receive the role: it would open the learners' records to them.
- With everyone in the programme, reminders about trainers nobody coaches would fill the
  managers' inbox. They are one line, which leads to the page where coaches are chosen.

### One page per person (M67)

- `/people/:id` is the page of everyone, whether they learn, teach or both. The trainer page
  repeated the name, the badges and the skills of the person page; its addresses now lead
  to the profile.
- The header is the same for all: name, roles, groups, target job. A trainer's rank ring
  takes the place of the avatar.
- Four parts have an address each, so links can open the right one: **Overview** (figures,
  badges, achievements, one's own settings), **Skills** (the forge, then the sixteen trainer
  skills), **Teaching** (what they taught and wrote) and **Coaching** (logbook, grade,
  observed sessions, plan). A learner has the first two.
- Nobody sees more than before. Badges, forge and target job are for the person and those who
  run sessions. A trainer's micro-badges, achievements and teaching are open to the
  organisation. Stars and Coaching are for the trainer, their coaches and the managers. A
  part someone may not read is not listed, and its address says "not found".

## Consequences

- Any trainer can confirm the micro-badges a peer confirms.
- Someone who owns an organisation and teaches in it gives themselves the Trainer role.
- A device that still runs an older version of the app refuses the records of trainers who
  were never enrolled by hand, until it loads the new one. Nothing is lost: it reads the
  whole log again then.
