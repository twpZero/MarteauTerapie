import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { rangesOf, type RangeConfig, type RangeConnector } from '@/modules/range';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/** Ranges the app can reach; the app wires real adapters, tests wire fakes. */
export interface RangeServices {
  /** Ranges that ship with the app, such as the practice range. */
  builtin: RangeConnector[];
  /** A connector for a range an organisation connected over HTTP. */
  connect(config: RangeConfig): RangeConnector;
}

const Ctx = createContext<RangeServices | null>(null);

export function RangesProvider({
  services,
  children,
}: {
  services: RangeServices;
  children: ReactNode;
}) {
  return <Ctx.Provider value={services}>{children}</Ctx.Provider>;
}

function useServices(): RangeServices {
  const services = useContext(Ctx);
  if (!services) throw new Error('RangesProvider is missing');
  return services;
}

/** Built-in ranges, then the organisation's enabled ones. */
export function useRanges(tenantId: string): RangeConnector[] {
  const services = useServices();
  const configs = useRuntimeState((r) => rangesOf(r.state, tenantId));
  const key = JSON.stringify(configs);
  return useMemo(
    () => [
      ...services.builtin,
      ...configs.filter((c) => c.enabled).map((c) => services.connect(c)),
    ],
    // configs is rebuilt on every state change; its content is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [services, key],
  );
}

export function useConnector(tenantId: string, id: string): RangeConnector | undefined {
  return useRanges(tenantId).find((c) => c.id === id);
}

/** A connector for a configuration, even a disabled one (to test it). */
export function useConnect(): (config: RangeConfig) => RangeConnector {
  return useServices().connect;
}
