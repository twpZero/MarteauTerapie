# 10. Trainer programme

Status: accepted. Enrolment changed in
[ADR 33](0033-one-trainer-role-one-profile.md). Extends [ADR 8](0008-private-records-and-live-sessions.md) with a third
kind of key.

## Context

The people who teach need to get better at teaching, not only at cyber. The team's plan
for 2027 to 2029 rates sixteen teaching skills (eight teaching, eight people skills) from
one to five stars, each with an evaluator's sentence per star. It breaks every skill into
three micro-badges written like job instruction cards, and sums the star profile up in
five grades earned at an observed exam. The plan rests on deliberate practice and targeted
coaching rather than hours: a weekly logbook, filmed micro-sessions, observed sessions,
races against the plan and against oneself, and never a ranking between people. Its
guardrails: points only on evidence, the rank shown only by choice, and the detail of
someone's progress kept between them and the people who coach them.

The competency module (M3) and badges (M4) are public inside the organisation, and the
staff key of ADR 8 reaches every teacher. A trainer's progress would then be open to every
colleague, against the plan's guardrails.

## Decision

### A module of its own, the framework as data

- `modules/trainers` holds the programme. The framework (stars, skills and their
  sentences, micro-badges, grades with the star profile each asks for, rank themes,
  achievements) is one signed bundle, imported with `trainers.framework.imported` and
  checked on import, as competency frameworks are. The cyber trainer framework ships with
  the app in French, from the team's own documents, and in English.
- The framework's text carries both languages; the interface picks the reader's.

### What is public and what is private

- Public in the organisation: who is a trainer and who coaches them, micro-badges and
  achievements (small wins are announced the day they are confirmed), grades, the team's
  seasons. A trainer's rank ring shows only if they choose to show it.
- Private: the logbook (hours, deliberate practice, the skill worked on, the action point,
  evidence links, personal measures), observed sessions, the starting assessment and the
  plan. They are sealed with a **coaching key**.

### Coaching keys

- One per trainer, wrapped for the trainer, their coaches and the programme's managers
  (`trainers.manage`), and never escrowed under the staff key, so another teacher cannot
  read it.
- Any of these readers' devices makes a key when it has none to seal with, and passes the
  older keys on to readers who lack them, so a new coach sees the history.
- When a coach steps down, the key counts as exposed and the next record uses a new one;
  they keep what they already held.
- A peer who is not a coach confirms peer badges (public) but cannot write or read the
  private file. When the team moves to peer coaching, the peer becomes a coach.

### Stars and grades

- An observed session records the highest star whose criteria were all seen, the
  audience and the date. A star counts after three such sessions, with two audiences from
  three stars on, and only while every star below counts. The trainer's own reviews are
  kept but do not count.
- A starting assessment grants stars outright, with the hours taught before the logbook.
- The star profile tells which grade is within reach; a coach or a manager awards the
  grade after the exam. The authorizer cannot read the sealed stars, so the exam is the
  check, as the plan wants. Hours are shown as a guide, never a condition.

### Micro-badges

- Confirmed by a coach or a manager for "coach" badges, also by another trainer for "peer"
  badges. For badges the team checks on the work itself ("auto"), the trainer claims them
  with the evidence: the platform cannot yet read the team's documents or labs, so this is
  self-declared and a coach can take the badge back.

### Races, not rankings

- The plan's ghost: dated targets (a star in a skill, a grade), each ahead, behind or
  still to come. A template adds the three yearly grade targets.
- Personal records from the logbook: talking time (lower is better), checks per session,
  retention at day 30.
- Seasons: a team quest with a target and the team's progress, updated by managers and
  coaches.

## Consequences

- The programme follows the team's plan without exposing anyone's progress to colleagues,
  enforced by keys rather than by the interface.
- Rules cannot use private data (devices that cannot open it would derive differently),
  so achievements such as "first five-star level" are awarded by hand.
- "Auto" badges rely on the trainer's word until a check of the work exists: a script in
  the documentation's CI, or xAPI statements from the MOOC, reporting the badge.
- Micro-badges and grades are not Open Badges credentials yet; the credentials module
  issues only organisation badges for now.
- On one shared device, every profile's box sits in the same keyring, so local profiles
  of the same device read each other's coaching keys, as with every private record.

## Amendment: one micro-badge per star (framework 2027.2)

Three micro-badges per skill left stars 1 and 5 without one, and gave some skills two at
star 3, so trainers saw only three steps of a five-star scale. Version 2027.2 has five
badges per skill, one for each star. The 48 first badges keep their ids, so badges already
earned stay earned; nine of them now prepare for a neighbouring star (H3.3, H5.3, H6.1,
H7.2, H8.2, S1.3, S2.3, S5.3, S6.2) and 32 new ones (ids `.4` and `.5`) fill the
other stars. Managers of a programme on the older version are offered the update on the
Trainers page; importing it again replaces the framework and keeps every record.

## Amendment: the logbook first for the trainer (M40)

- The logbook is the trainer's weekly task, so on their own page it comes first, right
  under their rank, with a reminder while the current week is missing; its form stays open
  until that week is logged.
- Coaches and managers start from the grade, then read the logbook before the observed
  sessions and the plan.
- The page lists its parts in a menu that stays at the top while scrolling. The router
  owns the URL's `#`, so the menu scrolls and moves focus instead of changing the URL.

## Amendment: a pre-filled logbook (M42)

- While last week is missing from a trainer's logbook, and they were already in the
  programme that week, it waits in their inbox (the M18 "Needs you" list on Home) with
  the sessions they taught that week and their hours. The page's reminder and its form
  then point at last week; once it's logged, at the current one.
- The form fills the hours taught from the sessions they ran or co-taught that week, over
  by now, and says where the number comes from. Hours typed in win: training given
  elsewhere still counts.
- The hours come from the shared session schedule, so nothing new is stored and the
  logbook stays private.

## Amendment: the action point carries over (M44)

- An action point is worked on for weeks more often than it is done in one, so a week not
  logged yet starts from the latest action point and skill of an earlier week, with a note
  saying where they come from. The trainer keeps them, or changes them once the point is
  acquired. The session wrap-up does the same.
- Weeks already logged show what was logged: nothing is carried over them.

## Amendment: flight records (M50)

- The logbook kept one entry per week, and a new entry for a week replaced the previous
  one: a trainer who logged on Tuesday lost Tuesday's entry by logging again on Friday.
  The logbook is now made of flight records (`trainers.flight.recorded`), each dated on
  a day, added to the others and never replacing them. A trainer can take back one of
  their own records (`trainers.flight.removed`). Both are sealed like the rest of the
  file. Weeks kept the old way stay readable, shown as "the whole week".
- Sessions run on the platform count towards face-to-face hours on their own, from the
  shared schedule, for the sessions taught since the trainer joined the programme
  (earlier ones belong to the hours declared at the starting assessment). A record only
  adds teaching done elsewhere. A week kept the old way may already include its sessions
  (M42 pre-filled them), so it counts for the larger of the two, never for both.
- The face-to-face counter, the grade section and the teacher brief all use the same
  count: hours before the logbook, plus platform sessions, plus teaching elsewhere.
- The section opens on where the trainer stands (hours with their split, deliberate
  practice, weeks logged in a row) and what they are working on, then twelve weeks at a
  glance, then the records grouped by week, the last four open and earlier ones folded.
  The plain list of every entry is gone: it read like a flight recorder dump, not a page
  to show a coach.
- The session wrap-up adds a record dated on the session's day and tied to it, which is
  how the wrap-up knows its logbook step is done.
