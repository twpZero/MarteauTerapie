# 5. Cyber ranges behind a connector port

Status: accepted

## Context

Labs need real machines, which a static site cannot run. Organisations already use
different ranges (commercial platforms, in-house labs on a hypervisor, CTF servers), and
the course history must stay meaningful if a range changes or goes away.

## Decision

- The range module declares a `RangeConnector` port: list and describe scenarios, start,
  query and stop a lab, run a command, check an objective. Adapters implement it:
  `MockRangeConnector` (the built-in practice range, simulated in the browser) and
  `HttpRangeConnector` (any range that follows [the range API](../range-api.md)).
  Adapters may now import module types, so a port can live next to the domain that uses it.
- A lab is a catalog exercise of kind `lab`. Its spec copies the scenario's objectives
  when the teacher adds it, so grading never needs the range.
- Talking to the range is a side effect of the UI. Only what the learner did is stored:
  `range.lab.started`, `range.objective.submitted`, `range.hint.revealed`,
  `range.lab.stopped`. Rules derive `range.objective.passed` and `catalog.exercise.passed`.
- Flags are checked by the platform from a salted hash. Objectives about the machine's
  state ("stop the process") are checked by the range, and its verdict is recorded.

## Consequences

- Any range plugs in without changing the domain, and a range can be replaced without
  losing anyone's progress.
- Range verdicts are trusted like the rest of a client-side app: a modified client could
  claim one. Signed receipts from the range (verified when the event is replayed) are the
  planned fix and need no change to the events, only a new optional field.
