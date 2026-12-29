# MarteauTerapie

Cybersecurity learning platform: learning paths, courses, lessons, exercises and a built-in
cyber range, with competencies, badges and levels granted to students **and** trainers.

Every action on the platform is an event. Events are logged, can be replayed, and trigger
rules that grant competencies, badges, levels, points and currency.

## Status

Milestones **M0** (core engine, CI), **M1** (profiles, organisations, invites, groups,
access grants, local persistence), **M2** (courses, lessons, quizzes and flag challenges,
learning paths, prerequisites), **M3** (competency framework with ECSF and NICE seeds,
skill tree, levels from content and trainers, skill prerequisites), **M4** (badges,
level tracks, milestones, organisation rules, award explanations, unlock map), **M5**
(feedback requests, peer, learner and trainer reviews, course ratings, aptitude points
from feedback), **M6** (XP, coins, streaks and freezes, avatar and shop, opt-in
leaderboard), **M7** (cyber range labs with a practice range, a simulated terminal and
an HTTP connector for your own range), **M8** (live, encrypted sync between devices
with invite links and device pairing) and **M9** (badges as verifiable Open Badges 3.0
credentials, learning records sent to your LRS with xAPI) **M10** (HTML games in
lessons and as scored exercises) and **M11** (live sessions, attendance register,
rubrics and evaluations, encrypted for staff and the learner), **M12** (statistics
for the organisation, groups, courses and learners, with stats viewers) and **M13** (a
programme to grow trainers: teaching skills, micro-badges, stars, grades and coaching)
and **M14** (learning time for HR, with certificates of completion) and **M15** (ECSF
knowledge, know-how and soft skills rated in live sessions) are done, and **M16** (a
session focus and a keyboard grid to rate the whole group) **M17** (a live mode for
trainers during a session), **M18** (a "Needs you" inbox on the home page) , **M19** (a
setup checklist for new organisations) , **M20** (a coverage heatmap per group) , **M21** (a
target job for learners), **M22** (a next step and actionable locks), **M23** (what's new
since the last visit) **M24** (a shareable portfolio) **M25** (five skill levels aligned with the
industry), **M26** (trainer invites and trainers on their content), **M27** (a simpler
trainer page), **M28** (XP and coins for teaching), **M29** (teaching statistics), **M30** (a
shareable trainer brief), **M31** (named credentials, also for trainers), **M32** (a grid of
who can access what), **M33** (training paths), **M34** (PDFs in lessons), **M35**
(account recovery), **M36** (attendees without an account), **M37** (an ECSF skill
tree), **M38** (revised skill dependencies), **M39** (a skill forge), **M40** (the
logbook first for trainers), **M41** (NICE work roles in the forge), **M42** (a pre-filled logbook), **M43** (a one-screen session wrap-up), **M44** (the action point carried over), **M45** (a class forge), **M46** (coach items in the inbox), **M47** (no locks in the starter skills), **M48** (older browsers such as Opera), **M49** (forge tiers that wrap to fit any screen), **M50** (flight records that add up, with platform sessions counted as face-to-face hours), **M51** (certificates for a whole training, a path or a group's sessions over a few days), **M52** (forge links that read on a phone), **M53** (a person page with badges and forge), **M54** (a skill picker that shows what teaches each skill), **M55** (a page of what the catalog misses), **M56** (gaps by level, with what each skill builds on), **M57** (no more internal or external labels: groups decide), **M58** (an encrypted legal name for certificates and badges only), **M59** (role spaces: every page in three clicks), **M60** (exercises from real work: ECSF deliverables and tasks as practical lessons), **M61** (level guides: what each skill level looks like on the job, with a TWI sheet), **M62** (one look taken from the forge, with a single sidebar and proper phone screens), **M63** (courses in two languages with one progress, translated side by side), **M64** (translations suggested on the device by the browser), **M65** (XLIFF files for translators), **M66** (one trainer role), **M67** (one profile page for everyone), **M68** (the forge as the first view of the skills), **M69** (every certificate in one tab), **M70** (certificates for any training, drawn up from its sessions), **M71** (trainers prepare certificates, an owner or admin signs), **M72** (an end-of-training attestation with what each person showed), **M73** (sign-in by code or by hand, with a sheet to print), **M74** (self-checks and opinions within sessions), **M75** (catch-ups, one-to-ones and departures), **M76** (training and employer files), **M77** (certificates anyone can check), **M78** (renewals and who is up to date), **M79** (the French yearly report) and **M80** (programme and joining instructions) are done too. See [docs/roadmap.md](docs/roadmap.md).

## Getting started

```bash
nvm use          # Node 22
npm ci
npm run dev      # http://localhost:5173
```

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `npm run check`     | typecheck, lint, format check, unit tests         |
| `npm run coverage`  | unit tests with coverage thresholds               |
| `npm run e2e`       | Playwright functional tests against the built app |
| `npm run build`     | production build in `dist/`                       |
| `npm run signaling` | local WebRTC signaling server on port 4444        |

### Live sync

Devices find each other through a public signaling server, which only sees an opaque
room name. To use your own, run `npm run signaling` (or any y-webrtc signaling server)
and build with `VITE_SIGNALING=ws://localhost:4444` (comma-separated for several).
`VITE_STUN` sets the STUN servers; each device can also override the signaling servers
on its Devices page.

### Games made with Claude

In the lesson editor, **Add game** puts an HTML game in the lesson, and **Add scored
game** makes it an exercise. Upload the `.html` file or paste its code (180 KB at most).
**Instructions for Claude** gives a text to paste into the conversation where Claude made
the game: it asks for a single file that reports its score with
`window.parent.postMessage({ type: 'marteauterapie:result', score, passed }, '*')`.
Games run in a sandbox and cannot reach your data; a learner can still fake a score, so
use flags or labs when passing must be proven.

### Live sessions

**Sessions** lists what you teach or attend. Trainers schedule a session for groups and
choose how to meet: in person, the built-in video room (up to six people, directly
between devices), Jitsi, or a link to Teams, Zoom or BigBlueButton. Jitsi is embedded
when an admin sets the organisation's own Jitsi server on the **Integrations** page;
otherwise it opens on meet.jit.si in a new tab. The session page holds the register
and evaluations against a rubric; **Attendance sheets** sums a group up, and both export
to CSV. Attendance and evaluations are encrypted: only the teaching staff and the learner
concerned can read them.

### Statistics

**Statistics** shows attendance and absences, active learners, course completion and time
to complete, scores and pass rates, where learners stop in a course, and the learners who
need attention, with the reasons. A group page shows who completed which course and the
attendance of each session. Owners, admins and **Stats viewers** see the whole
organisation; trainers see their own groups and courses; an admin can make someone (a
programme lead, or an apprentice's tutor) the **stats viewer** of a group, which shares
that group's records with them and nothing else. Every table exports to CSV.

### Trainers

**Trainers** runs a programme to grow the people who teach. An owner or admin picks the
framework (the cyber trainer framework ships with the app: sixteen teaching and people
skills rated from one to five stars, one micro-badge per star, five grades) and names the trainers' coaches: the Trainer role is enough to be in the
programme. A trainer keeps a weekly logbook, claims micro-badges, sets a plan
and races against it; coaches record observed sessions, which earn the stars, and confirm
badges; grades are awarded at an observed exam. Everyone has one profile page; a trainer's adds what they taught, their coaching
file and one card per trainer skill: each
star with its sentence and the micro-badges that prepare it. Teaching earns XP and coins
too: publishing a course or a path, rating a session's learners, and each micro-badge,
achievement and grade in the programme. A trainer's profile shows what they taught and
wrote (sessions and hours, courses, labs, updates, reviews given), and the statistics page
lists every trainer for owners, admins and stats viewers. A trainer can share a signed
brief: the order of hours they taught live (20, 100, 1,000 or 10,000) and the
micro-badges they earned. Trainers get their micro-badges, achievements and grades as Open
Badges credentials, and every credential names its recipient (the name in clear, an email
only hashed). The logbook, observations and plan are
encrypted for the trainer, their coaches and managers only. Ranks show only if the trainer
chooses, as a ring around their photo they can download, and nothing ranks people against
each other.

### Learning time

**Learning time** gives HR the hours each learner followed over a period: the standard
duration of the lessons they completed (set by the trainer on each lesson) and the time
they attended live sessions, with the active time measured behind it. The app counts time
on a lesson or lab page only while it is visible and the learner did something in the last
five minutes, and tells learners so on their own page. Owners and admins fill in the
training provider's details and sign certificates of completion (laid out like the French
certificat de réalisation), which print or save as PDF; the evidence (hours by course,
connection log, live sessions) exports to CSV. Time records are encrypted for the learner,
the staff and stats viewers.

### ECSF aptitudes

The **ECSF key skills and knowledge** framework turns every key knowledge and key skill
of the 12 ENISA job profiles into a competency, typed as knowledge, know-how or soft
skill, in English and French. During a live session, trainers pick a learner and a
profile and rate each item from Discovering to Expert; ratings become aptitude points,
and a new rating in the same session replaces the earlier one. Learners see what they
were rated on, and the **Profile coverage** page shows how much of each profile they have
reached. Ratings and points are visible within the organisation; private remarks belong
in the session's evaluation.

### Rating grid

A session can name its **focus**, the skills it works on; skills aligned with its course
count too, and learners see them on the session page. Trainers rate the whole group in one
grid, items as rows and learners as columns: keys 1 to 4 rate, 0 clears, arrows move, and
one menu per row rates everyone on an item. The **One learner** view keeps the per-learner
form with the levels reached.

During the session, **Live mode** shows one card per learner: attendance in one tap (late
minutes come from the clock), a note, the rubric evaluation and one-tap ratings on the
focus. Pin the learners you are watching to keep them first.

### Needs you

The home page lists what waits for you, each with a link to where it's done: registers to
complete, sessions to rate, sessions starting today, feedback you were asked for,
micro-badges and grades to confirm, credentials to sign and learners waiting for their
keys. An item disappears once the work is done.

Owners and admins of a new organisation get a **setup checklist**: import the skill
frameworks, enable the trainer programme, fill in the training provider, create a group
and invite people. It also offers updates of the frameworks the organisation imported.

### Group coverage

**Skills → Group coverage** shows, for a group, which learners reached each item of a job
profile, as a heatmap (or the stars of each trainer). Rows that fewer than half reached
are gaps: select them and **Plan a session** opens a session for the group with those
items as its focus.

### Target job

Learners choose the job they aim for, from the home page or **Profile coverage**. The home
page then shows how much of it they reached and the next items, with courses that teach
them; the skill tree shows that job's items first, and courses that help are tagged.

The home page also suggests **one next step**: the session going on, the lesson to resume,
the skill closest to its next level or the streak to keep. Anything locked says what's
missing as links, with how far you are and a course that gets you there.

Back after a while, learners see **what happened since their last visit**: aptitude points
by skill, ratings from live sessions, new badges and levels, reviews received and private
records about them that arrived.

From **Badges** or **Profile coverage**, learners build a **portfolio**: badges (with their
Open Badges credentials), job profile coverage and, for trainers who want it, their rank.
They print it, save it as a PDF or share a link that anyone can open without an account:
the link holds the portfolio itself, signed by the learner's key, and each credential's
proof is checked when it's opened.

## Documentation

- [Architecture](docs/architecture.md)
- [Research notes](docs/research.md) (standards we build on: xAPI, Open Badges 3.0, ECSF, NICE)
- [Decisions](docs/adr)
- [Contributing](CONTRIBUTING.md)
