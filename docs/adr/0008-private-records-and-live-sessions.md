# 8. Private records and live sessions

Status: accepted

## Context

Teachers want to run live sessions from the platform: take the register, store
evaluation criteria and evaluate learners against them. Attendance and grades are
personal data (GDPR): a learner must not be able to read another learner's absences or
marks. Until now every member of an organisation could read the whole event log, because
everything is sealed with the one organisation key. There is still no server.

## Decision

### Private payloads in the core

- An event type can declare `sealWith(payload)`, a key reference such as `staff` or
  `member:sara`. On dispatch the runtime seals the payload (AES-GCM) through a
  `PayloadVault` before signing and storing it. The envelope (type, author, object, time)
  stays readable, so every device still checks signatures and permissions in history
  order.
- Devices holding the key project the clear payload, kept in memory only. Others keep the
  event with the status `sealed` and leave it out of their state. When a key arrives the
  runtime opens what it can and rebuilds.
- Who has a record about whom is visible to members (the envelope and the key id), not
  what it says.

### The keyring

- Each device publishes an X25519 box key per profile (`keyring.box.published`). Its
  private half is a non-extractable WebCrypto key kept in IndexedDB.
- The **staff key** is wrapped (ephemeral X25519, HKDF-SHA256, AES-GCM) for every device of
  every member with `records.keep` (owners, admins, teachers).
- Each learner gets a **member key**, created the first time a record about them is
  written. It is wrapped for the learner's devices and escrowed under the staff key, so
  staff read every record and a learner reads only their own.
- Staff devices keep the keyring in order while the app is open: they wrap keys for new
  devices, and replace the staff key when it reached someone who left the staff. The next
  record about a learner then uses a new member key escrowed under the new staff key.
  What a former staff member already held stays readable to them.
- Records: `classroom.attendance.marked` and `classroom.evaluation.recorded` are sealed for
  the learner. Rubrics (`classroom.rubric.saved`) are not private: learners should know
  how they are assessed.

### Live sessions

- A session belongs to groups and teachers, and offers one of: nothing (in person), a
  built-in room, Jitsi, or a link to any other tool.
- **Built-in room:** peer-to-peer WebRTC where every participant connects to every other
  one, so it stops at six people. Signaling reuses the sync servers, sealed with a key
  derived from the room id (which only members can read); media is encrypted by WebRTC.
- **Jitsi:** embedded when the organisation sets its own server (self-hosted, or a
  university service such as RENATER Rendez-vous). Jitsi says embedding meet.jit.si is
  no longer possible, and its hosted service (JaaS) needs signed tokens that a static
  site cannot produce safely, so without a server of their own Jitsi rooms open on
  meet.jit.si in a new tab.

## Consequences

- Attendance and evaluations are unreadable to other learners and outsiders, even with
  the organisation key, and still sync between devices with no server.
- A learner's first record is readable on their device once a staff device has wrapped
  their key, which happens when both have been online. Until then it shows as sealed.
- Local profiles on one shared browser are not a boundary: keys are per device.
- Scoped stats viewers (M12) will read through the staff key; limiting them to their
  groups is enforced by the interface, not by cryptography, until per-group keys exist.
- Large classes need a video server (Jitsi or the university's tool); networks that block
  direct connections need a TURN server, which is not configured yet.
