# Architecture

## Goals that drive the design

1. **Every action is a trigger.** Anything a user does is recorded as an event that can be
   logged, replayed, and can fire rules (grant competency, badge, points...).
2. **Recognition is data, not code.** Competencies, badges, levels, their mappings, unlock
   prerequisites and reward rules are all editable content.
3. **Static hosting first** (GitHub Pages), real-time collaboration, encrypted data,
   and a path to a real backend without rewriting the domain.
4. **Modular.** New features are new modules; the core does not change.

## Big picture

```
 ┌──────────────────────────── UI (React) ────────────────────────────┐
 │ features/*  (catalog, skill tree, profile, feedback, range, admin) │
 └───────────────▲──────────────────────────────┬─────────────────────┘
                 │ read models (projections)    │ commands
 ┌───────────────┴──────────────────────────────▼─────────────────────┐
 │ modules/*  domain: identity, tenancy, groups, catalog, competency, │
 │            recognition, feedback, gamification, range              │
 │   each module = commands + event types + projections + rules      │
 └───────────────▲──────────────────────────────┬─────────────────────┘
                 │                              │ append(event)
 ┌───────────────┴──────────────────────────────▼─────────────────────┐
 │ core/  events · projection · rules engine · unlock graph · crypto  │
 │        store (EventStore interface) · sync (SyncRoom, Replicator)  │
 └───────────────▲──────────────────────────────┬─────────────────────┘
                 │                              │
        IndexedDB (local log)      Yjs doc ⇄ WebRTC peers / tabs / (relay later)
```

Dependency rule: `app → ui → modules → core`, and `app → adapters → core`. Never the other way. `core` has no React and
no browser-only APIs outside adapters; it runs in Node for tests. Enforced by lint.

## The event (single source of truth)

xAPI-shaped envelope, signed by its author:

```ts
interface DomainEvent<T = unknown> {
  id: string; // ULID: sortable, unique
  type: string; // "catalog.lesson.completed" (module.entity.verb)
  verb: string; // xAPI verb IRI, e.g. http://adlnet.gov/expapi/verbs/completed
  actor: string; // user id
  object: { kind: string; id: string };
  result?: { score?: number; success?: boolean; completion?: boolean; extra?: object };
  context: { tenant: string; scope: Scope; causedBy?: string; source?: 'user' | 'rule' | 'system' };
  payload: T;
  time: string; // ISO timestamp (author clock)
  hlc: string; // hybrid logical clock: total order across devices
  sig?: string; // Ed25519 signature of the canonical event
}
```

- **Append-only.** Corrections are new events (`...revoked`, `...amended`).
- **Total order** by `hlc` then `id`, so every device replays to the same state.
- **`causedBy`** links rule-generated events to the event that triggered them, giving a full
  explanation chain ("you got this badge because of these three events").

## Projections (read models)

A projection is a pure reducer `(state, event) => state`. State is never stored as truth:
it is rebuilt from the log (with snapshots for speed). Adding a feature = adding a
projection; old events are replayed into it, so new features work on past history.

Replay = run the log, or a slice of it, through projections. Used for audit, debugging,
"what did this student do", and time travel in the admin UI.

## Rules engine (the "trigger" part)

Rules are data:

```jsonc
{
  "id": "rule.finish-web-basics",
  "when": { "type": "catalog.course.completed", "object.id": "course.web-basics" },
  "if": { "all": [{ "fact": "result.score", "gte": 0.8 }] },
  "then": [
    { "emit": "competency.granted", "competency": "comp.web-recon", "level": 1 },
    { "emit": "gamification.points.awarded", "amount": 50 },
  ],
}
```

- Conditions can query projections (counts, aggregates), which covers cases such as
  "teacher gets the badge after ≥3 peer reviews and ≥10 student reviews averaging ≥4".
- `forEach: { query, args }` fans a rule out over a list returned by a query; `if`, `then`
  and `onceKey` then also see `{{item...}}`. It turns "this path is now complete" or "this
  course grants these three competencies" into one rule instead of one rule per object.
- Emitted events carry `source: "rule"` and `causedBy`; rules run deterministically during
  replay, with idempotency keys so they never double-grant.
- Only the **authoritative evaluator** may sign rule outputs (see trust model): in v1 the
  replay is deterministic on every client, so rule outputs are _derived_, not stored.

## Unlock graph (prerequisites and milestones)

One generic graph for everything that can be locked: path, course, lesson, exercise,
badge, level, milestone, range lab. A node's requirement is an expression:

```jsonc
{ "all": [
    { "completed": "course.linux-101" },
    { "competency": "comp.networking", "minLevel": 2 },
    { "any": [ { "badge": "badge.ctf-rookie" }, { "atLeast": 2, "of": [...] } ] }
] }
```

Evaluated against projections; cycles are rejected when content is saved.

## Domain modules

| Module       | Responsibility                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| identity     | users, profiles, roles (student, teacher, admin), keys                                                       |
| tenancy      | tenants, members, invites, sharing between tenants                                                           |
| groups       | groups of users; visibility grants given to groups                                                           |
| catalog      | learning paths → courses → lessons → exercises; courseware basics                                            |
| competency   | competencies with dimensions (domain, job, category, framework), skill trees, framework mappings (ECSF/NICE) |
| recognition  | badges, level tracks, milestones, organisation rules, award explanations                                     |
| feedback     | feedback requests, reviews, course ratings, consolidation into aptitude points                               |
| gamification | XP, coins, streaks and freezes, avatar and shop, opt-in leaderboard                                          |
| range        | lab exercises and objectives, range connector port, practice range, connected ranges                         |
| keyring      | device box keys, the staff key and learners' keys for private records                                        |
| classroom    | live sessions, attendance, rubrics and evaluations, the organisation's video server                          |
| stats        | learning activity per learner, and statistics by course, group, learner and organisation (read-only)         |
| trainers     | trainer programme: teaching skills and stars, micro-badges, grades, ranks, logbook, plan, seasons            |
| timekeeping  | learning time records, hours followed, training provider details, certificates of completion                 |
| assessment   | aptitude ratings given in live sessions, turned into aptitude points                                         |

