import {
  chunkedChannel,
  chunkedWrtc,
  FRAME,
  framesOf,
  HIGH_WATER,
  RAW_LIMIT,
  reassembler,
  type ChannelLike,
} from './chunkedChannel';

/** One end of an in-memory channel pair, with a buffer that drains when asked. */
class FakeChannel implements ChannelLike {
  label = 'data';
  readyState: RTCDataChannelState = 'open';
  bufferedAmount = 0;
  binaryType: BinaryType = 'blob';
  bufferedAmountLowThreshold = 0;
  onmessage: ChannelLike['onmessage'] = null;
  onopen: ChannelLike['onopen'] = null;
  onclose: ChannelLike['onclose'] = null;
  onerror: ChannelLike['onerror'] = null;
  onbufferedamountlow: ChannelLike['onbufferedamountlow'] = null;
  other?: FakeChannel;
  pending: unknown[] = [];
  sent: unknown[] = [];
  /** Hold messages in the buffer instead of delivering them at once. */
  hold = false;
  closed = false;

  send(data: string | ArrayBuffer | ArrayBufferView) {
    if (typeof data !== 'string' && data.byteLength > RAW_LIMIT + 1) {
      throw new TypeError('message too large');
    }
    const copy =
      typeof data === 'string'
        ? data
        : new Uint8Array(
            data instanceof ArrayBuffer ? data : data.buffer.slice(data.byteOffset),
          ).slice(0, data.byteLength).buffer;
    this.sent.push(copy);
    if (this.hold) {
      this.pending.push(copy);
      this.bufferedAmount += typeof copy === 'string' ? copy.length : copy.byteLength;
    } else this.other?.onmessage?.({ data: copy });
  }
  /** Deliver everything held, then say the buffer is low. */
  drain() {
    for (const data of this.pending.splice(0)) this.other?.onmessage?.({ data });
    this.bufferedAmount = 0;
    this.onbufferedamountlow?.({});
  }
  close() {
    this.closed = true;
  }
}

function pair() {
  const a = new FakeChannel();
  const b = new FakeChannel();
  a.other = b;
  b.other = a;
  const left = chunkedChannel(a);
  const right = chunkedChannel(b);
  const received: unknown[] = [];
  right.onmessage = (e) => received.push(e.data);
  return { a, b, left, right, received };
}

const bytes = (n: number, seed = 7) => Uint8Array.from({ length: n }, (_, i) => (i * seed) % 251);

describe('chunked data channels', () => {
  it('sends small messages as they are, so older peers still read them', () => {
    const { a, left, received } = pair();
    left.send(bytes(10));
    left.send('hello');
    expect(a.sent).toHaveLength(2);
    expect(new Uint8Array(received[0] as ArrayBuffer)).toEqual(bytes(10));
    expect(received[1]).toBe('hello');
    expect(a.binaryType).toBe('arraybuffer');
  });

  it('cuts large messages into frames and puts them back together', () => {
    const { a, left, received } = pair();
    const big = bytes(5 * 1024 * 1024 + 123);
    left.send(big);
    expect(a.sent.length).toBe(Math.ceil(big.length / FRAME));
    expect(received).toHaveLength(1);
    expect(new Uint8Array(received[0] as ArrayBuffer)).toEqual(big);
    const text = 'é'.repeat(RAW_LIMIT);
    left.send(text);
    expect(received[1]).toBe(text);
  });

  it('frames a small message that would look like a frame', () => {
    const odd = Uint8Array.from([0xf2, 1, 2]);
    expect(framesOf(odd)).toHaveLength(1);
    expect(framesOf(odd)[0]).not.toEqual(odd);
    const { received, left } = pair();
    left.send(odd);
    expect(new Uint8Array(received[0] as ArrayBuffer)).toEqual(odd);
    expect(framesOf(new Uint8Array(0))).toEqual([new Uint8Array(0)]);
    expect(framesOf(new DataView(bytes(4).buffer))).toEqual([bytes(4)]);
  });

  it('passes through what is not a frame', () => {
    const receive = reassembler();
    expect(receive('text')).toBe('text');
    const raw = bytes(3).buffer;
    expect(receive(raw)).toBe(raw);
  });

  it('waits while the channel buffer is full, then goes on', () => {
    const { a, left, received } = pair();
    a.hold = true;
    let low = 0;
    left.bufferedAmountLowThreshold = 0;
    left.onbufferedamountlow = () => low++;
    const big = bytes(3 * HIGH_WATER, 3);
    left.send(big);
    const first = a.sent.length;
    expect(first).toBe(HIGH_WATER / FRAME);
    expect(left.bufferedAmount).toBe(big.length + Math.ceil(big.length / FRAME));
    while (a.pending.length) a.drain();
    expect(a.sent.length).toBe(Math.ceil(big.length / FRAME));
    expect(new Uint8Array(received[0] as ArrayBuffer)).toEqual(big);
    expect(low).toBe(1);
  });

  it('holds frames until the channel opens, and forwards its events', () => {
    const a = new FakeChannel();
    const b = new FakeChannel();
    a.other = b;
    a.readyState = 'connecting';
    const left = chunkedChannel(a);
    const right = chunkedChannel(b);
    const got: unknown[] = [];
    right.onmessage = (e) => got.push(e.data);
    const events: string[] = [];
    left.onopen = () => events.push('open');
    left.onclose = () => events.push('close');
    left.onerror = () => events.push('error');
    left.send(bytes(5));
    expect(got).toHaveLength(0);
    a.readyState = 'open';
    a.onopen?.({});
    expect(got).toHaveLength(1);
    a.onerror?.({});
    a.onclose?.({});
    expect(events).toEqual(['open', 'error', 'close']);
    expect([left.label, left.readyState]).toEqual(['data', 'open']);
    left.close();
    expect(a.closed).toBe(true);
  });

  it('wraps the channels a peer connection opens and is offered', () => {
    const made: FakeChannel[] = [];
    class FakePeerConnection {
      private handler: ((e: { channel: unknown }) => void) | null = null;
      createDataChannel() {
        const c = new FakeChannel();
        made.push(c);
        return c;
      }
      get ondatachannel() {
        return this.handler;
      }
      set ondatachannel(f) {
        this.handler = f;
      }
    }
    const wrtc = chunkedWrtc({
      RTCPeerConnection: FakePeerConnection as unknown as typeof RTCPeerConnection,
      RTCSessionDescription: class {} as unknown as typeof RTCSessionDescription,
      RTCIceCandidate: class {} as unknown as typeof RTCIceCandidate,
    });
    const pc = new wrtc.RTCPeerConnection();
    const opened = pc.createDataChannel('x') as unknown as ChannelLike;
    expect(opened).not.toBe(made[0]);
    expect(made[0]!.binaryType).toBe('arraybuffer');

    let offered: ChannelLike | undefined;
    pc.ondatachannel = (e) => {
      offered = e.channel as unknown as ChannelLike;
    };
    const native = new FakeChannel();
    (pc as unknown as FakePeerConnection).ondatachannel!({ channel: native });
    expect(offered).toBeDefined();
    expect(offered).not.toBe(native);
    expect(native.binaryType).toBe('arraybuffer');
    pc.ondatachannel = null;
    expect(pc.ondatachannel).toBeNull();
  });
});
