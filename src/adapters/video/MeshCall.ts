import { importSymmetricKey, open, seal, sha256, type Sealed, type SymmetricKey } from '@/core';

export interface MeshOptions {
  /** y-webrtc compatible signaling servers (publish/subscribe over WebSocket). */
  signaling: string[];
  iceServers: RTCIceServer[];
  /** Participants, this device included. Each sends one stream per other participant. */
  limit: number;
  /** For tests. */
  socket?: (url: string) => WebSocket;
}

export interface MeshPeer {
  id: string;
  name: string;
  stream: MediaStream | undefined;
}

export type MeshStatus = 'connecting' | 'alone' | 'live' | 'full' | 'offline';

type Signal =
  | { kind: 'hello'; from: string; name: string }
  | { kind: 'welcome'; from: string; to: string; name: string }
  | { kind: 'full'; from: string; to: string }
  | { kind: 'offer' | 'answer'; from: string; to: string; sdp: RTCSessionDescriptionInit }
  | { kind: 'ice'; from: string; to: string; candidate: RTCIceCandidateInit }
  | { kind: 'bye'; from: string };

interface Peer {
  name: string;
  pc: RTCPeerConnection;
  stream: MediaStream | undefined;
  pending: RTCIceCandidateInit[];
}

/**
 * A small video call where every participant connects to every other one. Signaling goes
 * through the sync signaling servers, encrypted with a key derived from the room id
 * (the servers see an opaque topic); media flows directly between devices, encrypted by
 * WebRTC itself.
 */
export class MeshCall {
  private readonly me = crypto.randomUUID();
  private readonly peers = new Map<string, Peer>();
  private readonly listeners = new Set<() => void>();
  private sockets: WebSocket[] = [];
  private key: SymmetricKey | undefined;
  private topic = '';
  private state: MeshStatus = 'connecting';
  private snapshot: MeshPeer[] = [];
  private closed = false;
  /** Encryption takes a varying time: signals still leave and are read in order. */
  private sending: Promise<void> = Promise.resolve();
  private receiving: Promise<void> = Promise.resolve();

  constructor(
    private readonly room: string,
    private readonly name: string,
    private readonly local: MediaStream,
    private readonly opts: MeshOptions,
  ) {
    void this.start();
  }

  status(): MeshStatus {
    return this.state;
  }

