# 2. Static hosting with encrypted real-time sync

Status: accepted

## Context

v1 runs on GitHub Pages (no server). Users want collaborative, real-time behaviour
"like a shared notepad", with encrypted data.

## Decision

- Event set stored in a Yjs document, persisted to IndexedDB, synced through
  BroadcastChannel and WebRTC, behind a `SyncTransport` interface.
- Events signed (Ed25519) by their author; payloads encrypted (AES-GCM, tenant key).
- Signaling server URL is configurable; a self-hosted signaling server or a
  zero-knowledge relay is the recommended next step.

## Consequences

- Works offline and in real time without a backend.
- Data only syncs while a peer holding it is online, until the relay exists.
- Read access is per tenant key until group keys land.
