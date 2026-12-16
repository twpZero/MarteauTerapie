# 18. PDFs in lessons, and sync messages of any size

Status: accepted. Builds on [ADR 1](0001-event-sourcing.md) and
[ADR 2](0002-static-hosting-encrypted-sync.md).

## Context

Teachers hand out slides and worksheets as PDFs. The platform has no file server: content
is in the event log, synced between devices over encrypted WebRTC rooms. Lessons were
already capped at 180 KB, games included, so that editing one stays light.

## Decisions

### Where a PDF lives (M34)

- A PDF is its own event, `catalog.attachment.added`, holding the file in base64 for one
  lesson, up to 5 MB. A `pdf` block of the lesson points at it. Editing the lesson's text
  later doesn't send the file again.
- The file is checked where every device can check it: base64, at most 5 MB, starting
  with `%PDF-`, its size stated. A lesson can only show documents added to it, by someone
  who may edit its course.
- The editor keeps a chosen file on the device and sends it only when the lesson is
  saved, so a file picked by mistake never reaches the log.
- Learners see the PDF in the page, from a `blob:` URL typed `application/pdf` (never
  sniffed as anything else), with a link to download it, which is what phones use.
- The log is append-only: a PDF removed from a lesson still takes its place on every
  device. The editor says so, and suggests a link for large or changing files.
- Like the rest of the lesson, the file reaches every device of the organisation, not
  only those of the learners the course is shared with.

### Sync messages of any size (M34)

- Browsers built on libwebrtc refuse data channel messages over 256 KiB, and y-webrtc
  sends a room's first sync, and each new event, as one message. A room past 256 KiB, a
  game-heavy lesson or a PDF would stop syncing between those browsers.
- The data channels given to simple-peer now cut larger messages into 64 KiB frames, put
  them back together on arrival, and hold frames while the channel's buffer is full.
  Messages up to 256 KiB go as they are, so versions without frames still read them.
- Checked in Chromium: a 5 MB message fails on a plain channel and arrives whole on a
  chunked one.

## Consequences

- Every device keeps every PDF of the organisation. That suits handouts, not video or
  large archives, which stay links.
- A shared file store (a server, or content-addressed storage fetched on demand) would
  lift the limit without changing lessons: blocks would point at it instead.
