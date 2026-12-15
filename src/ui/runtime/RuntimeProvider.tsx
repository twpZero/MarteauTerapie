import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import type { LogEntry, Runtime } from '@/core';

const Ctx = createContext<Runtime | null>(null);

export function RuntimeProvider({ runtime, children }: { runtime: Runtime; children: ReactNode }) {
  return <Ctx.Provider value={runtime}>{children}</Ctx.Provider>;
}

export function useRuntime(): Runtime {
  const runtime = useContext(Ctx);
  if (!runtime) throw new Error('useRuntime must be used inside RuntimeProvider');
  return runtime;
}

/** Re-renders whenever the runtime processes events. */
function useRuntimeVersion(runtime: Runtime): number {
  return useSyncExternalStore(
    (onChange) => runtime.subscribe(onChange),
    () => runtime.log().length,
  );
}

/** Read a projection with a selector; re-renders on every processed event. */
export function useRuntimeState<T>(select: (runtime: Runtime) => T): T {
  const runtime = useRuntime();
  useRuntimeVersion(runtime);
  return select(runtime);
}

export function useProjection<S>(name: string): S {
  return useRuntimeState((r) => r.state.get<S>(name));
}

export function useEventLog(): readonly LogEntry[] {
  return useRuntimeState((r) => r.log());
}
