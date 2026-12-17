# 13. Guided experience for staff and learners

Status: accepted. Builds on [ADR 8](0008-private-records-and-live-sessions.md) (live
sessions) and [ADR 12](0012-ecsf-aptitudes.md) (ratings in sessions).

## Context

By M15 the platform covered the domain, but the tools were spread across pages. A
teacher who rates a group of twelve on twenty items opened one form per learner. Learners
saw what was locked but not what to do next. M16 to M24 are short milestones that make the
existing features faster to use and easier to find, with as few new events as possible.

## Decisions

### Session focus and rating grid (M16)

- A session can name its **focus**, the competencies it works on (`focus`, at most 60, on
  `classroom.session.scheduled` and `.updated`). The focus used by the interface also
  includes the competencies aligned with the session's course (`focusOf` in
  `modules/assessment`), so a course's alignments don't have to be copied into each
  session. Archived competencies drop out.
- The focus is public like the rest of the session: learners see what they will work on.
- Rating is a **grid** by default: items as rows, learners as columns, one button per
  cell with a roving tab index. Keys 1 to 4 rate, 0 or Delete clears, arrows, Home and End
  move, a click goes to the next rating. One select per row rates everyone on that item.
  Changes stay a draft until saved; the save sends one `assessment.skills.rated` per
  learner, so the event and its rules are unchanged.
- When a session has a focus, the grid opens on it. Job profiles stay available, and the
  per-learner form stays as the **One learner** view, which shows levels reached.

### Live session mode (M17)

- `sessions/:id/live` shows one card per learner for the session's teachers: attendance
  in one tap, a note saved with it, the rubric evaluation, and one-tap ratings on the
  session's focus (tapping the current rating withdraws it). Each tap is one event, the
  same ones the register, evaluations and grid send: there is no live-mode state to sync.
- Marking someone late while the session is on records the minutes since it started;
  afterwards, the register is the place to type them.
- A side list jumps to a card and shows each learner's status. Pinned learners come first;
  pins are a teacher's working aid, kept on the device (`localStorage`), not events.

### "Needs you" inbox (M18)

- The home page lists what waits for the person, each item linking to where it's done:
  - registers not complete for sessions they run, from the last 14 days;
  - sessions that ended with a focus and no rating at all;
  - their sessions starting later today;
  - feedback requests they were invited to and haven't answered;
  - micro-badges whose star a trainer has reached and that they may confirm;
  - grades a trainer now qualifies for (programme managers);
  - credential requests waiting for the issuer key (`credentials.issue`);
  - learners whose current key hasn't reached any of their devices (`records.keep`).
- It is a pure query over the projections (`ui/inbox/inbox.ts`): nothing is stored, and
  an item disappears when the work is done, on every device.
- No "dismiss": an item that can't be done (a key that needs a staff device online) says
  what will make it go away instead.
- Timekeeping certificates aren't listed: HR signs them on demand, there is no request.

### Setup checklist (M19)

- Owners and admins (`tenant.manage`) see a checklist on the home page until the first
  steps are done: import the skill frameworks, enable the trainer programme, fill in the
  training provider, create a group, invite people. Each step links to its page; the two
  that are one action (import all, enable) have a button right there.
- Progress is read from the projections (`ui/setup/setup.ts`), not stored: a step done
  elsewhere or on another device is ticked everywhere. Hiding the list is a device choice.
- **Framework updates** are listed whenever an imported framework is older than the one
  the app ships (competency seeds and the trainer framework), even once the checklist is
  done or hidden. Updating re-imports the framework, which keeps points, ratings, badges
  and alignments.

### Group coverage (M20)

- `competencies/coverage` (staff with `sessions.manage`) shows a heatmap: the items of a job
  profile against the learners of a group, shaded by level, or the trainer skills against
  the enrolled trainers, shaded by stars. Levels and points are already visible within the
  organisation; star levels come from coaching records, so a device that can't open them
  shows fewer stars.
- A row is a **gap** when fewer than half the learners reached its first level. Gaps can
  be selected in one click; **Plan a session** opens the session form for that group with
  the selected items as its focus (`/sessions?plan=<group>&focus=<ids>`), so the loop from
  "what's missing" to "a session on it" ends in the rating grid of M16.
- Each row lists the courses aligned with the item.

### Target job (M21)

- A member chooses the job profile they aim for: `competency.target.set` (object: the
  member, payload: `profile` or nothing to clear it), only for oneself and only a value of
  a job-profile dimension. It is public within the organisation, like points and levels,
  so teachers can see what a learner is working towards.
- `profileProgress` gives the items reached and the missing ones, nearest to their first
  level first. The home page shows the target, its coverage, the next three items and the
  published courses aligned with them; the skill tree shows only the target's items by
  default; course cards say **For your target job** when a course is aligned with a
  missing item; the profiles page sets and shows the target.

### Next step and actionable locks (M22)

