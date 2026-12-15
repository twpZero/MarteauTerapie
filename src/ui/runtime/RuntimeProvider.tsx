import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { LogEntry, Runtime } from '@/core';

export interface Session {
  userId: string;
  tenant: string;
}

interface RuntimeCtx {
  runtime: Runtime;
  session: Session;
}

const Ctx = createContext<RuntimeCtx | null>(null);

export function RuntimeProvider({
  runtime,
  session,
  children,
}: RuntimeCtx & { children: ReactNode }) {
  const value = useMemo(() => ({ runtime, session }), [runtime, session]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRuntime(): RuntimeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useRuntime must be used inside RuntimeProvider');
  return ctx;
}

/** Re-renders whenever the runtime processes events. */
function useRuntimeVersion(runtime: Runtime): number {
  return useSyncExternalStore(
    (onChange) => runtime.subscribe(onChange),
    () => runtime.log().length,
  );
}

export function useProjection<S>(name: string): S {
  const { runtime } = useRuntime();
  useRuntimeVersion(runtime);
  return runtime.state.get<S>(name);
}

export function useEventLog(): readonly LogEntry[] {
  const { runtime } = useRuntime();
  useRuntimeVersion(runtime);
  return runtime.log();
}