Each module exports a `ModuleDefinition`: event types (with schemas), commands,
projections, default rules, and seed data. The app registers modules at startup; nothing
in core knows a module exists.

## Identity, organisations and permissions (M1)

- **Identity:** a user is created by a self-signed `identity.user.registered` event that
  carries their public key. Each device holds its own non-extractable private key
  (IndexedDB); a new device is added with `identity.key.added`, signed by an existing key.
  A guard rejects any event whose signing key does not belong to its actor.
- **Organisations (tenants):** the creator is owner. Members join with invite codes
  (roles, max uses, expiry, revocation). Teachers may only
  invite students. There is always at least one owner. A guard rejects events inside an
  organisation from non-members.
- **Capabilities** are a role → capability table (`tenant.manage`, `members.invite`,
  `groups.manage`, `content.author`, `content.review`, `access.manage`), so modules ask
  `can(state, tenant, user, capability)` rather than checking roles.
- **Groups:** created by teachers and admins; their creator manages them. Members are
  learners, managers or stats viewers (M12).
- **Access:** content registers itself as a resource, owned by its author. Owners and
  admins grant `view`, `review` or `edit` to a user, a group or the whole organisation.
  `canAccess()` is the single check every module and screen uses. Organisations and groups
  draw the line between insiders and outsiders: there is no audience label on content or
  people ([ADR 26](adr/0026-groups-not-audience-labels.md)).

## Catalog (M2)

- **Structure:** learning paths → courses → lessons → exercises. Lessons hold content
  blocks (Markdown text, video, HTML game). Exercise kinds are plugins with pure
  `validate` and `grade` functions (`quiz`, `flag`, `game`; `lab` comes with M7).
- **Games** (see [ADR 7](adr/0007-html-games-in-lessons.md)): HTML stored in the lesson
  event, at most 180 KB per lesson so sync can carry it, run in a sandboxed `srcdoc`
  frame with an opaque origin. A `game` exercise grades the score the game posts back.
- **Publishing and visibility:** a new course or path is registered with the access module
  by a rule, owned by its author. Learners see it once it is published _and_ shared with
  them; editors always see it (preview).
- **Grading is part of the projection:** an attempt event carries the raw answer and the
  projection computes the score, so a client cannot claim a pass. Flags are stored as
  salted SHA-256 hashes, never in clear.
- **Derived events:** `catalog.exercise.passed`, `catalog.course.completed` and
  `catalog.path.completed` are emitted by rules (and rejected if authored), so badges and
  competencies react to them.
- **Unlocks:** courses and lessons take a requirement expression; courses can also be
  sequential. Requirement kinds are pluggable: the catalog answers `completed` for courses,
  lessons, exercises and paths, the competency module answers `competency` (a level), and
  badges will add theirs in M4.
- **Known limit:** quiz answers are part of the tenant's log, so a member who inspects the
  data can read them (flags are safe). Server-side grading, or graders that only publish a
  commitment, will close this once a server is allowed.

## Competencies (M3)

- **Per organisation:** each organisation owns its framework. **Dimensions** classify
  competencies (IT domain, category, ECSF role profile, NICE work role...); a dimension
  holds **values**, optionally nested (NICE category → work role). **Competencies** have
  tags (dimension values), a parent in the skill tree, a number of levels with the
  aptitude points needed for each, and optional prerequisites. **Mappings** link values or
  competencies (`equivalent`, `broader`, `narrower`, `related`): the ECSF ↔ NICE crosswalk
  is one.
- **Frameworks are signed bundles:** `competency.framework.imported` carries a whole
  framework in one event, so an import is atomic, replayable and editable afterwards.
  Bundles declare what they need (`requires`), and every change to the framework is
  checked for dangling references and parent or prerequisite cycles before it is
  accepted. Removing a value or a dimension cascades: tags and mappings go, children
  move up.
- **Seeds:** ENISA ECSF v1 (12 role profiles with their summary statements, and their 149
  key knowledge and key skills as competencies, typed knowledge, know-how or soft skill;
  CC BY 4.0), NICE Framework Components v2.2.0 (5 categories, 42 work roles, without
  official ids), an indicative ECSF ↔ NICE crosswalk and 22 starter skills. The NICE
  descriptions, the crosswalk, the starter skills, the soft-skill classing and all French
  text are ours and are labelled as such.
- **Translations:** competencies, dimensions and values carry optional `translations`
  per language; pages show the reader's language, else the text as written.
- **Levels:** a learner's level is the highest of the levels granted and the level their
  aptitude points reach, capped by the competency's levels. Prerequisites lock a
  competency: evidence still accumulates, but the level reads 0 until they are met.
  The `competency` requirement kind returns this level, so any content can require
  "level 2 in Reconnaissance".
- **Alignments:** an author links a course, lesson, exercise or path to a competency with
  a level and points. The `competency.from-alignment` rule fans out over the alignments of
  whatever was passed or completed and emits `competency.granted` once per learner and
  object, with the content as evidence.
