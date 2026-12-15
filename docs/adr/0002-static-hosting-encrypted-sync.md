# 2. Static hosting with encrypted real-time sync

Status: accepted, implemented in M8

## Context

v1 runs on GitHub Pages (no server). Users want collaborative, real-time behaviour
"like a shared notepad", with encrypted data.

## Decision

- Each organisation has a sync room. A room is a grow-only set of sealed events
  (`event id → AES-GCM ciphertext`), behind the `SyncRoom` port in `core/sync`. The
  `Replicator` pushes the organisation's local events into the room and appends what
  arrives to the event store; the runtime then checks signatures and permissions as for
  any other event.
- The room travels as a Yjs map over WebRTC (`y-webrtc`), persisted in IndexedDB
  (`y-indexeddb`). Tabs of the same browser use BroadcastChannel.
- One symmetric key per organisation, created with the organisation. The room name and
  the WebRTC password are derived from it, so the signaling server only sees an opaque
  name and peers without the key cannot read or join.
- Profile events (name, public keys) live outside organisations and travel with their
  owner into every room where that person acts, or is introduced before joining.
- Invite links carry the key in the URL fragment (`#/join?org&code&key`): it is never sent
  to the web server. Joining still needs a valid invite code, checked by every peer.
- A new device of the same person gets its own key pair. It opens a pairing link, shows a
  six-digit code derived from its public key, and the first device approves it by signing
  `identity.key.added`. Private keys never leave their device.
- Signaling servers are configurable per build (`VITE_SIGNALING`) and per device. ICE uses
  a public STUN server by default (`VITE_STUN`); there is no TURN server.

## Alternatives considered

- **Nostr relays** (such as relay.primal.net): store-and-forward through public relays,
  so data reaches a device even when nobody else is online, with no WebRTC hole-punching.
  Events would be published as encrypted Nostr events in the organisation's room; relays
  keep them for a while. Kept as an option for a later relay transport: the `SyncRoom`
  port is designed so that a relay room can sit next to the WebRTC one.
- **Our own relay or WebSocket server:** best delivery and access control, but it needs
  hosting, which v1 avoids.

## Consequences

- Works offline and in real time without a backend.
- Data only syncs while a peer holding it is online, until a relay transport exists.
- Read access is per organisation key until group keys land. Removing a member does not
  revoke the key they hold: key rotation is future work.
- Some networks (symmetric NAT, strict firewalls) block WebRTC without a TURN server.
