import type { TimePayload } from '@/modules/timekeeping';
import { ActivityClock, activityKey, type ClockActivity } from './clock';

const lesson: ClockActivity = { activity: 'lesson', course: 'c', lesson: 'l1' };
const lab: ClockActivity = { activity: 'lab', course: 'c', lesson: 'l1', exercise: 'x' };
const T0 = Date.parse('2026-03-02T09:00:00.000Z');
const s = (n: number) => T0 + n * 1000;

function setup(options = {}) {
  const out: TimePayload[] = [];
  const clock = new ActivityClock((t) => out.push(t), options);
  /** Ticks every 15 seconds from `from` to `to`, with input at each tick if `busy`. */
  const run = (from: number, to: number, busy = true, attentive = true) => {
    for (let t = from; t <= to; t += 15) {
      if (busy) clock.input(s(t));
      clock.tick(s(t), attentive);
    }
  };
  return { clock, out, run };
}

describe('activity clock', () => {
  it('counts active time and closes the record when the activity changes', () => {
    const { clock, out, run } = setup();
    clock.setActivity(lesson, s(0));
    run(15, 600);
    clock.setActivity(lab, s(600));
    expect(out).toEqual([
      {
        ...lesson,
        start: new Date(s(0)).toISOString(),
        end: new Date(s(600)).toISOString(),
        active: 600,
      },
    ]);
  });

  it('stops counting a few minutes after the last action, at the last active moment', () => {
    const { clock, out, run } = setup();
    clock.setActivity(lesson, s(0));
    run(15, 120);
    // Reading without touching anything: counts for up to five minutes, then idle
    run(135, 1200, false);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ active: 120 + 285, end: new Date(s(405)).toISOString() });
  });

  it('does not count a hidden page, nor the time a laptop sleeps', () => {
    const { clock, out, run } = setup();
    clock.setActivity(lesson, s(0));
    run(15, 60);
    run(75, 120, true, false);
    // Asleep for an hour, then back
    clock.input(s(3720));
    clock.tick(s(3720), true);
    run(3735, 3780);
    clock.stop();
    // The sleep ends the first stretch; the second starts on waking
    expect(out.map((t) => t.active)).toEqual([60, 60]);
  });

  it('closes long stretches, and ignores very short ones', () => {
    const { clock, out, run } = setup({ maxMs: 300_000 });
    clock.setActivity(lesson, s(0));
    run(15, 600);
    clock.setActivity(undefined, s(600));
    expect(out.map((t) => t.active)).toEqual([300, 300]);

    const short = setup();
    short.clock.setActivity(lesson, s(0));
    short.run(5, 5);
    short.clock.stop();
    expect(short.out).toEqual([]);
  });

  it('keeps going when the same activity is set again', () => {
    const { clock, out, run } = setup();
    clock.setActivity(lesson, s(0));
    run(15, 60);
    clock.setActivity({ ...lesson }, s(60));
    run(75, 120);
    clock.stop();
    expect(out.map((t) => t.active)).toEqual([120]);
    expect(activityKey(undefined)).toBe('');
  });
});