- **Manual recognition:** reviewers (`content.review`) grant levels or points to someone
  else, with a note; managers revoke. `competency.points.adjusted` is reserved for rules,
  and feedback consolidation (M5) will use it.

## Recognition (M4)

- **Badges** belong to an organisation, have an audience (everyone, learners or
  teachers) and either criteria, a requirement expression checked after every relevant
  event, or none, in which case reviewers award them by hand with a note. Awards are
  permanent: if criteria stop being met later, the badge stays. A manager can revoke an
  award; a revoked automatic badge is not awarded again by the rules.
- **Level tracks** are ordered steps, each with its own requirement ("Rookie", "Scout",
  "Expert"). A member's level on a track only goes up, one `recognition.level.reached`
  event per step, so the log shows when each step was reached.
- **Milestones** are named requirement expressions. They are computed, not stored: a
  milestone is reached while its expression holds. Other content can require one.
- **Organisation rules:** a manager writes "when _a course is completed_ (optionally
  _this course_), grant _a badge_ or _level 2 and 20 points in a skill_". They are
  stored as events and compiled into ordinary engine rules through a **rule source**
  (`ModuleDefinition.ruleSources`): the engine asks each source for the rules that are
  active in the current state, so a saved rule applies from that point in history and
  replays the same way. A rule can only grant what exists, and it is checked when saved.
- **Requirement kinds** added by recognition: `badge`, `level` (with the step as
  minimum), `milestone`, plus counters for "any N" criteria: `courses`, `lessons`,
  `paths` (catalog), `competencies` (competency) and `badges`. Expressions are validated
  once, in core (`requirementErrors`: at most 200 leaves, depth 8).
- **One requirement builder** edits every prerequisite and criterion in the app (course,
  lesson, skill, badge, level step, milestone): all of, any of, or at least N of a list
  of requirements of any kind. Deeper expressions are kept and shown as text.
- **Explanations:** a badge page walks `runtime.explain(event)` back to the first event
  that caused the award and lists each step with the rule that produced it, for example
  "Sara completed the lesson", then "completed the course" (catalog rule), then "earned
  the badge" (badge criteria rule).
- **Unlock map:** one table of every course, lesson, skill, badge, level track and
  milestone with what it requires and what it unlocks, plus cycle and missing-reference
  checks from the core unlock graph.

## Feedback (M5)

- **Requests:** a member asks for feedback on a skill, on their teaching (optionally a
  course) or on a piece of work (a link to a video, write-up or repository). They invite
  members, groups or the whole organisation, and set a rubric of one to six criteria.
- **Reviews:** invited members rate each criterion from 1 to 5 and may comment. A
  reviewer can update their review until the request is closed. The review records how
  the reviewer stands to the person reviewed (`peer`, `learner` or `teacher`, from their
  roles), and the authorizer checks that it is true.
- **Course ratings:** a learner who finished a course rates it from 1 to 5. The rating
  counts as feedback from a learner for the course owner, so teachers collect learner
  feedback without having to ask.
- **Consolidation:** closing a request on a skill runs the `feedback.consolidate` rule. It
  takes the weighted average of the reviews (teachers count double by default), leaves
  out the highest and the lowest from five reviews on, and emits
  `competency.points.adjusted` worth `maxPoints × (average − 1) / 4`. Below the minimum
  number of reviews nothing is given. Feedback adds points and never takes them away.
  Admins set the minimum, the points and the weights per organisation.
- **Badge criteria:** requirement counters `reviewsFromPeers`, `reviewsFromLearners`,
  `reviewsFromTeachers` and `rating` (average received), so a teacher badge can need
  "3 reviews from peers, 10 from learners, average 4 or more". Reviews and ratings
  trigger the badge and level checks of the recognition module.
- **Privacy:** the person asking sees results only once there are enough reviews, and
  sees comments with the reviewer's relation but not their name; admins see names. The
  events are signed by their authors and shared with the organisation, so this is
  discretion in the interface, not anonymity: true anonymity needs a server or blind
  signatures (see the roadmap).

## Gamification (M6)

- **XP and coins:** the rules `gamification.reward-actor` and `gamification.reward-subject`
  emit `gamification.reward.granted` when an exercise is passed, a lesson, course or path
  is completed, a badge or level is awarded, a review is written or a course is rated.
  The `onceKey` holds the event type and the object, so a learner is paid once per thing:
  passing the same exercise again gives nothing. Admins set the amounts per organisation,
  can turn any reward off, or switch the whole game off.
- **Streaks:** a day counts when the member attempts an exercise, completes a lesson,
  writes a review or rates a course. Days follow the organisation's time zone. Today does
  not break a streak until it is over. A streak freeze bought on or before a missed day
  covers that day. Streak bonuses (3, 7 and 30 days by default) are paid once per streak.
- **Shop and avatar:** coins buy avatar parts (glyphs, backgrounds, frames) and streak
  freezes. Every organisation opens with a stocked shop; admins edit prices, add items or
  withdraw them. The shop is cosmetic only: coins never buy content, grades or skills.
  Members can wear only free or owned parts, and the authorizer checks it.
- **Coins by hand:** anyone who can review content can give a member up to 500 coins
  with a reason, never to themselves.
- **Leaderboard:** off by default. When an admin turns it on, it shows the XP of the last
  seven days or of all time, and each member can hide themselves.
- **Badge criteria:** requirement counters `xp` and `streak` (best streak), so a badge can
  need "1000 XP" or "a 7 day streak".
- **Header chip:** the current streak and balance link to the rewards page.

## Permissions

- Roles at tenant level; visibility grants on content to **groups** (or users).
- Commands check permissions before emitting; projections drop events whose signer was not
  allowed to emit them at that point in history (so a tampered client cannot grant itself
  a badge: other clients simply ignore the event).

