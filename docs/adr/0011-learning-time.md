# 11. Learning time

Status: accepted. Builds on [ADR 8](0008-private-records-and-live-sessions.md) (member keys)
and [ADR 9](0009-statistics-and-stats-viewers.md) (who reads a learner's records).

## Context

HR must account for the time people spend in training. In France, funders (OPCO) check
that a training took place against a certificate of completion (certificat de
réalisation) issued by the provider: the learner, the action, the period and the hours
actually followed. For learning at a distance, that duration counts the learning
activities actually completed and the time estimated for each, and the provider keeps the
evidence for three years: connection logs, results, attendance. Courts have found that
connection logs alone do not prove the hours were followed; results and individual
follow-up do.

Measuring people's time is also personal data about employees: it must be limited to its
purpose, proportionate, and the people concerned must know what is recorded and who sees
it.

## Decision

### Two figures, both kept

- **Hours followed**: what certificates carry. The standard duration of each lesson
  completed in the period (set by the teacher on the lesson), or the active time measured
  on it when it has none, plus the minutes attended in live sessions: their length less
  lateness and early departure, both noted in the register.
- **Active time measured**: the evidence behind it. The learner's device counts time on a
  lesson or lab page while the page is visible and the learner did something (a click, a
  key, scrolling, a video playing or a game in focus) in the last five minutes. Each
  stretch becomes a record with its start, end and active seconds, at most fifteen
  minutes of activity each. A laptop asleep counts nothing; a clock running more than
  five minutes ahead of the event's signature is not believed.

### Private, like attendance

- Time records and certificates are sealed with the learner's **member key**, so the
  learner, the staff and the learner's stats viewers read them, and other learners do not.
  HR reads them with the stats viewer role (organisation-wide or per group), as the
  statistics do.
- Learners seal their own records, which needs a member key before any staff member
  has recorded anything about them. Staff devices now give a key to every member whose
  device has published a box. Until then, records wait on the learner's device.
- Nothing else is recorded: no screen, no keystrokes, no other tabs. The learner's page
  says so, and who reads the time.

### Certificates

- Owners and admins (`time.certify`) set the provider's details (name, activity
  declaration number, SIRET, address, signatory) and sign a certificate for a learner,
  a course and a period. Signing records it, sealed, with the hours as computed then, so
  the certificate can be shown again with the evidence it rests on.
- The page follows the layout of the ministry's model and prints (or saves as PDF) on its
  own. The evidence exports to CSV: hours by course, lessons with their standard and
  measured time, the connection log and live sessions.

## Consequences

- HR gets hours that match what funders accept, and the measured time to back them,
  without anyone seeing more than the stats viewers already could.
- Time is measured by the learner's own device: someone determined could forge it from
  the console. The signature ties each record to its learner, and the hours on certificates
  rest on completed lessons and the register, which the learner cannot forge alone.
- Time spent before a staff device has been online waits on the learner's device; a
  cleared browser loses it.
- Days follow the organisation's time zone (the one set for streaks).
- Not yet: signatures on the register (sign-in sheets signed by learners), learner
  self-check-in, a time budget per course with alerts, the funder's own file formats, and
  exporting time to an LRS as xAPI durations.

## Amendment: certificates for a whole training (M51)

- A training is rarely one course: it is a path of several courses, or a few days of
  sessions with a group (five days is common). One certificate per course didn't fit what
  a funder or an employer expects, one certificate for the training. A certificate now
  covers one of three things: a course (as before), a training path, or a group's
  sessions over a period.
- A path certificate adds up every course of the path over the period: lessons completed
  (standard time, else measured) and their live sessions.
- A group certificate counts the group's sessions the learner attended (minutes late
  and left early taken off), and the lessons completed meanwhile in the courses those
  sessions belong to. Another group's sessions of the same course don't count. Its title
  is typed in once, e.g. "SOC analyst bootcamp (5 days)", as a group's name is rarely
  what should be printed; the sessions counted are kept in the certificate.
- The dates printed are the first and last days actually followed within the period, and
  the modality follows the sessions (in a room, online) and the self-paced work.
- (Replaced by one screen for any training: [ADR 34](0034-certificates-from-sessions.md).)
  Learning time has a "Certificates for a training" panel: pick the group (and the
  period) for its sessions, or a path. Its page lists every learner who followed the
  training, their hours, dates and whether a certificate is signed, and signs the rest
  in one go, naming the organisation as employer; another employer is set on the
  learner's own certificate (since [ADR 26](0026-groups-not-audience-labels.md), no
  affiliation picks it). A learner's page links the trainings they
  followed over the period.
- Who may sign doesn't change: owners and admins.
