# 37. Training files and yearly reports

Status: accepted

## Context

Audits, employers and funders each ask for the same evidence in their own arrangement. It is
all in the event log already, so nobody should have to collect it again.

## Decision

### Two files, for two readers (M76)

- **The training file** is for the provider. `trainingFile` lists eleven pieces, before, during
  and after. Each says how much of it exists out of what this training calls for, who or which
  session is missing, and where to complete it. The evidence follows in the same document.
- A piece that a training doesn't call for (no course, nobody absent) says "nothing expected"
  rather than "missing". A placement can't be made up afterwards, so it has no link.
- **The employer file** holds certificates and attendance sheets for one employer's people. Other
  names, ratings and opinions never reach the page, rather than being hidden on it.
- **Quality indicators** live in `qualiopi.ts` alone, taken from decree 2026-728 of 1 August 2026.
  The file says that a piece can support an indicator, never that the provider complies.
- Both are pages to print. Nothing is stored: a file always shows the log as it is now.

## Consequences

- A file is only as complete as the device's keys: records it can't open yet are counted in a
  note at the top.
- An employer's people are found by the employer written on their certificates.