- The home page suggests **one** next step, by a rule simple enough to predict
  (`ui/next/nextStep.ts`): a session of theirs going on now; else the course last worked
  on and its first open lesson; else a session later today; else the skill closest to its
  next level (in the target job if there is one, with a course that teaches it); else
  keeping the streak, if gamification is on; else browsing courses. A session that has
  started comes before the lesson to resume because it won't wait.
- Locks are actionable: each missing prerequisite is a link to where it is earned (the
  course, lesson, skill, badge or page of the counter) with how far the learner is
  (`level 0 of 1`, `2 of 5 lessons done`, `40 of 100`), and for a skill, a published course
  aligned with it ("finish Networks 101").

### Since your last visit (M23)

- The home page lists what happened to the learner since their previous visit
  (`ui/digest/digest.ts`): aptitude points by skill (ratings included, most points first),
  ratings from live sessions, badges awarded and not revoked, levels reached, reviews
  received, and attendance or evaluations about them that reached the device.
- It's computed from the projections only; no event is added. The previous visit is kept
  on the device, per organisation and learner: a visit ends after 30 minutes away, and
  what's new starts at the end of the previous one. Within a visit it stays put, so going
  back to the home page doesn't empty it. **Got it** moves it to now.
- Hidden on a first visit and when there's nothing new, so it never shows an empty card.

### Shareable portfolio (M24)

- The learner chooses what to show (badges, job profile coverage, their trainer rank,
  which defaults to their **Show my rank** choice) and prints it, saves it as a PDF from
  the print dialog, shares a link or downloads the signed file.
- The portfolio is a small JSON document signed with the learner's device key (Ed25519,
  holder as a `did:key`). The link carries it compressed (`deflate-raw`, base64url) in the
  URL fragment, which browsers never send: GitHub Pages serves the viewer and never sees
  the data. The shared page (`#/portfolio/shared`) needs no profile, like **Check a
  credential**, and also opens the downloaded file.
- Trust is stated, not implied. The holder's signature only proves the portfolio wasn't
  changed since it was shared. Each Open Badges credential's proof is checked against its
  issuer; when it holds, the page shows what the credential says rather than what the
  portfolio claims, and whether it was issued to the key that signed the portfolio. Badges
  without a credential and coverage are labelled as the holder's own statement, and the
  builder suggests asking for credentials.
- Profiles shown: the target job first, then those started, most covered first, five at
  most, so a portfolio doesn't list twelve profiles at 0%.

### Considered

- A grid made of selects: the native typeahead matches option labels, not digits, and 200
  selects are slow to tab through.
- A W3C Verifiable Presentation for the portfolio: coverage and rank have no JSON-LD
  vocabulary, and canonicalising unknown terms would drop them silently. The credentials
  inside stay standard Open Badges 3.0 and can be checked on their own.
- A hosted portfolio page: there's no server, and a link that holds the data can't be
  taken down or changed by anyone but its holder (who makes a new one).
- Keeping the last visit as an event: it would sync a trace of when each learner opens
  the app to every device of the organisation, which says more than the digest needs.
- Ranking next steps with a score: harder to explain, and a learner who can't tell why
  something is suggested stops trusting it.
- Keeping the target job on the device: a learner on two devices would see two targets.
  Sealing it for the learner and the staff would fail until the learner's key arrives.
- Storing the focus as alignments on the session: alignments grant points on completion,
  which a session doesn't have.

## Amendment: session wrap-up (M43)

- After a session, `sessions/:id/wrap-up` gathers what is left on one screen: the
  learners not marked yet (one tap each, or everyone left present at once), the rating
  grid of the session's focus for the learners present or late, the rubric evaluations,
  and, for a trainer in the programme, the action point of the logbook.
- A checklist at the top says what is done; ratings and evaluations count once the
  register is complete, so "nobody rated" never reads as done because nobody is marked.
- The inbox sends ended sessions there, rather than to live mode or the session page;
  live mode and the session page link to it too.
- The action point is written into the logbook week of the session. An existing week
  keeps its hours, evidence and measures; a new one starts with the hours of the
  sessions taught that week and no deliberate practice, to complete in the logbook.
- Nothing new is stored: the page dispatches the same attendance, rating, evaluation and
  logbook events as the other screens.

## Amendment: coach items in the inbox (M46)

- The "Needs you" inbox (M18) also serves coaches; no second inbox. A coach hears about a
  trainer they coach whose logbook has no entry for the last two full weeks, and about one
  not observed for 30 days, with the next session that trainer teaches in the next two
  weeks as a chance to observe. Managers hear about trainers who have no coach.
- Both count from enrolment, so a new trainer has time to start.
- A coach's device may hold a trainer's private records before it can open them. Those
  trainers are left out rather than shown as quiet: the inbox never says "hasn't logged"
  on a device that simply can't read the logbook yet.
- Nothing new is stored; the trainer is not told, the coach decides how to follow up.
