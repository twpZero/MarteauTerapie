# Research notes

What the field already does well, and what we reuse instead of reinventing.

## Learning records: xAPI 2.0 (IEEE 9274.1.1-2023)

- Every learning experience is a _statement_: `actor` + `verb` + `object`, with optional
  `result` (score, success, completion) and `context` (group, parent activity, platform).
- Verbs are IRIs, so communities define vocabularies; cmi5 is an xAPI profile with a fixed
  verb set for course launch/progress (`launched`, `initialized`, `completed`, `passed`,
  `failed`, `terminated`...).
- **Decision:** our event envelope is xAPI-shaped. Every app action is a statement, so the
  log can later be forwarded to any Learning Record Store (LRS) without mapping work.

## Credentials: Open Badges 3.0 (1EdTech, 2024)

- Badges are W3C Verifiable Credentials (JSON-LD), aligned with VC Data Model 2.0.
  Covers "achievement" and "skill" claims; companion standard: CLR 2.0 (full transcript).
- **Decision:** badges, competencies and levels are modelled as _achievements_. A user's
  award can be exported as an OB 3.0 credential signed with the issuer's key.
- Proof formats: the conformance suite tests VC-JWT with RS256 (key found through the
  issuer's published key list) and Data Integrity with `eddsa-rdfc-2022`. A static site
  cannot publish key lists per organisation, so M9 uses `eddsa-rdfc-2022` with `did:key`
  (see ADR 6).

## Competency frameworks

- **ECSF** (ENISA, 2022): 12 European cybersecurity role profiles, each with tasks,
  deliverables, skills, knowledge and e-CF competences. ENISA publishes an ESCO crosswalk
  and a NIS2 obligations mapping (2025).
- **NICE** (NIST SP 800-181r1): work roles built from Task, Knowledge and Skill statements,
  grouped in work role categories.
- The ECSF role profiles document (September 2022) is published under CC BY 4.0: we reuse
  its summary statements, key skills and key knowledge verbatim, with attribution. Our
  French translation and our split of key skills into know-how and soft skills are marked
  as ours.
- No official ECSF to NICE crosswalk exists; academic mappings do. **Decision:** we ship a
  seed with both frameworks and an editable _mapping_ layer, flagged as "community mapping".
- Our competency model is multi-dimensional (domain, job/role, category, framework...), so a
  competency can be filtered or rendered as a tree along any dimension.

## Interoperability (later milestones)

- **LTI 1.3 / Advantage**: launch external tools (and be launched from an LMS) with OIDC.
  Needs a server: out of scope while we are a static site, but the activity model keeps
  a `launch` abstraction so it plugs in.
- **cmi5**: import packaged courses; same `launch` abstraction.

## Real-time sync without a server: CRDTs

- **Yjs** is the most used CRDT library (collaborative editors). `y-webrtc` syncs peers
  directly, with an optional shared secret that encrypts traffic over untrusted signaling
  servers; it also syncs browser tabs through BroadcastChannel. `y-indexeddb` persists
  offline.
- Limits: peer-to-peer needs a _signaling server_ to find peers (public ones are flaky),
  mesh networks degrade past a few dozen peers, and data only syncs while someone holding
  it is online. A tiny relay storing only ciphertext fixes all three later.
- **Decision:** the event log is a grow-only set, which is a CRDT by nature. We sync it
  through a `SyncTransport` interface: Yjs + WebRTC + IndexedDB first, relay later.

## Event sourcing

- Store immutable facts, derive state by replaying them through pure reducers
  (projections). Gives full audit log, time travel and "replay actions" for free.
- GDPR conflict (right to erasure vs immutable log) is solved with **crypto-shredding**:
  personal data is encrypted with a per-user key; deleting the key erases the data.

## Gamification

- Streaks, points, currency and cosmetic rewards work best when they reward _learning
  behaviour_ (practice, feedback given), not only completion. Rules must be data, so
  teachers can tune them without code.

## Sources

- xAPI: https://github.com/adlnet/xAPI-Spec, https://msi.dublincore.org/standards/xapi
- cmi5: https://github.com/AICC/CMI-5_Spec_Current
- Open Badges 3.0: https://www.imsglobal.org/spec/ob/v3p0
- ECSF: https://www.enisa.europa.eu/topics/cybersecurity-education/european-cybersecurity-skills-framework
- NICE: https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center
- Yjs / y-webrtc: https://github.com/yjs/yjs, https://github.com/yjs/y-webrtc
