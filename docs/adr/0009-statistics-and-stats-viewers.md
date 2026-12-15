# 9. Statistics and stats viewers

Status: accepted. Amends the consequence of [ADR 8](0008-private-records-and-live-sessions.md)
on scoped viewers.

## Context

Universities need standard indicators: attendance and absences, enrolment and activity,
course completion and time to complete, scores and pass rates, where learners drop off,
and which learners need attention. Programme leads, registrars and outside tutors (for
apprentices, a tutor from the company) need some of them without being teachers, and a
tutor must not see learners outside the group they follow. Attendance and evaluations are
encrypted (ADR 8), and there is still no server to compute anything.

## Decision

### Who sees what

- A new organisation role, **Stats viewer** (`analyst`), sees the statistics of the whole
  organisation, as owners and admins do (`stats.view`). It holds the staff key, like
  teachers, so it reads every attendance and evaluation record.
- A new group role, **stats viewer** (`viewer`), follows one group. Only owners and admins
  (`stats.grant`) give it, because it shares the group's records.
- Teachers see the groups they manage or teach a session for, and the courses they edit.
- Learners see only their own records, on the session pages, as before.

### Keys for group viewers

Each learner already has a member key (ADR 8). Staff devices now also wrap it for the
devices of the stats viewers of the learner's groups, older keys included, so a viewer
appointed mid-year sees the year. When a viewer stops following the group, or the learner
leaves it, the learner's key counts as exposed: the next record about them uses a new key,
escrowed under the staff key and wrapped for the people still entitled. A viewer keeps
what they already held, as former staff do.

A learner in two groups has one key, so a viewer of either group can read all of that
learner's records. The pages only show the sessions of the viewer's groups.

### Computing the figures

- Everything is computed on the device from the log: a `stats.activity` projection keeps,
  per learner, the days they were active and when they first touched each lesson or
  exercise; pure queries in `modules/stats` sum up a course, a group, a learner or the
  organisation. Nothing new is stored and no event type is added.
- Records a device cannot open are left out, and the pages say how many.
- "Learners" are members with the student role, except those who only follow groups as
  viewers (a tutor invited as a student).
- A learner needs attention when attendance is under 75% over at least three recorded
  sessions, after three absences, after two weeks without learning activity, when their
  average best score is under 50% over at least two exercises, or when their evaluations
  average under 50%. The thresholds are data (`RISK`), ready to become settings.
- Charts use the organisation's accent colour only (one series each), with a table view,
  keyboard reading and a CSV export for every table.

## Consequences

- Programme leads and tutors get dashboards without seeing other groups' records, enforced
  by keys rather than by the interface alone.
- Figures can differ between devices until both have synced and received their keys.
- Per-group keys (a key shared by a group rather than per learner) would let a learner in
  two groups be followed separately; not needed yet.
- Large organisations compute everything in the browser: fine for thousands of events,
  a server-side read model would be needed well beyond that (see the backend path in the
  architecture).
