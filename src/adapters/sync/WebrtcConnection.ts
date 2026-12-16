import { IndexeddbPersistence } from 'y-indexeddb';
import { WebrtcProvider } from 'y-webrtc';
import * as Y from 'yjs';
import { chunkedWrtc } from './chunkedChannel';
import type { Connection, ConnectionFactory, Link, PresenceState } from './types';
import { YjsRoom } from './YjsRoom';

export interface WebrtcOptions {
  /** Signaling servers used to find peers (they only see the opaque room name). */
  signaling: string[];
  /** STUN/TURN servers; none means local network only. */
  iceServers?: RTCIceServer[];
  /** Keep the room in IndexedDB, so it survives reloads and works offline. */
  persist?: boolean;
}

interface SignalingConn {
  connected: boolean;
  on(event: 'connect' | 'disconnect', f: () => void): void;
  off(event: 'connect' | 'disconnect', f: () => void): void;
}

/** A room as a Yjs document, synced with peers over WebRTC (and with other tabs). */
export function webrtcConnections(options: WebrtcOptions): ConnectionFactory {
  return (name, password) => {
    const doc = new Y.Doc();
    const persistence = options.persist === false ? undefined : new IndexeddbPersistence(name, doc);
    const provider = new WebrtcProvider(name, doc, {
      signaling: options.signaling,
      password,
      peerOpts: {
        config: { iceServers: options.iceServers ?? [] },
        // Messages of any size: a room's first sync or a lesson's PDF is larger than one
        // data channel message.
        ...(typeof RTCPeerConnection === 'undefined' ? {} : { wrtc: chunkedWrtc() }),
      },
    });
    const listeners = new Set<() => void>();
    const notify = () => listeners.forEach((l) => l());
    let peers = 0;
    provider.on('peers', (e: { webrtcPeers: string[]; bcPeers: string[] }) => {
      peers = e.webrtcPeers.length + e.bcPeers.length;
      notify();
    });
    provider.awareness.on('change', notify);
    const signaling = provider.signalingConns as unknown as SignalingConn[];
    signaling.forEach((c) => {
      c.on('connect', notify);
      c.on('disconnect', notify);
    });

    const connection: Connection = {
      room: new YjsRoom(doc),
      setPresence: (state: PresenceState | null) => provider.awareness.setLocalState(state),
      others: () =>
        [...provider.awareness.getStates().entries()]
          .filter(([client]) => client !== doc.clientID)
          .map(([, state]) => state as PresenceState)
          .filter((s) => typeof s?.device === 'string'),
      link: (): Link => {
        if (peers > 0) return 'live';
        return signaling.some((c) => c.connected) ? 'waiting' : 'offline';
      },
      observe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      destroy: () => {
        signaling.forEach((c) => {
          c.off('connect', notify);
          c.off('disconnect', notify);
        });
        provider.destroy();
        void persistence?.destroy();
        doc.destroy();
      },
    };
    return connection;
  };
}
