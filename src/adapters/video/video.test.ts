import { MeshCall, meshVideo, type MeshOptions } from './MeshCall';

/** A signaling server in memory: publish goes to every subscriber of the topic. */
class Hub {
  readonly sockets = new Set<FakeSocket>();
  readonly seen: string[] = [];
  socket = (_url: string) => new FakeSocket(this) as unknown as WebSocket;
}

class FakeSocket {
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((m: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  private topics = new Set<string>();
  constructor(private readonly hub: Hub) {
    hub.sockets.add(this);
    setTimeout(() => {
      this.readyState = 1;
      this.onopen?.();
    }, 0);
  }
  send(raw: string) {
    this.hub.seen.push(raw);
    const m = JSON.parse(raw) as { type: string; topics?: string[]; topic?: string };
    if (m.type === 'subscribe') m.topics?.forEach((t) => this.topics.add(t));
    if (m.type === 'publish') {
      this.hub.sockets.forEach((s) => s.topics.has(m.topic!) && s.onmessage?.({ data: raw }));
    }
  }
  close() {
    this.readyState = 3;
    this.hub.sockets.delete(this);
    this.onclose?.();
  }
}

/** Just enough of RTCPeerConnection: descriptions, and a track once both are set. */
class FakePeerConnection {
  static all: FakePeerConnection[] = [];
  localDescription: { type: string; sdp: string; toJSON(): unknown } | null = null;
  remoteDescription: unknown = null;
  connectionState = 'new';
  onicecandidate: ((e: { candidate: unknown }) => void) | null = null;
  ontrack: ((e: { streams: unknown[] }) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  candidates: unknown[] = [];
  constructor() {
    FakePeerConnection.all.push(this);
  }
  addTrack() {}
  async createOffer() {
    return { type: 'offer', sdp: 'offer' };
  }
  async createAnswer() {
    return { type: 'answer', sdp: 'answer' };
  }
  async setLocalDescription(d: { type: string; sdp: string }) {
    this.localDescription = { ...d, toJSON: () => d };
    this.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: 'c' }) } });
    this.connected();
  }
  async setRemoteDescription(d: unknown) {
    this.remoteDescription = d;
    this.connected();
  }
  async addIceCandidate(c: unknown) {
    this.candidates.push(c);
  }
  close() {
    this.connectionState = 'closed';
  }
  private connected() {
    if (this.localDescription && this.remoteDescription) {
      this.ontrack?.({ streams: [{ id: 'remote' }] });
    }
  }
}

const stream = { getTracks: () => [{ kind: 'video' }] } as unknown as MediaStream;
const tick = () => new Promise((r) => setTimeout(r, 20));
async function until(check: () => boolean) {
  for (let i = 0; i < 200 && !check(); i++) await tick();
  expect(check()).toBe(true);
}

describe('mesh video', () => {
  beforeAll(() => {
    (globalThis as Record<string, unknown>).RTCPeerConnection = FakePeerConnection;
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(() => {
    delete (globalThis as Record<string, unknown>).RTCPeerConnection;
  });

  const options = (hub: Hub, limit = 6): MeshOptions => ({
    signaling: ['ws://signal'],
    iceServers: [],
    limit,
    socket: hub.socket,
  });

  it('connects even when the greeting takes longer to encrypt than the offer', async () => {
    const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, 'encrypt').mockImplementation(async (algorithm, key, data) => {
      const result = await encrypt(algorithm, key, data);
      const slow = new TextDecoder().decode(data).includes('"welcome"');
      if (slow) await new Promise((r) => setTimeout(r, 100));
      return result;
    });
    // The first to arrive greets and offers: the case where order matters
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000000')
      .mockReturnValueOnce('11111111-0000-4000-8000-000000000000');
    const hub = new Hub();
    const tom = new MeshCall('room-1', 'Tom', stream, options(hub));
    await until(() => hub.seen.length === 2);
    const sara = new MeshCall('room-1', 'Sara', stream, options(hub));
    await until(() => tom.list()[0]?.stream !== undefined && sara.list()[0]?.stream !== undefined);
    tom.leave();
    sara.leave();
  });

  it('connects everyone in a room, through encrypted signaling', async () => {
    const hub = new Hub();
    const tom = new MeshCall('room-1', 'Tom Martin', stream, options(hub));
    await until(() => tom.status() === 'alone');
    const sara = new MeshCall('room-1', 'Sara Diallo', stream, options(hub));
    await until(() => tom.status() === 'live' && sara.status() === 'live');
    await until(() => tom.list()[0]?.stream !== undefined && sara.list()[0]?.stream !== undefined);
    expect(tom.list().map((p) => p.name)).toEqual(['Sara Diallo']);
    expect(sara.list().map((p) => p.name)).toEqual(['Tom Martin']);
    // The server sees an opaque topic and sealed messages, never names or room ids. Full
    // names, as three letters can turn up by chance in a sealed message.
    expect(hub.seen.join('\n')).not.toMatch(/Sara Diallo|Tom Martin|room-1|offer/);

    // Another room on the same server stays apart
    const other = new MeshCall('room-2', 'Eve', stream, options(hub));
    await until(() => other.status() === 'alone');
    await tick();
    expect(tom.list()).toHaveLength(1);

    const changes: string[] = [];
    tom.subscribe(() => changes.push(tom.status()));
    sara.leave();
    await until(() => tom.status() === 'alone');
    expect(sara.status()).toBe('offline');
    expect(changes).toContain('alone');
    sara.leave(); // twice is fine
    other.leave();
    tom.leave();
  });

  it('turns people away once the room is full', async () => {
    const hub = new Hub();
    const a = new MeshCall('small', 'A', stream, options(hub, 2));
    await until(() => a.status() === 'alone');
    const b = new MeshCall('small', 'B', stream, options(hub, 2));
    await until(() => a.status() === 'live');
    const c = new MeshCall('small', 'C', stream, options(hub, 2));
    await until(() => c.status() === 'full');
    expect(a.list().map((p) => p.name)).toEqual(['B']);
    [a, b, c].forEach((x) => x.leave());
  });

  it('works only where WebRTC and a signaling server exist', () => {
    expect(meshVideo({ signaling: [], iceServers: [], limit: 6 }).available).toBe(false);
    const service = meshVideo({
      signaling: ['ws://x'],
      iceServers: [],
      limit: 6,
      socket: new Hub().socket,
    });
    expect(service.available).toBe(true);
    const call = service.join('r', 'Me', stream);
    expect(call.status()).toBe('connecting');
    expect(call.peers()).toEqual([]);
    const off = call.subscribe(() => {});
    off();
    call.leave();
    expect(call.status()).toBe('offline');
  });
});
