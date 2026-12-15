/**
 * Hybrid logical clock (Kulkarni et al.). Encoded as a fixed-width string so that
 * lexical order equals causal/time order: "<millis:15>-<counter:6>-<node>".
 */
export interface HlcState {
  millis: number;
  counter: number;
  node: string;
}

const pad = (n: number, width: number) => n.toString().padStart(width, '0');

export function encodeHlc(s: HlcState): string {
  return `${pad(s.millis, 15)}-${pad(s.counter, 6)}-${s.node}`;
}

const HLC_PATTERN = /^\d{15}-\d{6}-.+$/;

export function isHlc(value: unknown): value is string {
  return typeof value === 'string' && HLC_PATTERN.test(value);
}

export function decodeHlc(value: string): HlcState {
  const [millis, counter, ...node] = value.split('-');
  if (!millis || !counter || node.length === 0) throw new Error(`Invalid HLC: ${value}`);
  return { millis: Number(millis), counter: Number(counter), node: node.join('-') };
}

export class HybridClock {
  private state: HlcState;

  constructor(
    node: string,
    private readonly now: () => number = Date.now,
  ) {
    this.state = { millis: 0, counter: 0, node };
  }

  /** Timestamp for a local event. */
  tick(): string {
    const wall = this.now();
    if (wall > this.state.millis) {
      this.state = { ...this.state, millis: wall, counter: 0 };
    } else {
      this.state = { ...this.state, counter: this.state.counter + 1 };
    }
    return encodeHlc(this.state);
  }

  /** Merge a timestamp received from another device. */
  receive(remote: string): void {
    if (!isHlc(remote)) return; // malformed remote clocks never move ours
    const r = decodeHlc(remote);
    const wall = this.now();
    const millis = Math.max(wall, this.state.millis, r.millis);
    let counter = 0;
    if (millis === this.state.millis && millis === r.millis) {
      counter = Math.max(this.state.counter, r.counter) + 1;
    } else if (millis === this.state.millis) {
      counter = this.state.counter + 1;
    } else if (millis === r.millis) {
      counter = r.counter + 1;
    }
    this.state = { ...this.state, millis, counter };
  }
}
