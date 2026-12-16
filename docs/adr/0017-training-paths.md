# 17. Training paths

Status: accepted. Builds on [ADR 1](0001-event-sourcing.md) and
[ADR 8](0008-private-records-and-live-sessions.md) (private attendance).

## Context

A learning path was a list of courses, completed when every course was. Training
departments build programmes in parts (basics, practice, live days), mix courses with labs
and sessions, let some parts be optional, and often want them followed in order. Learners
need to see where they stand, how much is left and what to do next.

## Decisions

- A path is made of titled sections of steps. A step points at a course, a lab exercise,
  or the live sessions of a course, and is required or optional. The path keeps the list
  of every course it points at, so sharing and statistics read it as before.
- A path that only lists courses (every path written before) reads as one untitled
  section of required course steps, open in any order. No event is rewritten.
- Required courses and labs complete the path, through the same `catalog.path.completed`
  event as before, now also derived when the last required lab is passed. A path that is
  already completed isn't completed again by a later step.
- **Session steps are always optional.** Attendance is sealed for the learner and the
  staff: other devices can't read it, so it can't drive a derived event every device
  agrees on. A session step leads to the next session of its course and shows as done on
  the devices that can read the attendance.
- **The order guides, it doesn't lock.** In a path followed in order, a step opens when
  the required steps before it are done: the path page and the home page only lead to
  open steps. The courses themselves stay open to whoever they are shared with, since a
  course can belong to several paths or none; an author who needs a hard lock uses the
  course's own prerequisites.
- Progress is computed on the device: required steps done out of their number, the
  standard minutes left in what is still to do (lessons without a duration count for
  nothing), and the step to continue with: the first open required step, else the first
  open optional one.
- The home page's next step continues the path worked on last, right after a session
  going on now and before the lesson to resume.
- The completion badge is an organisation badge whose criterion is completing the path,
  created from the path page by anyone who manages badges. Nothing new is stored: the
  recognition rules already award a badge when its criterion is met.

## Consequences

- Courses keep a single lock model (prerequisites); paths add guidance on top.
- Live sessions can't be a hard requirement of a path until attendance can be proven to
  every device, for instance by a signed attendance certificate the learner shares.