  /** Same array until something changes, so UIs can compare snapshots cheaply. */
  list(): MeshPeer[] {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  leave(): void {
    this.shutdown('offline');
  }

  private shutdown(final: MeshStatus) {
    if (this.closed) return;
    const sockets = this.sockets;
    void this.send({ kind: 'bye', from: this.me }).finally(() => sockets.forEach((s) => s.close()));
    this.closed = true;
    this.peers.forEach((p) => p.pc.close());
    this.peers.clear();
    this.set(final);
  }

  private set(state: MeshStatus) {
    this.state = state;
    this.snapshot = [...this.peers.entries()].map(([id, p]) => ({
      id,
      name: p.name,
      stream: p.stream,
    }));
    this.listeners.forEach((l) => l());
  }

  private refresh() {
    if (this.state === 'full' || this.closed) return;
    this.set(
      this.peers.size > 0
        ? 'live'
        : this.sockets.some((s) => s.readyState === 1)
          ? 'alone'
          : 'connecting',
    );
  }

  private async start() {
    const secret = await sha256(`marteauterapie/video/${this.room}`);
    this.key = await importSymmetricKey('video', secret);
    this.topic = await sha256(`marteauterapie/video-topic/${this.room}`);
    const connect = this.opts.socket ?? ((url: string) => new WebSocket(url));
    for (const url of this.opts.signaling) {
      const socket = connect(url);
      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'subscribe', topics: [this.topic] }));
        void this.send({ kind: 'hello', from: this.me, name: this.name }, socket);
        this.refresh();
      };
      socket.onmessage = (m) => {
        this.receiving = this.receiving
          .then(() => this.receive(String(m.data)))
          .catch((e) => console.warn('Video signal ignored', e));
      };
      socket.onclose = () => this.refresh();
      this.sockets.push(socket);
    }
    if (this.sockets.length === 0) this.set('offline');
  }

  private send(signal: Signal, only?: WebSocket): Promise<void> {
    const sent = this.sending.then(() => this.sendNow(signal, only));
    this.sending = sent.catch(() => {});
    return sent;
  }

  private async sendNow(signal: Signal, only?: WebSocket) {
    if (!this.key) return;
    const data = await seal(signal, this.key);
    const message = JSON.stringify({ type: 'publish', topic: this.topic, data });
    (only ? [only] : this.sockets)
      .filter((s) => s.readyState === 1)
      .forEach((s) => s.send(message));
  }

  private async receive(raw: string) {
    if (this.closed || !this.key) return;
    let signal: Signal;
    try {
      const message = JSON.parse(raw) as { type?: string; topic?: string; data?: Sealed };
      if (message.type !== 'publish' || message.topic !== this.topic || !message.data) return;
      signal = await open<Signal>(message.data, this.key);
    } catch {
      return; // not for this room, or not from someone who knows its id
    }
    if (signal.from === this.me || ('to' in signal && signal.to !== this.me)) return;
    switch (signal.kind) {
      case 'hello':
        if (this.peers.size + 1 >= this.opts.limit) {
          await this.send({ kind: 'full', from: this.me, to: signal.from });
          return;
        }
        this.connect(signal.from, signal.name);
        await this.send({ kind: 'welcome', from: this.me, to: signal.from, name: this.name });
        return;
      case 'welcome':
        this.connect(signal.from, signal.name);
        return;
      case 'full':
        if (this.peers.size === 0) this.shutdown('full');
        return;
      case 'offer':
      case 'answer':
        return this.describe(signal.from, signal.sdp);
      case 'ice': {
        const peer = this.peers.get(signal.from);
        if (!peer) return;
        if (peer.pc.remoteDescription)
          await peer.pc.addIceCandidate(signal.candidate).catch(() => {});
        else peer.pending.push(signal.candidate);
        return;
      }
      case 'bye':
        this.drop(signal.from);
        return;
    }
  }

  private connect(id: string, name: string) {
    if (this.peers.has(id)) return;
    const pc = new RTCPeerConnection({ iceServers: this.opts.iceServers });
    const peer: Peer = { name, pc, stream: undefined, pending: [] };
    this.peers.set(id, peer);
    this.local.getTracks().forEach((track) => pc.addTrack(track, this.local));
    pc.onicecandidate = (e) => {
      if (e.candidate)
        void this.send({ kind: 'ice', from: this.me, to: id, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      peer.stream = e.streams[0];
      this.refresh();
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(id);
    };
    this.refresh();
    // One side offers: the one with the smaller id.
    if (this.me < id) {
      void (async () => {
        await pc.setLocalDescription(await pc.createOffer());
        await this.send({
          kind: 'offer',
          from: this.me,
          to: id,
          sdp: pc.localDescription!.toJSON(),
        });
      })();
    }
  }

  private async describe(id: string, sdp: RTCSessionDescriptionInit) {
    const peer = this.peers.get(id);
    if (!peer) return;
    await peer.pc.setRemoteDescription(sdp);
    for (const c of peer.pending.splice(0)) await peer.pc.addIceCandidate(c).catch(() => {});
    if (sdp.type === 'offer') {
      await peer.pc.setLocalDescription(await peer.pc.createAnswer());
      await this.send({
        kind: 'answer',
        from: this.me,
        to: id,
        sdp: peer.pc.localDescription!.toJSON(),
      });
    }
  }

  private drop(id: string) {
    const peer = this.peers.get(id);
    if (!peer) return;
    peer.pc.close();
    this.peers.delete(id);
    this.refresh();
  }
}

/** The device's video service: peer-to-peer calls through the sync signaling servers. */
export function meshVideo(options: MeshOptions) {
  return {
    available: typeof RTCPeerConnection !== 'undefined' && options.signaling.length > 0,
    join(room: string, name: string, local: MediaStream) {
      const call = new MeshCall(room, name, local, options);
      return {
        peers: () => call.list(),
        status: () => call.status(),
        subscribe: (l: () => void) => call.subscribe(l),
        leave: () => call.leave(),
      };
    },
  };
}
