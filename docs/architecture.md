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
 │        store (EventStore interface) · sync (SyncTransport)         │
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
| tenancy      | tenants, internal vs external content, sharing between tenants                                               |
| groups       | groups of users; visibility grants given to groups                                                           |
| catalog      | learning paths → courses → lessons → exercises; courseware basics                                            |
| competency   | competencies with dimensions (domain, job, category, framework), skill trees, framework mappings (ECSF/NICE) |
| recognition  | badges, levels, mapping competencies → badges/levels, aptitude points                                        |
| feedback     | feedback requests, peer/student reviews on videos/courseware/skills, consolidation into aptitude deltas      |
| gamification | streaks, points, currency, avatar items and shop                                                             |
| range        | cyber range connector interface; mock range; lab sessions emit events                                        |

Each module exports a `ModuleDefinition`: event types (with schemas), commands,
projections, default rules, and seed data. The app registers modules at startup; nothing
in core knows a module exists.

## Identity, organisations and permissions (M1)

- **Identity:** a user is created by a self-signed `identity.user.registered` event that
  carries their public key. Each device holds its own non-extractable private key
  (IndexedDB); a new device is added with `identity.key.added`, signed by an existing key.
  A guard rejects any event whose signing key does not belong to its actor.
- **Organisations (tenants):** the creator is owner. Members join with invite codes
  (roles, internal/external affiliation, max uses, expiry, revocation). Teachers may only
  invite students. There is always at least one owner. A guard rejects events inside an
  organisation from non-members.
- **Capabilities** are a role → capability table (`tenant.manage`, `members.invite`,
  `groups.manage`, `content.author`, `content.review`, `access.manage`), so modules ask
  `can(state, tenant, user, capability)` rather than checking roles.
- **Groups:** created by teachers and admins; their creator manages them.
- **Access:** content registers itself as a resource (owner + internal/external
  classification). Owners and admins grant `view`, `review` or `edit` to a user, a group or
  the whole organisation. `canAccess()` is the single check every module and screen uses.
  Internal content never reaches an external member, except through a grant made to them
  by name (e.g. an outside expert reviewer).

## Catalog (M2)

- **Structure:** learning paths → courses → lessons → exercises. Lessons hold content
  blocks (Markdown text, video). Exercise kinds are plugins with pure `validate` and
  `grade` functions (`quiz`, `flag` today; `range` comes with M7).
- **Publishing and visibility:** a new course or path is registered with the access module
  by a rule, owned by its author. Learners see it once it is published _and_ shared with
  them; editors always see it (preview).
- **Grading is part of the projection:** an attempt event carries the raw answer and the
  projection computes the score, so a client cannot claim a pass. Flags are stored as
  salted SHA-256 hashes, never in clear.
- **Derived events:** `catalog.exercise.passed` and `catalog.course.completed` are emitted by
  rules (and rejected if authored), so badges and competencies can react to them later.
- **Unlocks:** courses and lessons take a requirement expression; courses can also be
  sequential. Requirement kinds are pluggable: the catalog answers `completed` for courses,
  lessons, exercises and paths; competency and badge kinds will come from their modules.
- **Known limit:** quiz answers are part of the tenant's log, so a member who inspects the
  data can read them (flags are safe). Server-side grading, or graders that only publish a
  commitment, will close this once a server is allowed.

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
- **Sync:** `SyncTransport` interface. v1: Yjs doc containing the encrypted event set,
  persisted in IndexedDB and synced live via BroadcastChannel (tabs) and WebRTC (peers).
  Later: zero-knowledge relay for persistence when nobody is online and for scale.
- **Honest limit of v1:** without a server, anyone holding the tenant key can read tenant
  data, and data syncs only while a peer that has it is online. Signatures still prevent
  forgery. Fine for a pilot; the relay plus group keys close the gap.

## Cyber range

```ts
interface RangeConnector {
  listScenarios(): Promise<Scenario[]>;
  startLab(scenarioId, userId): Promise<LabSession>;
  getStatus(sessionId): Promise<LabStatus>;
  submit(sessionId, objectiveId, answer): Promise<ObjectiveResult>;
  stopLab(sessionId): Promise<void>;
}
```

Every call emits events (`range.lab.started`, `range.objective.passed`...), so range
activity feeds the same rules and badges. v1 ships `MockRangeConnector`.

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

## Path to a backend (no domain refactor)

Swap adapters only: `EventStore` → server API, `SyncTransport` → relay/WebSocket,
rules evaluated server-side and signed by a service key, LTI 1.3 and LRS forwarding added
as server modules.
