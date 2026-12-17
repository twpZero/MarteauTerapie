# 23. Older browsers

Status: accepted. Amends [ADR 4](0004-local-profiles.md) (local profiles) for browsers
without Ed25519 and X25519 in WebCrypto.

## Context

Every event is signed with Ed25519 and private records are shared through X25519 key
agreement, both done by the browser's WebCrypto with keys that can't be read back.
Chromium only shipped the two curves in 2025. Browsers built on an older Chromium, such
as some Opera versions, refuse them: creating a profile or opening the log failed, and
since nothing was drawn before start-up finished, people saw a blank page.

## Decisions

- At start-up the app asks WebCrypto for both curves. When one is missing it wraps
  `crypto.subtle` so that Ed25519 and X25519 run in JavaScript with
  [@noble/curves](https://github.com/paulmillr/noble-curves) (audited, MIT); every other
  algorithm stays native. Signatures and key agreements are the same bytes either way,
  so such a device syncs with every other one.
- The library is a separate file, downloaded only by browsers that need it.
- Keys made by the fallback are stored like native ones, but their private bytes are
  readable by the page's own scripts, which a native key never is. That is the price of
  working at all there; a browser update brings native keys for new devices.
- `index.html` shows a start-up message before the app loads, the error if its script
  can't run, and a hint after 15 seconds. Storage that doesn't answer in 10 seconds
  starts the app in memory instead of waiting forever.

## Considered

- Refusing older browsers with a message: simpler, but locks out people who can't
  choose their browser at work.
- Always using JavaScript keys: the same code everywhere, but every device would lose the
  protection of keys that can't be read.

## Consequences

- An end-to-end test runs the app on a Chromium with both curves removed, reload
  included, and another checks the message when the app's script can't load.
