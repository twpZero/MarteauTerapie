# Roadmap

Milestones are vertical slices: each ships working, tested features on GitHub Pages.
M0 to M80 are done.

| #   | Milestone           | Content                                                                                                                                                                    |
| --- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0  | Foundation          | Docs, tooling, CI/CD to Pages, core (events, projections, rules, unlock graph, crypto, store), app shell                                                                   |
| M1  | Identity & tenancy  | Local profiles and keys, roles, tenants and invites, internal/external affiliation, groups, access grants, IndexedDB persistence, live sync between tabs                   |
| M2  | Catalog             | Paths → courses → lessons → exercises (quiz, flag), editors and player, sharing, prerequisites and sequential lessons, derived pass/completion events                      |
| M3  | Competencies        | Dimensions, ECSF + NICE seed and mapping, skill tree view, sort/filter by dimension, levels, content alignments, skill prerequisites                                       |
| M4  | Recognition         | Badges, level tracks, milestones, rules editor, requirement builder, unlock map, award explanations                                                                        |
| M5  | Feedback            | Requests, peer/learner/teacher reviews, course ratings, aptitude points, review badges                                                                                     |
| M6  | Gamification        | XP, coins, streaks and freezes, streak bonuses, avatar and shop, opt-in leaderboard, XP and streak badge criteria                                                          |
| M7  | Cyber range         | Connector port, practice range with a simulated terminal, HTTP connector, lab exercises, objectives, hints, time limits                                                    |
| M8  | Live sync           | Encrypted rooms per organisation (Yjs over WebRTC, IndexedDB), invite links, presence, device pairing, configurable signaling                                              |
| M9  | Interop             | Open Badges 3.0 credentials (eddsa-rdfc-2022, did:key) with a public verify page, xAPI forwarding to an LRS from one admin device                                          |
| M10 | Games               | HTML games (made with Claude, for example) as lesson blocks and scored exercises, sandboxed, stored in the lesson, instructions to paste into Claude                       |
| M11 | Classroom           | Live sessions for groups (built-in video room, Jitsi, any link), attendance register, rubrics and evaluations, CSV sheets, records encrypted for staff and the learner     |
| M12 | Statistics          | Stats viewer role (organisation-wide or per group), dashboards: attendance, absences, enrolment, completion, scores, drop-off, learners at risk, group completion          |
| M13 | Trainer programme   | Framework of 16 teaching skills, 80 micro-badges (one per star), stars from observed sessions, grades, rank rings, logbook, plan race, seasons, coaching keys              |
| M14 | Learning time       | Active time measured in lessons and labs, standard lesson durations, hours followed per learner and period, certificates of completion, evidence export                    |
| M15 | ECSF aptitudes      | ECSF key knowledge and skills as competencies (knowledge, know-how, soft skills), French translations, ratings in live sessions into aptitude points, profile coverage     |
| M16 | Rating grid         | Session focus (skills it works on, plus its course's alignments), keyboard rating grid for the whole group, rate everyone on an item                                       |
| M17 | Live session mode   | One card per learner during a session: attendance in one tap with late minutes from the clock, notes, rubric evaluation, focus ratings, pinned learners                    |
| M18 | Needs-you inbox     | Home page list of pending work: registers, ratings, today's sessions, feedback to give, micro-badges and grades to confirm, credentials, keys                              |
| M19 | Setup checklist     | First steps for owners and admins (frameworks, trainer programme, training provider, groups, invites) with one-click actions, framework updates                            |
| M20 | Group coverage      | Heatmap of a profile's items against a group's learners (or trainer skills against trainers), gaps, aligned courses, a session planned on the gaps                         |
| M21 | Target job          | A learner aims for a job profile: coverage and next items on the home page, skill tree focused on it, courses that help tagged                                             |
| M22 | Next step           | One suggested next step on the home page (session, lesson to resume, nearest skill, streak), locks as links with progress and a course to take                             |
| M23 | Since last visit    | What happened since the previous visit: aptitude points by skill, session ratings, badges and levels, reviews, private records                                             |
| M24 | Portfolio           | Badges with verifiable credentials, job profile coverage, trainer rank if wanted; print, PDF, signed link anyone can check                                                 |
| M25 | Skill levels        | Five levels for skills on Dreyfus stages and e-CF e-1 to e-5, usual industry training, a sentence per item type, in en and fr                                              |
| M26 | Trainers on content | Trainer invites (internal or external, enrolled on joining); author and teachers on courses and sessions, with their rank ring if shown                                    |
| M27 | Trainer page        | One card per skill: the five stars with their sentence and progress, the micro-badges under the star they prepare; observations, logbook, plan below                       |
| M28 | Teacher rewards     | XP and coins for publishing a course or a path, rating a session's learners, trainer micro-badges, achievements and grades; set apart in the settings                      |
| M29 | Trainer statistics  | Sessions taught and their hours, courses, paths and labs written, updates over 12 months, reviews given, sessions rated; on the trainer page and per teacher in Statistics |
| M30 | Teacher brief       | Hours of live teaching as an order (20, 100, 1,000, 10,000), sessions, courses and labs, micro-badges earned; printed or shared as a signed link like the portfolio        |
| M31 | Named credentials   | Recipient named in every credential (name in clear, email hashed with a salt); Open Badges for trainer micro-badges, achievements and grades, in the teacher brief         |
| M32 | Access grid         | Who can access what: every course and path against everyone and each group, one select per cell, several rows changed at once, a warning when externals are left out       |
| M33 | Training paths      | Sections of course, lab and session steps, optional or required, in any order or one after the other; progress, time left, Continue, home next step, completion badge      |
| M34 | PDFs in lessons     | A PDF of up to 5 MB in a lesson, kept in the shared log and synced; shown in the page and downloadable; sync messages of any size over WebRTC                              |
| M35 | Account recovery    | A recovery kit under a passphrase that can only add a device; a recovery link approved by an administrator; every recovery logged for the person and the admins            |
| M36 | Guest attendees     | Staff add attendees without an account to groups, registers and evaluations; a claim link lets the attendee take it over, records included                                 |
| M37 | ECSF skill tree     | The 149 ECSF items in a tree from 13 roots, with what each builds on: a recommended order that never locks; shown on each skill, editable                                  |
| M38 | Skill dependencies  | Every built-in dependency reviewed: the starter skills keep their five locks and gain what they build on; a new bundle version offered as an update                        |
| M39 | Skill forge         | A wheel of branches (job roles or aptitudes) with octagonal tiles generated on the hammer theme, lit as they are earned, glowing when ready                                |
| M40 | Logbook first       | The logbook first on a trainer’s own page, with a reminder for the current week; after the grade for coaches; a menu of the page’s parts                                   |
| M41 | NICE in the forge   | NICE work roles arrange the forge: five categories, a work-role filter, and ECSF items borrowed through the crosswalk                                                      |
| M42 | Pre-filled logbook  | Last week waits in a trainer’s inbox until logged, with the hours of the sessions they taught already in the form                                                          |
| M43 | Session wrap-up     | After a session, one screen for what is left: the register, the focus ratings, the evaluations and the logbook action point                                                |
| M44 | Action point kept   | A new logbook week starts from the latest action point and skill, kept while being worked on, changed once acquired                                                        |
| M45 | Class forge         | Staff draw a group's forge: tiles lit where most of the group started, glowing where it is ready, planning a session in a click                                            |
| M46 | Coach inbox         | The inbox tells coaches about a trainer quiet for two weeks or due an observation, with the next session they teach                                                        |
| M47 | Starter unlocked    | The five starter locks become recommendations, so earned levels always count; the update clears them, organisations keep their own                                         |
| M48 | Older browsers      | Ed25519 and X25519 in JavaScript where WebCrypto lacks them (older Opera), and a message instead of a blank page                                                           |
| M49 | Forge display       | Wide tiers wrap to fit the board; nothing runs under the side panel; phone layout                                                                                          |
| M50 | Flight records      | Logbook entries add up instead of replacing the week; platform sessions count as face-to-face hours on their own                                                           |
| M51 | Training certs      | Certificates for a whole training: a path, or a group's sessions over a few days, signed for everyone at once                                                              |
| M52 | Forge links         | Links run in the gaps between tiles; a tap shows a tile's links, a second opens it                                                                                         |
| M53 | Person page         | A page per person: avatar, badges, levels, forge and links to coverage, time and stats                                                                                     |
| M54 | Skill picker        | One picker for courses and sessions: search or browse by area, with what teaches each skill                                                                                |
| M55 | Catalog gaps        | What the catalog misses per job profile or area, with a group's progress; gaps become a draft course                                                                       |
| M56 | Gaps by level       | The gaps page shows levels taught and what each skill builds on; drafts aim at the first missing level                                                                     |
| M57 | Groups decide       | No more internal/external labels on people or content: organisations and groups decide who sees what                                                                       |
| M58 | Legal name          | An encrypted legal name, read by the person and staff, printed only on certificates and verifiable badges                                                                  |
| M59 | Role spaces         | Home, Learn, Teach, Manage, Me: every page in three clicks, bottom bar on phones                                                                                           |
| M60 | Real-work exercises | ECSF deliverables, parts and tasks become practical lessons on know-how                                                                                                    |
| M61 | Level guides        | Each skill level says what it looks like on the job, with a TWI sheet and hours of practice                                                                                |
| M62 | Forge look          | One identity for the whole app, a single sidebar, a home that starts with the next step, and phone screens                                                                 |
| M63 | Course translations | Courses and paths in English and French: translated side by side, published per language, flagged when the original changes                                                |
| M64 | Suggested texts     | The browser suggests missing translations on the device; learners see them once an editor accepts them                                                                     |
| M65 | Translator files    | Course texts out to a translation tool and back as XLIFF 1.2, with a summary before importing                                                                              |
| M66 | One trainer role    | Teachers and trainers are one role, and the role puts people in the programme                                                                                              |
| M67 | One profile page    | Everyone has one page: overview, skills, teaching and coaching, each for those who may read it                                                                             |
| M68 | Forge first         | The Skills tab opens the forge; the list is its second view, one click away                                                                                                |
| M69 | Find certificates   | A tab with every certificate by training, one search, a class printed together, withdraw or correct with a trace, the ministry's natures of action                         |
| M70 | Certify from class  | One screen to certify any training, from the session wrap-up: people, hours and dates already filled in                                                                    |
| M71 | Prepare then sign   | Trainers check certificates and send them; an owner or admin signs them all, or sends them back with a word                                                                |
| M72 | Attestation         | An end-of-training attestation signed with each certificate: objectives, levels shown, rubrics and exercises                                                               |
| M73 | Sign-in             | Learners sign each half-day with a changing code or on the trainer's device; a sheet the trainer signs and prints                                                          |
| M74 | Self-check          | Learners place themselves before and after a session, and say what they thought, then again three months later                                                             |
| M75 | Follow-up           | Catch-ups, one-to-ones for people who went quiet, practice at work with its look back, and departures                                                                      |
| M76 | Training files      | One document per training with what is there and missing, and a file per employer with only their people                                                                   |
| M77 | Checkable papers    | A QR code on certificates that anyone can check without an account, Open Badges download, RNCP or RS code                                                                  |
| M78 | Renewals            | Trainings valid one to three years, reminders 60 days before, and a register of who is up to date                                                                          |
| M79 | Yearly report       | Frames E, F and G of the French yearly training report, with the notice’s checks and the list of trainees                                                                  |
| M80 | Before a training   | Programme and joining instructions from the sessions, to print or copy, with a calendar file and a disability contact                                                      |

## Carried over

- Exercise kinds tied to a competency (auto-alignment from the exercise editor).
- Anonymous reviews: today the interface hides names, but events are signed by their
  authors (needs a server or blind signatures).
- Calibrated peer review (reviewers first grade reference work, their weight follows
  their accuracy) and review deadlines with reminders.
- Nested expressions (an "any of" inside an "all of") in the requirement builder; they
  are kept and shown as text, but only one level can be edited.
- Organisation rules with conditions on the event (score, attempts) and a visual editor
  for the unlock map; the map is a table for now.
- A path assembled after its courses were finished counts as done for unlocking, but its
  `catalog.path.completed` event only appears with the next course completion.
- Official NICE work role ids and ECSF e-CF competences in the seed (needs a licence check
  and a verified source file).
- A rating scale and points per rating set by the organisation, calibrated on real use;
  ratings in self-paced exercises and peer feedback against ECSF items.
- Translations edited in the framework manager (today they come with imported bundles).
- Rich text editor and media uploads (needs storage; links only for now).
- A time zone per member for streaks (today the organisation's time zone is used).
- Seasons or weekly leagues for the leaderboard, and team (group) leaderboards.
- Coins that expire or a cap on daily earnings, if inflation shows up in real use.
- Signed receipts from ranges for objective verdicts (see ADR 5), and range sign-on
  through the organisation's identity provider.
- More practice scenarios, scenario authoring in the app, and team labs (several learners
  on one lab).
- Teacher view of lab sessions in progress, with the option to extend or stop one.
- Hiding quiz answers from members who inspect the data (needs a server or commitments).
- Key rotation when a member leaves or is removed, and group keys for restricted content.
- Store-and-forward so data reaches devices when nobody else is online: our own relay, or
  Nostr relays carrying the sealed events (see ADR 2).
- TURN servers for networks where direct WebRTC connections fail.
- Encrypting the local event log at rest, and removing a device key (lost device).
- Credential revocation (a hosted status list), credentials for levels and competencies,
  and CLR 2.0 transcripts.
- Handing the issuer key to another admin's device instead of making a new one.
- Voiding xAPI statements when a badge is revoked, and an xAPI profile (cmi5) for courses.
- Encrypting the LRS secret at rest, and LTI 1.3 launch when a server is allowed.
- Verified game results (a server replaying the game, or signed results), so a scored
  game can prove a skill; today a learner can fake the result from the console.
- Embedding games hosted elsewhere by URL, and games larger than 180 KB (needs storage).
- Self check-in for sessions (a code shown on the teacher's screen), and reminders.
- xAPI statements for attendance (`attended`), sent by a staff device that can read them.
- Per-group keys, so a learner in two groups can be followed separately in each.
- Statistics: date ranges and terms, thresholds for learners at risk as organisation
  settings, comparisons between cohorts, and exports for the student information system.
- A role of its own for outside tutors, instead of joining as a student.
- Recording sessions, and Jitsi tokens (JaaS or a university Jitsi with authentication).
- Automatic checks for the micro-badges marked as such (a CI job or xAPI statements
  proving the evidence), instead of a self-claim.
- Micro-badges and grades issued as Open Badges 3.0 credentials, like badges (M9).
- A framework editor in the app, and importing a framework from a JSON file.
- Share images for micro-badges and achievements, like the rank ring download.
- Sign-in sheets signed by learners, and learner self-check-in for live sessions.
- A time budget per course with alerts, and funders' own file formats for hours.
- Learning time sent to the LRS as xAPI durations.
