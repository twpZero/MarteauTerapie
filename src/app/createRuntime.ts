import { InMemoryEventStore, Runtime, type EventStore } from '@/core';
import { navigationModule } from '@/modules/navigation';

/** The one place where modules are registered. New features are added here. */
export const modules = [navigationModule];

export function createRuntime(store: EventStore = new InMemoryEventStore()): Runtime {
  const node = crypto.randomUUID().slice(0, 8);
  const runtime = new Runtime({ store, node });
  modules.forEach((m) => runtime.use(m));
  return runtime;
}