## Trust, encryption and sync

- **Signing:** each user has an Ed25519 key pair. Every event is signed. The tenant is
  created by a genesis event; role assignments are signed by admins, forming a chain of
  trust from the tenant owner.
- **Encryption:** payloads are encrypted with AES-GCM using the tenant key (and later a
  per-group key for restricted content, and a per-user key for personal data, enabling
  crypto-shredding for GDPR).
- **Sync (M8):** see [ADR 2](adr/0002-static-hosting-encrypted-sync.md). `core/sync`
  holds the `SyncRoom` port (a grow-only map of sealed events) and the `Replicator`,
  which seals what this device knows for the room and appends what it receives to the
  event store. `adapters/sync` implements rooms with Yjs over WebRTC (and an in-memory
  version for tests), and the `SyncManager` keeps one room per organisation key, with
  presence (who is online, pairing requests).
- **What travels:** the organisation's events, plus the profile events (name, public
  keys) of the people who act in it. Events are sealed with the organisation key on the
  wire and in the room's IndexedDB copy; the local event log itself is not encrypted.
- **What is checked:** everything received goes through the runtime like local events:
  signature, key owner, permissions at that point in history. A peer with the key can
  read, but cannot write in someone else's name or give itself a role.
- **Joining and pairing:** invite links carry the key in the URL fragment; pairing links
  let a new device ask for its own key to be added, approved on a device that already
  holds the profile after comparing a six-digit code.
- **Private records (M11):** attendance and evaluations are sealed again, for the staff
  and the learner concerned only. See [ADR 8](adr/0008-private-records-and-live-sessions.md).
  A group's stats viewers also receive its learners' keys (M12,
  [ADR 9](adr/0009-statistics-and-stats-viewers.md)).
- **Coaching records (M13):** a trainer's logbook, observations, assessments and plan are
  sealed with a coaching key of their own, held by the trainer, their coaches and the
  managers of the programme, and never escrowed. See
  [ADR 10](adr/0010-trainer-programme.md).
- **Learning time (M14):** learners seal their own time records with their member key;
  staff devices give every member a key once their device is known. See
  [ADR 11](adr/0011-learning-time.md).
- **Honest limit of v1:** without a server, anyone holding the organisation key can read
  its other data, and data syncs only while a peer that has it is online. Signatures still
  prevent forgery. Fine for a pilot; a relay plus group keys and key rotation close the
  gap.

## Cyber range (M7)

See [ADR 5](adr/0005-range-connector-port.md) and [the range API](range-api.md).

```ts
interface RangeConnector {
  listScenarios(): Promise<ScenarioSummary[]>;
  getScenario(id): Promise<Scenario>;
  startLab({ scenario, tenant, user, minutes }): Promise<LabSession>;
  status(session): Promise<LabSession>;
  exec?(session, command): Promise<string>;
  check(session, objective, answer?): Promise<CheckResult>;
  stopLab(session): Promise<void>;
}
```

- **Labs are exercises.** A teacher adds a scenario to a lesson; the exercise (kind `lab`)
  copies its briefing and objectives, and sets the share of points needed to pass and a
  time limit. Lessons with a lab cannot be completed until the lab passes, and
  competencies aligned with the exercise are granted as usual.
- **Objectives:** a flag (checked by the platform from a salted hash) or a check by the
  range ("the process is stopped"), whose verdict is recorded. A hint halves the points
  of its objective but never blocks a pass. Progress is kept per learner and exercise,
  across lab sessions, so an expired or lost lab costs time, not work.
- **Events:** the learner authors `range.lab.started`, `range.objective.submitted`,
  `range.hint.revealed` and `range.lab.stopped`; submissions are refused once the lab is
  stopped or past its time limit (event time, so replay agrees). The rule
  `range.objective-passed` derives `range.objective.passed`, and `range.lab-passed`
  derives `catalog.exercise.passed` with the score once enough points are met.
  `runtime.explain` shows the chain submission → objective → exercise → lesson.
- **Practice range:** `MockRangeConnector` runs three scenarios (web recon, SSH brute
  force triage, crypto miner containment) on simulated machines: a read-only file system,
  `ls`/`cd`/`cat`/`grep`/`head`/`tail`/`wc`/`sort`/`uniq` with pipes, and scripted tools
  (`nmap`, `curl`, `ps`, `kill`, `ss`, `iptables`) whose output can depend on what the
  learner already did. Sessions live in the page.
- **Own ranges:** admins (`range.manage`) connect ranges that follow the HTTP contract,
  test them and turn them on or off. A lab only starts on an enabled range.
- **Rewards and badges:** meeting an objective earns XP and coins, lab work keeps a
  streak alive, and `objectives` and `labs` counters are available as badge criteria.

## Adapters

`src/adapters/browser` implements core interfaces with browser APIs: `IndexedDbEventStore`
(durable log, shared live with other tabs over BroadcastChannel), `KeyVault` (signing keys)
and `Settings`. The UI receives device services through `SessionProvider`, so tests inject
in-memory fakes and other platforms can bring their own.

## Front end

- React + TypeScript (strict) + Vite, hash routing (GitHub Pages friendly).
- i18n FR/EN from day one; WCAG 2.2 AA as the accessibility target.
- Feature folders mirror modules. UI reads projections through hooks and sends commands.

## Testing

- **Unit (Vitest):** core and modules are pure, so most logic is tested without a browser.
- **Scenario tests:** given events → when command → then emitted events / projection state.
- **Functional (Playwright):** key journeys on the built site.
- CI gate: typecheck, lint (incl. dependency boundaries), unit tests with coverage, build, e2e.

