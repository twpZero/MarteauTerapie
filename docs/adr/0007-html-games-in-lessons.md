# 7. HTML games in lessons

Status: accepted

## Context

Teachers make small browser games with Claude (a single HTML file) and want them in their
courses, either as content or as a graded exercise. The platform has no server to host
files, and everything a lesson holds travels through the encrypted sync rooms. A game is
code written by someone else: it must not reach the learner's profile keys, the event log
or the rest of the app.

## Decision

- **Stored in the lesson.** A game is HTML kept in the event that adds it: a `game` content
  block in `catalog.lesson.updated`, or a `game` exercise spec in
  `catalog.exercise.created`. No hosting, works offline, versioned with the course.
- **Size limit of 180 KB** for a lesson's blocks, and for an exercise spec. Sync carries
  each event as one sealed entry of at most 256 KiB of base64 (about 196 KB of JSON), and
  the rest of the event needs room. A test seals the largest lesson to check it fits.
  Games that need more should load libraries from a CDN.
- **Sandboxed frame without `allow-same-origin`.** The game runs in a `srcdoc` iframe with
  `allow-scripts allow-forms allow-modals allow-pointer-lock`. Its origin is opaque: it
  cannot read the app's IndexedDB, key vault, cookies or DOM. It can reach the network,
  so CDN libraries work; it cannot navigate the app or open pop-ups.
- **A small shim runs first.** Storage throws in an opaque origin, which breaks games that
  keep a high score, so the page gets an in-memory `localStorage` and `sessionStorage`.
  `window.MarteauTerapie.report(score, passed)` is offered as a helper.
- **Results by `postMessage`.** A game posts
  `{ type: 'marteauterapie:result', score: 0..100, passed }` to its parent. The lesson
  accepts messages only from that frame's window. In a scored game exercise each new
  result becomes an attempt: the event carries the raw result and the projection grades
  it against the pass mark, like any other exercise.
- **Instructions for Claude** are one click away in the editor, so the author can ask
  Claude to rework a game into a single file that reports its result.

## Consequences

- A learner who knows the browser console can post a fake result. Scored games are for
  practice and motivation; a flag or a lab remains the way to prove a skill. Verifying
  results (a replay checked by a server, or a signed result from a game service) needs a
  server.
- Games hosted elsewhere (a claude.ai artifact link, for example) are not embedded: such
  pages usually refuse to be framed, and a copy in the lesson keeps working when the
  original changes or disappears.
- Large assets (images, sounds) must be inlined or loaded from a CDN until media storage
  exists.
