# 15. Trainers across the platform

Status: accepted. Enrolment changed in
[ADR 33](0033-one-trainer-role-one-profile.md). Builds on [ADR 10](0010-trainer-programme.md) (the trainer programme).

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

### One card per skill on the trainer page (M27)

- Stars and micro-badges were two lists of the same sixteen skills: a star table and a
  grid of badge cards. They are now one card per skill, closed by default so the page
  reads as a list of sixteen lines: the skill, its stars and its badge count.
- Opened, a card shows the five stars in order, each with its sentence, the day it was
  reached and, for the next star, the sessions and audiences seen so far. Under each star
  sit the micro-badges that prepare it (their `target`), with every detail of the job
  breakdown and the confirm, claim and take-back actions as before.
- Stars, their dates and progress show only to those who read the trainer's file (the
  trainer, coaches, managers); the sentences and the micro-badges are public, as before.
- The page order follows what people look for first: rank, grade, skills, achievements,
  then the private records (observed sessions with the starting assessment, logbook,
  plan).

### Rewards for teaching (M28)

- XP and coins were for learning only. Teaching now pays too, with the same rules and
  settings: publishing a course (150 XP, 30 coins) or a path (100, 20), rating the
  learners of a session (40, 10), and in the trainer programme each micro-badge (30, 5),
  achievement (75, 15) and grade (300, 60). The settings show them in a table of their
  own; an organisation can change the amounts or set them to zero.
- Each pays once: per course or path, per session rated, per badge, achievement or grade.
  Publishing again after unpublishing, rating a second learner, or a badge taken back and
  confirmed again pays nothing more.
- Trainer milestones pay the trainer, not the coach or manager who confirms them, so
  nobody earns by confirming others.
- Taking the register and observed sessions are sealed: devices that can't open them
  can't derive a reward, and XP must be the same on every device. Rating a session's
  learners is the open trace of a session taught, so it is the one rewarded.
- Teachers and learners share the leaderboard, which stays opt-in per member.

### Teaching statistics (M29)

- A trainer page shows what they did as a teacher, from what the platform already
  records: sessions run (as author or teacher, over and not cancelled) and their hours,
  sessions to come, courses, paths and labs created, courses published, lessons and
  other exercises, updates to any content, reviews given and sessions whose learners they
  rated, with writing and updates per month over a year.
- These are counts of public events, so they show to everyone who sees the trainer page.
  Hours count the planned length of each session: attendance and observed sessions are
  sealed, and the figure must be the same on every device.
- Owners, admins and stats viewers see a table of every teacher on the statistics page.
  It is a record of work, sorted by hours, not a ranking with points.

### The teacher brief (M30)

- A teacher shares a brief the way a learner shares a portfolio: the same signed
  document (`Portfolio` with a `teaching` part), printed, downloaded or as a link that
  anyone can check without an account. It's the teacher's own statement, signed by their
  device key; the micro-badges in it are not Open Badges credentials yet (M31).
- Hours show as an order only: 20+, 100+, 1,000+ or 10,000+ hours of live teaching. An
  exact figure invites comparison and is rarely what a client needs; the order is what
  says "seasoned". The teacher sees the exact hours and the way to the next order on their
  own page, not in the brief.
- Live teaching counts the planned length of sessions they ran on the platform, face to
  face or by video, or the hours in their logbook when higher, since the logbook also
  counts teaching outside the platform (and the logbook is theirs to read).
- The teacher chooses whether to include sessions, courses and labs written, and their
  micro-badges, each with the day it was confirmed.

## Amendment (M57)

Affiliations are gone ([ADR 26](0026-groups-not-audience-labels.md)): a trainer invite no
longer says internal or external, and what a trainer sees follows the groups they are in
and what is shared with them, like anyone.