## Interop (M9)

See [ADR 6](adr/0006-interop-credentials-and-xapi.md).

- `modules/credentials`: the issuer (`did:key`), credential requests and issued
  credentials as events; `buildCredential` makes an Open Badges 3.0 credential and
  `proof.ts` signs and checks `eddsa-rdfc-2022` proofs (loaded on demand). The issuing
  device runs a small signer in the UI that answers pending requests.
- `modules/xapi`: `statementFor(event, state)` maps learning events to xAPI statements.
- `adapters/xapi`: `LrsClient` (statements resource, Basic auth, `X-Experience-API-Version`),
  `XapiForwarder` (one organisation, remembers sent event ids, retries) and `XapiHub` (the
  device's forwarders and LRS settings).
- Pages: Integrations (issuer key, LRS) for owners and admins, the credential panel on a
  badge, and a public verify page.

## Classroom (M11)

See [ADR 8](adr/0008-private-records-and-live-sessions.md).

- `core/runtime/vault.ts`: event types may declare `sealWith`; the runtime seals those
  payloads through a `PayloadVault`, projects them where a key opens them, and marks them
  `sealed` elsewhere. `Runtime.reopen()` retries once keys arrive.
- `core/crypto/boxes.ts`: X25519 box keys and key wrapping (HKDF-SHA256, AES-GCM).
- `modules/keyring`: box and key-share events, and `keyringPlan`, what a staff device
  should do next. `adapters/keyring`: the device's `Keyring`, both the vault and the
  keeper (`KeyKeeper` runs it in the UI).
- `modules/classroom`: sessions, attendance (private), rubrics, evaluations (private),
  the Jitsi server setting; `attendanceSummary` and `rubricScore` for M12's statistics.
- `adapters/video`: `MeshCall`, peer-to-peer video for up to six people over the sync
  signaling servers.
- Pages: Sessions, a session (video, register, evaluations, or the learner's own
  record), evaluation criteria, attendance sheets per group, and the video server on the
  Integrations page. Registers and sheets export to CSV (semicolons in French).

## Statistics (M12)

See [ADR 9](adr/0009-statistics-and-stats-viewers.md).

- Roles: organisation stats viewers (`analyst`, `stats.view`), group stats viewers
  (group role `viewer`, given with `stats.grant`), and teachers for their own groups and
  courses. `statsScope()` says what a user may see.
- `modules/stats`: the `stats.activity` projection (active days, first touch per lesson
  or exercise), and pure queries: `courseStats` (completion, median days, scores, lesson
  funnel, exercises), `learnerStats` (attendance, activity, scores, evaluations, risks),
  `groupStats`, `overview` and `learnerReport`.
- `modules/keyring`: `viewersOf` and `readsRecordsOf` extend who receives a learner's key,
  and a member key is replaced once it reached someone no longer entitled.
- Pages: Statistics (key figures, daily activity, groups, courses, learners who need
  attention), a group (completion matrix, sessions), a course (where learners stop,
  exercises, learners) and a learner. Every table exports to CSV.

## Trainer programme (M13)

See [ADR 10](adr/0010-trainer-programme.md).

- `modules/trainers`: the framework is one signed bundle (stars, sixteen skills with a
  sentence per star, 80 micro-badges (one per star of each skill), grades and the star
  profile each asks for, rank
  themes, achievements), imported with `trainers.framework.imported`. The cyber trainer
  framework ships in French and English (`seed/`).
- Public in the organisation: enrolment and coaches, the profile (rank shown by choice),
  micro-badges, achievements, grades and seasons. Sealed with the trainer's coaching key:
  the weekly logbook, observed sessions, assessments and the plan.
- Stars are derived: three observed sessions at a level, by someone other than the
  trainer, two audiences from three stars; an assessment sets a baseline. Grades are
  awarded by a manager at an exam, and the page shows which checks are met.
- Micro-badges are claimed by the trainer (automatic ones), or confirmed by a peer or a
  coach as the badge asks. No rule depends on sealed data, and no page ranks people.
- Pages: Trainers (team, seasons, recent wins, enrolment), a trainer (rank ring with a PNG
  download, grade, stars, micro-badges, achievements, logbook, plan race) and the
  framework.

## Learning time (M14)

See [ADR 11](adr/0011-learning-time.md).

- `modules/timekeeping`: `timekeeping.time.recorded` (sealed, by the learner: a stretch of
  active time on a lesson or lab), `timekeeping.provider.updated` and
  `timekeeping.certificate.issued` (sealed, by owners and admins). `learnerTime` sums the
  hours followed per course over a period: standard durations of completed lessons (or the
  time measured on them), plus minutes attended in live sessions.
- Lessons carry a standard duration (`minutes`); the register notes minutes left early.
- `ui/time`: the clock (`ActivityClock`, pure, and `LearningClock`, which watches the page
  and keeps records until the learner's key arrives), the Learning time page for HR, a
  learner's page with the connection log and the evidence export, and the certificate.

## ECSF aptitudes (M15)

See [ADR 12](adr/0012-ecsf-aptitudes.md).

- `modules/assessment`: `assessment.skills.rated` (public, by the session's teachers once
  it has started: a learner's ratings from 0 to 4 per competency). The projection keeps the
  latest rating per session, learner and competency, with the one it replaced; the rule
  `assessment.points` emits `competency.points.adjusted` for the difference in points.
- `competency`: `profilesOf` (values that tag competencies, by dimension) and
  `aptitudeGroups` (a profile's competencies by aptitude type); points evidence keeps the
  session and the rating.
- `ui/assessment`: the rating panel on the session page and the learner's own ratings;
  `ui/competency/ProfilesPage`: profile coverage.

## Guided experience (M16 to M24)

See [ADR 13](adr/0013-guided-experience.md).

- M16: `classroom` sessions take an optional `focus` (competency ids); `focusOf` in
  `modules/assessment` adds the competencies aligned with the session's course.
  `competency.groupByAptitude` groups any list of competencies by aptitude type.
  `ui/assessment/RatingGrid` is the keyboard grid; `ui/classroom/FocusPicker` picks the
  focus in the session form.
- M17: `ui/classroom/LiveSessionPage` (`sessions/:id/live`) composes the existing events
  (`classroom.attendance.marked`, `classroom.evaluation.recorded`,
  `assessment.skills.rated`); `classroom.latestEvaluation` is shared with the session page.
- M18: `ui/inbox/inbox.ts` (`inboxOf`) reads the classroom, assessment, feedback, trainers,
  credentials and keyring projections; `ui/inbox/Inbox` renders it on the home page.
- M19: `ui/setup/setup.ts` (`setupOf`: steps done and framework updates) and
  `ui/setup/SetupChecklist` on the home page.
- M20: `ui/competency/CoveragePage` (`competencies/coverage`); the sessions page reads
  `plan` and `focus` from its query to open a prefilled session form.
- M21: `competency.target.set` and the `targets` map of the competency projection;
  `targetOf` and `profileProgress`; `ui/competency/TargetJob` (card, select, hooks).
- M22: `ui/next/nextStep.ts` (`nextStepOf`) and `NextStepCard`; `RequirementList` turns
  each missing requirement into a link with progress (`state.progress`).
- M23: `ui/digest/digest.ts` (`digestOf`, `visitSince`, kept in local storage under
  `mt.visit.<org>.<user>`) and `DigestCard` on the home page.
- M24: `ui/portfolio/portfolio.ts` (sign, verify, encode and decode a portfolio),
  `PortfolioPage` (`#/portfolio`) and the public `SharedPortfolioPage`
  (`#/portfolio/shared?d=…`), which checks the holder's signature and each credential.

## Skill levels and trainers (M25 to M36)

See [ADR 14](adr/0014-skill-level-scale.md).

- M25: level scales in the competency projection (`scales`, `LevelScale`, `ScaleStep`),
  carried by framework bundles; competencies name theirs (`scale`). `stepOf` and
  `localizedStep` give a level's name, stage, e-CF level, training and sentence for the
  item's type. The `industry-5` scale is in `seed/levels.ts`.
- M26 ([ADR 15](adr/0015-trainers-across-the-platform.md)): the
  `trainers.enrol-invited` rule (since M66 the role alone enrols); `ui/trainers/TrainerName` on courses and sessions.
- M27: `ui/trainers/SkillsSection` replaces the micro-badge cards and the star table: one
  card per skill, its stars with their sentence (`TrainerSkill.levels`) and progress
  (`starProfile`), each star listing the badges whose `target` it is.
  `ObservationsSection` keeps the observed sessions and the starting assessment.
- M28: teaching events join `REWARDED` (`TEACHING` lists them for the settings). Trainer
  events pay the trainer they are about (`object.id`) through one rule per type, keyed by
  badge, achievement or grade (`TRAINER_REWARD_KEYS`), so a revoked then re-awarded badge
  pays once.
- M29: `stats/teaching.ts`, a `stats.teaching` projection per member (content created,
  updated and published, reviews, sessions rated, writing per month) and `teachingOf`,
  which adds sessions taught and their hours from the classroom at a given time.
  `teachersOf` lists every member with any of it. `ui/trainers/TeachingSection` and the
  Teachers table of the statistics page read them.
- M30: `Portfolio.teaching` (hour tier, counts, micro-badges), signed and shared like
  the rest of the portfolio (`ui/portfolio/ShareActions`); `hourTier` and `nextTier` in
  `stats/teaching.ts`; `ui/trainers/BriefPage` at `/trainers/brief`.
- M31 ([ADR 16](adr/0016-named-credentials-for-trainers.md)): credential requests have a
  `kind` and a `recipient`; `achievementFor` turns a request into what it certifies;
  `identifiersOf` writes the OB 3.0 identifiers. Trainer awards keep their `event`.
  `ui/credentials/Recipient` hashes the email on the device.
- M32: `permissionOf`, `setPermissionDrafts` and `mayShare` in the access module;
  `ui/access/AccessGridPage` at `/catalog/access` writes the same grant and revoke
  events as the share panel, so the grid is only a faster way to make them.
- M33 ([ADR 17](adr/0017-training-paths.md)): paths have `sections` of `PathStep`s
  (course, lab, session; optional or not) and an `order`; `pathContent` reads older paths
  as one section. `requiredSteps`, `stepDone` and `pathDone` decide completion, from a
  course or a lab. `ui/catalog/pathProgress` adds sessions, locks, time left and the step
  to continue with, for the path page and the home page.
- M34 ([ADR 18](adr/0018-pdfs-in-lessons.md)): `catalog.attachment.added` holds a lesson's
  PDF (base64, 5 MB at most) and `pdf` blocks point at it; `ui/catalog/PdfBlock` shows it
  from a typed `blob:` URL. `adapters/sync/chunkedChannel` frames data channel messages
  over 256 KiB, for simple-peer through its `wrtc` option.
- M35 ([ADR 19](adr/0019-account-recovery.md)): `identity.recovery.set` registers a kit's
  key, which only signs `identity.key.added` with `via: kit`; `tenancy.member.recovered`
  and the `tenancy.recover-member` rule add a device with `via: admin`. `recoveriesOf`
  reads the log. `sealWithPassphrase` and `generateExportableSigningIdentity` in core;
  `ui/recovery` holds the kit, the recover page and the administrators' section.
- M36 ([ADR 20](adr/0020-attendees-without-an-account.md)): `tenancy.guest.added` keeps a
  member id for an attendee, with the hash of a claim code (`tenancy.guest.linked`
  replaces it). The identity guard refuses a registration under that id without the code;
  the `tenancy.claim-guest` rule derives `tenancy.guest.claimed`. `ui/org/Guests` and
  `ui/sync/ClaimPage` hold the staff section and the claim page.
- M37 ([ADR 21](adr/0021-skill-tree-and-recommended-order.md)): `Competency.buildsOn` lists
  foundations besides the parent, checked for unknown ids and loops; `foundationsOf`
  reads both. `seed/ecsfTree.ts` places the 149 ECSF items; `ecsfRef` resolves its
  entries.
- M38: the starter skills gain `buildsOn` links (bundle 2026.3); their `requires` stay.
- M39 ([ADR 22](adr/0022-skill-forge.md)): `ui/competency/forge` lays a branch out in
  tiers (`layoutBranch`) and draws generated octagonal tiles in SVG (`tiles.tsx`).
- M40: the coaching part (then `TrainerPage`) orders its parts by reader (logbook first for the trainer) and lists
  them in a sticky menu.
- M41: `forge/branches.ts` gathers a branch's values (`valuesUnder`) and items
  (`itemsOf`), following the ECSF and NICE crosswalk for NICE branches.
- M42: `trainers/weeks.ts` picks the week to log (`weekToLog`); `taughtBetween` (stats)
  sums the sessions taught that week for the inbox and the logbook form.
- M43: `ui/classroom/WrapUpPage` (`sessions/:id/wrap-up`) and `wrapUpOf` list what a
  session still needs, reusing the rating grid and the evaluations.
- M44: `carriedOver` (trainers) gives the latest action point and skill before a week,
  used by the logbook form and the session wrap-up.
- M45: the forge takes a `group` search parameter; `groupTile` turns how many of its
  learners started a skill into a tile.
- M46: `coachingDue` (trainers) says whether a logbook is quiet or an observation due;
  `inboxOf` lists them for coaches, skipping records this device can't open.
- M47: the starter bundle (2026.4) locks nothing and clears the five locks it once set.
- M48 ([ADR 23](adr/0023-older-browsers.md)): `installCurveFallback` (core/crypto) wraps
  `crypto.subtle` with @noble/curves when the browser misses Ed25519 or X25519.
- M49 ([ADR 22](adr/0022-skill-forge.md)): the forge measures its board and wraps wide tiers over several rows (`layoutBranch` takes a column limit), so no tile hides under the side panel or off a phone screen.
- M50 ([ADR 10](adr/0010-trainer-programme.md)): flight records (`trainers.flight.recorded`, `trainers.flight.removed`), `flightsOf`, `hoursOf` with platform session hours per week from `taughtByWeek` (stats), and a logbook grouped by week.
- M51 ([ADR 11](adr/0011-learning-time.md)): certificates for a path or a group's sessions (`pathTime`, `groupTrainingTime`), a shared certificate sheet, and a page that signs a training's certificates for every learner.
- M52 ([ADR 22](adr/0022-skill-forge.md)): forge links are routed through the gaps between columns and rows instead of behind tiles; the tile looked at draws its links on top, lists them in the side panel, which stays in sight on a phone, and on touch a first tap selects it.
- M53 ([ADR 24](adr/0024-person-page.md)): a page per person (`/people/:id`, `PersonPage`) with badges, badge-track levels and their forge through the shared `ForgeView`; names link to it where the viewer may open it (`useCanSeePerson`, `PersonLink`).
- M54 ([ADR 25](adr/0025-skill-picker-and-content-coverage.md)): `SkillPicker` (search, browse by ECSF profile, aptitude or NICE role, gaps only) in the alignment panel and the session focus, fed by `contentCoverage` (competency module) and the session's learners.
- M55 ([ADR 25](adr/0025-skill-picker-and-content-coverage.md)): `/catalog/gaps` (`GapsPage`) lists an area's skills no course teaches, with a group's progress, and turns chosen gaps into an aligned draft course or a session focus; areas shared with the picker (`useAreas`, `AreaSelect`).
- M56 ([ADR 25](adr/0025-skill-picker-and-content-coverage.md)): `contentCoverage` gives each skill the highest level its courses and paths reach; the gaps page splits skills into not taught, some levels and every level, lists foundations with their coverage, adds untaught foundations to a choice, and drafts courses at the first missing level.
- M57 ([ADR 26](adr/0026-groups-not-audience-labels.md)): no affiliation on members, invites and attendees, no classification on resources; `canAccess` follows grants only; older events keep their label, accepted and ignored.
- M58 ([ADR 27](adr/0027-legal-name.md)): `tenancy.member.legalNameSet`, sealed with the member key (`legalNameOf`); `ui/people/legalName` (`useOfficialName`, `LegalNameForm`) on the person page and certificates; signed certificates keep `learnerName` and `signatoryName`; badge requests start from it.
- M59: role spaces (ADR 28). `ui/layout/spaces.tsx` describes the five spaces and their tabs by right; `placeOf` maps any address to its space and tab; the shell shows the spaces as the main menu (bottom bar on phones) and the tabs of the current space above each page; `/learn`, `/teach`, `/manage` and `/me` list their tabs as cards.
- M60: exercises from real work (ADR 29). `competency/seed/ecsfWork.ts` holds ENISA's deliverables and main tasks per profile, with our parts per deliverable; `competency/work.ts` matches a piece of work with the profile's know-how skills; `ui/catalog/WorkPage.tsx` (`/catalog/work`) turns it into a practical lesson aligned with them.
- M61: level guides (ADR 30). `Competency.guides` gives one TWI sheet per level (sentence, important step, key points, reason, evidence), translated like names; `ScaleStep.hours` gives indicative hours of practice. `competency/seed/guides/` holds our guides for every ECSF item and the starter skills, one line per level and language, served by `levelGuide` for competencies of those frameworks (not stored in events); `localizedStep` returns the guide and the competency page shows it.
- M62: one look (ADR 31). `src/app/styles.css` starts with the colour tokens, light and dark, and the shell: a sidebar on wide screens, a slim bar, a tab strip and a bottom bar on small ones, from the same markup (`Shell`, `SpaceTabs`). `ui/layout/icons.tsx` maps spaces and tabs to icons. Course cards and pages reuse the forge's `KeystoneShape` as a mark with a progress ring.
- M63: course translations (ADR 32). `catalog/translation.ts` lists the passages of a course, lesson, exercise or path, applies translated texts and says where each stands. `catalogIn(state, locale)` is the catalog as a reader sees it; pages use it through `useReaderState` and `useReading` (`ui/translate`), forms that save content never do. An exercise kind lists its translatable texts in `texts(spec)`.
- M64: suggested translations. `TextTranslator` (`catalog/suggest.ts`) is the port, `adapters/browser/translator.ts` uses the browser's `Translator`. `translateMarkdown` works line by line and keeps code and links intact.
- M65: files for translators. `ui/translate/xliff.ts` writes and reads XLIFF 1.2 (`toXliff`, `fromXliff`); reading saves nothing and returns drafts with a summary.
- M66 ([ADR 33](adr/0033-one-trainer-role-one-profile.md)): the rules
  `trainers.enrol-invited` and `trainers.enrol-promoted` open a trainer's file with the
  role, stored as `teacher`; `activeTrainers` lists who is in the programme.
- M67 ([ADR 33](adr/0033-one-trainer-role-one-profile.md)): `ui/people/PersonPage` holds
  the header and the parts (`PERSON_TABS`, `personPath(id, part)`); `usePersonAccess` says
  which ones a viewer may open. `ui/trainers/Coaching` is the private part;
  `/trainers/:id` redirects.
- M68 ([ADR 22](adr/0022-skill-forge.md)): `/competencies` is `ForgePage`, `/competencies/list`
  is `SkillTreePage`; `SkillsHeader` holds what both share. `/competencies/forge` redirects.
- M69 ([ADR 34](adr/0034-certificates-from-sessions.md)): `timekeeping/registry` groups
  certificates (`certificateBatches`, `certificateReference`, `inForce`);
  `timekeeping.certificate.revoked` withdraws one and `replaces` corrects one.
  `ui/certificates` holds the tab, the printed document and the signed page.
- M70 (ADR 34): a training is any sessions and any courses (`timekeeping/trainings`).
  `trainingTime` adds up its hours, `certificateParts` leaves out what an earlier certificate
  covers, `trainingsToCertify` lists what is finished. `ui/certificates/PreparePage` is the
  one screen that draws certificates up. A session may invite `learners` by name.
- M71 (ADR 34): `timekeeping.request.sent`, `.returned` and `.withdrawn` (sealed for the
  staff) carry what to certify and for whom. `requestsToSign` works out who is left from the
  certificates signed, so a request closes itself. Both sides find it in the inbox.
- M72 (ADR 34): `trainingResults` gathers the skills a training aims at with their latest
  rating, its rubrics and its exercises. They are kept in the certificate (`results`) and
  printed as a second document, `AttestationDocument`.
- M73 (ADR 35): sessions keep their time zone, `signin.ts` splits them into half-days and
  checks the codes. `PresenceConfirmer` runs on trainers' devices; `signInSheet` compares the
  signatures with the register.
- M74 (ADR 36): the `checkin` module holds what learners say about a session, sealed for them
  and staff. `questionsFor` decides what to ask and when; `selfViews` feeds the attestation.
- M75 (ADR 36): sessions have a `purpose` and may follow another. `trainingOf` groups a
  training's sessions everywhere; `expectedAt` leaves out people who left; `quietLearners`
  feeds the trainer's inbox.
- M76 (ADR 37): `trainingFile` works out a training's evidence and gaps, `INDICATORS` the
  Qualiopi numbers each piece can support. Employer files filter names before rendering.
- M77 (ADR 38): `signDocument` puts a certificate's facts in a signed link behind its QR code,
  `readDocument` checks it on `/verify`. `DocumentSigner` runs where the organisation's key is.
- M78 (ADR 37): `repeatedTrainings` groups certificates of the same training, `standings` says who
  is up to date, and `renewalsDue` feeds the inbox.
- M79 (ADR 37): `yearlyReport` computes the French yearly report's frames E, F and G. Its rules
  and codes live in `report.ts` and `specialities.ts`.
- M80 (ADR 37): `JoiningPage` prints a training's programme and joining instructions;
  `calendar.ts` writes the iCalendar file.

## Path to a backend (no domain refactor)

Swap adapters only: `EventStore` → server API, `SyncRoom` → relay/WebSocket,
rules evaluated server-side and signed by a service key, LTI 1.3 and LRS forwarding added
as server modules.
