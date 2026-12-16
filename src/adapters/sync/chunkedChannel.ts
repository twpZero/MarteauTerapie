/**
 * Data channels that carry messages of any size.
 *
 * Browsers built on libwebrtc refuse data channel messages over 256 KiB, while a room's
 * first sync, or a lesson with a PDF, is one message of several megabytes. Larger messages
 * are cut into frames and put back together on arrival; smaller ones are sent as they are,
 * so peers running an older version still read them. Frames wait in a queue while the
 * channel's buffer is full, instead of overflowing it.
 */

/** Largest message every browser accepts: anything larger is cut into frames. */
export const RAW_LIMIT = 256 * 1024;
/** Payload of one frame. */
export const FRAME = 64 * 1024;
/** Frames stop going to the channel while it holds this much. */
export const HIGH_WATER = 1024 * 1024;

// First byte of a frame. Raw messages never start this high: y-webrtc messages start with
// a small message type, or with the length of "AES-GCM" when the room has a password.
const MORE = 0xf1;
const LAST_BINARY = 0xf2;
const LAST_TEXT = 0xf3;

/** The parts of RTCDataChannel that simple-peer uses. */
export interface ChannelLike {
  readonly label: string;
  readonly readyState: RTCDataChannelState;
  readonly bufferedAmount: number;
  binaryType: BinaryType;
  bufferedAmountLowThreshold: number;
  onmessage: ((event: { data: unknown }) => void) | null;
  onopen: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onbufferedamountlow: ((event: unknown) => void) | null;
  send(data: string | ArrayBuffer | ArrayBufferView): void;
  close(): void;
}

const bytesOf = (data: ArrayBuffer | ArrayBufferView): Uint8Array =>
  data instanceof ArrayBuffer
    ? new Uint8Array(data)
    : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

function frame(flag: number, part: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(part.length + 1);
  out[0] = flag;
  out.set(part, 1);
  return out;
}

/** Frames for one message, or the message itself when it can go as it is. */
export function framesOf(data: string | ArrayBuffer | ArrayBufferView): (string | Uint8Array)[] {
  const text = typeof data === 'string';
  const bytes = text ? new TextEncoder().encode(data) : bytesOf(data);
  if (bytes.length <= RAW_LIMIT && (text || bytes[0] === undefined || bytes[0] < MORE)) {
    return [text ? data : bytes];
  }
  const frames: Uint8Array[] = [];
  for (let at = 0; at < bytes.length || frames.length === 0; at += FRAME) {
    const end = Math.min(at + FRAME, bytes.length);
    const last = end >= bytes.length;
    frames.push(frame(last ? (text ? LAST_TEXT : LAST_BINARY) : MORE, bytes.subarray(at, end)));
  }
  return frames;
}

/** Puts frames back together; anything that isn't a frame comes out as it is. */
export function reassembler() {
  let parts: Uint8Array[] = [];
  return (data: unknown): unknown => {
    if (!(data instanceof ArrayBuffer)) return data;
    const bytes = new Uint8Array(data);
    const flag = bytes[0];
    if (flag !== MORE && flag !== LAST_BINARY && flag !== LAST_TEXT) return data;
    parts.push(bytes.subarray(1));
    if (flag === MORE) return undefined;
    const whole = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      whole.set(p, at);
      at += p.length;
    }
    parts = [];
    return flag === LAST_TEXT ? new TextDecoder().decode(whole) : whole.buffer;
  };
}

/** A data channel that sends and receives messages of any size over `native`. */
export function chunkedChannel(native: ChannelLike): ChannelLike {
  const queue: (string | Uint8Array)[] = [];
  let queued = 0;
  let threshold = 0;
  const receive = reassembler();
  const size = (x: string | Uint8Array) => (typeof x === 'string' ? x.length : x.byteLength);
  const flush = () => {
    while (queue.length > 0 && native.readyState === 'open' && native.bufferedAmount < HIGH_WATER) {
      const next = queue.shift()!;
      queued -= size(next);
      native.send(next);
    }
  };
  native.binaryType = 'arraybuffer';
  native.bufferedAmountLowThreshold = HIGH_WATER / 2;

  const channel: ChannelLike = {
    get label() {
      return native.label;
    },
    get readyState() {
      return native.readyState;
    },
    get bufferedAmount() {
      return native.bufferedAmount + queued;
    },
    binaryType: 'arraybuffer',
    get bufferedAmountLowThreshold() {
      return threshold;
    },
    set bufferedAmountLowThreshold(value: number) {
      threshold = value;
    },
    onmessage: null,
    onopen: null,
    onclose: null,
    onerror: null,
    onbufferedamountlow: null,
    send(data) {
      for (const f of framesOf(data)) {
        queue.push(f);
        queued += size(f);
      }
      flush();
    },
    close: () => native.close(),
  };
  native.onmessage = (event) => {
    const data = receive(event.data);
    if (data !== undefined) channel.onmessage?.({ data });
  };
  native.onopen = (event) => {
    flush();
    channel.onopen?.(event);
  };
  native.onclose = (event) => channel.onclose?.(event);
  native.onerror = (event) => channel.onerror?.(event);
  native.onbufferedamountlow = (event) => {
    flush();
    if (channel.bufferedAmount <= threshold) channel.onbufferedamountlow?.(event);
  };
  return channel;
}

/**
 * The WebRTC classes simple-peer takes as `wrtc`, with every data channel chunked. Both
 * the channel a peer opens and the one it is offered are wrapped.
 */
export function chunkedWrtc(
  base: {
    RTCPeerConnection: typeof RTCPeerConnection;
    RTCSessionDescription: typeof RTCSessionDescription;
    RTCIceCandidate: typeof RTCIceCandidate;
  } = globalThis,
) {
  const Native = base.RTCPeerConnection;
  class ChunkedPeerConnection extends Native {
    override createDataChannel(label: string, init?: RTCDataChannelInit): RTCDataChannel {
      return chunkedChannel(
        super.createDataChannel(label, init) as unknown as ChannelLike,
      ) as unknown as RTCDataChannel;
    }
  }
  // `ondatachannel` is an accessor of the native prototype: wrap the channel it hands over.
  const native = Object.getOwnPropertyDescriptor(Native.prototype, 'ondatachannel');
  Object.defineProperty(ChunkedPeerConnection.prototype, 'ondatachannel', {
    configurable: true,
    get(this: RTCPeerConnection) {
      return native?.get?.call(this);
    },
    set(this: RTCPeerConnection, listener: ((event: RTCDataChannelEvent) => void) | null) {
      native?.set?.call(
        this,
        listener
          ? (event: RTCDataChannelEvent) =>
              listener.call(this, {
                channel: chunkedChannel(event.channel as unknown as ChannelLike),
              } as unknown as RTCDataChannelEvent)
          : null,
      );
    },
  });
  return {
    RTCPeerConnection: ChunkedPeerConnection as typeof RTCPeerConnection,
    RTCSessionDescription: base.RTCSessionDescription,
    RTCIceCandidate: base.RTCIceCandidate,
  };
}
