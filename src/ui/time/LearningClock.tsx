import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { DispatchError } from '@/core';
import { timekeepingDrafts, type TimePayload } from '@/modules/timekeeping';
import { useRuntime } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';
import { ActivityClock, activityKey, type ClockActivity, type ClockOptions } from './clock';

type Register = (activity: ClockActivity) => () => void;
const Ctx = createContext<Register | null>(null);

/** A lab inside a lesson is more specific than the lesson around it. */
const RANK = { lesson: 0, lab: 1 } as const;
type Entry = { id: number; activity: ClockActivity };
const topOf = (entries: Entry[]) =>
  entries.reduce<Entry | undefined>(
    (best, e) => (!best || RANK[e.activity.activity] >= RANK[best.activity.activity] ? e : best),
    undefined,
  )?.activity;

const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];

/** Whether a video or a sound is playing, or a game or video frame has the focus. */
function absorbed(): boolean {
  if (document.activeElement instanceof HTMLIFrameElement && document.hasFocus()) return true;
  return [...document.querySelectorAll('video, audio')].some(
    (m) => !(m as HTMLMediaElement).paused,
  );
}

/** Where this device keeps records waiting for the learner's key. */
export const queueKey = (tenant: string, user: string) => `time.queue.${tenant}.${user}`;

/**
 * Measures the signed-in learner's active time in lessons and labs, and records it. Records wait on this device until the learner's own key has arrived
 * (a staff device hands it out), then go out sealed with it.
 */
export function LearningClock({
  children,
  tickMs = 15_000,
  options,
}: {
  children: ReactNode;
  tickMs?: number;
  options?: Partial<ClockOptions>;
}) {
  const runtime = useRuntime();
  const { device, user, tenant } = useSession();
  const userId = user?.id;
  const tenantId = tenant?.id;
  const stack = useRef<Entry[]>([]);
  const clockRef = useRef<ActivityClock | undefined>(undefined);
  const nextId = useRef(0);

  useEffect(() => {
    if (!userId || !tenantId) return;
    const key = queueKey(tenantId, userId);
    let flushing = false;
    let stopped = false;
    const queue = () => device.settings.get<TimePayload[]>(key) ?? [];
    const flush = async () => {
      if (flushing || stopped || queue().length === 0) return;
      flushing = true;
      try {
        if (!(await device.keyring.canRead(tenantId, `member:${userId}`))) return;
        for (const time of queue()) {
          try {
            await runtime.dispatch(timekeepingDrafts.record(userId, tenantId, time));
          } catch (e) {
            // A record the runtime refuses will never pass: drop it. Keep the rest for later.
            if (!(e instanceof DispatchError)) return;
          }
          await device.settings.set(
            key,
            queue().filter((t) => t.start !== time.start || t.end !== time.end),
          );
        }
      } finally {
        flushing = false;
      }
    };
    const clock = new ActivityClock((time) => {
      void device.settings.set(key, [...queue(), time]).then(flush);
    }, options);
    clockRef.current = clock;
    clock.setActivity(topOf(stack.current), Date.now());

    const onInput = () => clock.input(Date.now());
    INPUTS.forEach((type) =>
      window.addEventListener(type, onInput, { capture: true, passive: true }),
    );
    const tick = () => {
      const now = Date.now();
      const visible = document.visibilityState === 'visible';
      if (visible && absorbed()) clock.input(now);
      clock.tick(now, visible);
    };
    const onHide = () => {
      tick();
      if (document.visibilityState === 'hidden') void flush();
    };
    const onLeave = () => clock.stop();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onLeave);
    const timer = setInterval(tick, tickMs);
    const retry = setInterval(() => void flush(), 60_000);
    const unsubscribe = runtime.subscribe((entries) => {
      if (entries.some((e) => e.event.type.startsWith('keyring.'))) void flush();
    });
    void flush();
    return () => {
      stopped = true;
      clock.stop();
      clockRef.current = undefined;
      INPUTS.forEach((type) => window.removeEventListener(type, onInput, { capture: true }));
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onLeave);
      clearInterval(timer);
      clearInterval(retry);
      unsubscribe();
    };
  }, [device, runtime, userId, tenantId, tickMs, options]);

  const register = useCallback<Register>((activity) => {
    const id = (nextId.current += 1);
    stack.current = [...stack.current, { id, activity }];
    clockRef.current?.setActivity(topOf(stack.current), Date.now());
    return () => {
      stack.current = stack.current.filter((s) => s.id !== id);
      clockRef.current?.setActivity(topOf(stack.current), Date.now());
    };
  }, []);

  return <Ctx.Provider value={register}>{children}</Ctx.Provider>;
}

/**
 * Counts the time spent on this page as `activity` while it is shown. The most specific
 * activity wins: a running lab inside a lesson counts as the lab.
 */
export function useLearningActivity(activity: ClockActivity | undefined): void {
  const register = useContext(Ctx);
  const key = activityKey(activity);
  // The key says when the activity changes; the object itself is rebuilt every render.
  const stable = useMemo(() => activity, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!register || !stable) return;
    return register(stable);
  }, [register, stable]);
}
