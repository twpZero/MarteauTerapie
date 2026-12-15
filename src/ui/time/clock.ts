import { IDLE_MINUTES, type ActivityKind, type TimePayload } from '@/modules/timekeeping';

/** What the learner is doing: a lesson, or a lab in it. */
export interface ClockActivity {
  activity: ActivityKind;
  course: string;
  lesson: string;
  exercise?: string;
}

export const activityKey = (a: ClockActivity | undefined) =>
  a ? [a.activity, a.course, a.lesson, a.exercise].join('|') : '';

export interface ClockOptions {
  /** Without an action for this long, the learner is idle. */
  idleMs: number;
  /** A record is closed once it holds this much active time, so little is lost on a crash. */
  maxMs: number;
  /** Shorter stretches are not worth a record. */
  minSeconds: number;
  /** Longest gap between two ticks that counts (a laptop waking from sleep counts none). */
  maxStepMs: number;
}

export const CLOCK_DEFAULTS: ClockOptions = {
  idleMs: IDLE_MINUTES * 60_000,
  maxMs: 15 * 60_000,
  minSeconds: 10,
  maxStepMs: 30_000,
};

/**
 * Measures active time, with no timers of its own: the caller ticks it, tells it about the
 * learner's actions and whether the page has their attention. Time counts while the page
 * is visible and the learner did something in the last few minutes; each stretch becomes
 * a record when the activity changes, the learner goes idle or the stretch gets long.
 */
export class ActivityClock {
  private current: ClockActivity | undefined;
  private segment: { start: number; last: number; activeMs: number } | undefined;
  private lastInput = Number.NEGATIVE_INFINITY;
  private lastTick: number | undefined;
  private readonly options: ClockOptions;

  constructor(
    private readonly emit: (time: TimePayload) => void,
    options: Partial<ClockOptions> = {},
  ) {
    this.options = { ...CLOCK_DEFAULTS, ...options };
  }

  /** The activity on screen now; a change closes the current record. */
  setActivity(activity: ClockActivity | undefined, now: number): void {
    if (activityKey(activity) === activityKey(this.current)) return;
    this.close();
    this.current = activity;
    this.lastTick = now;
    // Opening a lesson is an action.
    if (activity) this.lastInput = now;
  }

  /** The learner did something: a key, a click, a scroll, a touch. */
  input(now: number): void {
    this.lastInput = now;
  }

  tick(now: number, attentive: boolean): void {
    const previous = this.lastTick ?? now;
    this.lastTick = now;
    if (!this.current) return;
    const { idleMs, maxMs, maxStepMs } = this.options;
    if (attentive && now - this.lastInput < idleMs) {
      // A long gap between ticks is a device asleep: it ends the stretch and counts nothing.
      const gap = now - previous;
      const step = gap > 0 && gap <= maxStepMs ? gap : 0;
      if (this.segment && now - this.segment.last >= idleMs) this.close();
      if (!this.segment) this.segment = { start: now - step, last: now, activeMs: step };
      else this.segment = { ...this.segment, last: now, activeMs: this.segment.activeMs + step };
      if (this.segment.activeMs >= maxMs) this.close();
    } else if (this.segment && now - this.segment.last >= idleMs) {
      this.close();
    }
  }

  /** Closes the current record, as when the page closes. */
  stop(): void {
    this.close();
  }

  private close(): void {
    const s = this.segment;
    this.segment = undefined;
    if (!s || !this.current) return;
    const active = Math.floor(s.activeMs / 1000);
    if (active < this.options.minSeconds) return;
    this.emit({
      ...this.current,
      start: new Date(s.start).toISOString(),
      end: new Date(s.last).toISOString(),
      active,
    });
  }
}
