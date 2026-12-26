# 35. Signing in to a session

Status: accepted

## Context

A certificate rests on attendance, and until now only the trainer recorded it. Funders and
auditors expect a sheet signed by each person for each half-day, and by the trainer. There is
no server to collect signatures, some people have no phone, and rooms have poor networks.

## Decision

- **Half-days come from the schedule.** A session is split at 1 pm in the time zone it was
  planned in, which it now keeps (`zone`). A few minutes past 1 pm don't make another one.
- **The trainer shows a code** and its QR on a page that holds no note or mark, so it can be
  projected. It changes every 30 seconds. It is an HMAC of the time with a secret sealed for
  staff (`classroom.signin.opened`), five digits plus a check digit that catches typing
  mistakes.
- **The learner signs with their own key** (`classroom.presence.signed`). The code they saw is
  sealed for them and staff, so nobody else can copy it from the log.
- **A trainer's device confirms** (`classroom.presence.confirmed`) when the code matches the
  time of the signature, give or take two minutes, whatever page it shows. Offline, a signature
  waits. If the code doesn't match, the trainer can still accept it, and the sheet says so.
- **On the trainer's device**, people draw their signature or type their name
  (`classroom.presence.signed-by-hand`). Drawings are short SVG paths, checked against a strict
  pattern and sealed like attendance.
- **A signature marks the person present**, unless the register already says something. The
  register stays the trainer's: where it disagrees with the sheet, the wrap-up and the sheet
  say so, and nothing changes on its own.
- **The trainer signs the sheet** (`classroom.sheet.signed`), then prints it or exports it.
- QR codes are drawn on the device with `uqr` (MIT, no dependencies): no web service sees them.

## Consequences

- These are simple electronic signatures: timed, and tied to each person's key. They are not
  qualified ones, and the sheet says so.
- A code can still be sent to a friend who signs within two minutes. The trainer sees who
  signed, as with a paper sheet.
- Learners whose device has never met a staff device have no key yet: they sign on the
  trainer's device.
- We could not confirm that any funder requires electronic sign-in, so the app doesn't claim it.
