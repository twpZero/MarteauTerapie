import {
  generateSigningIdentity,
  InMemoryEventStore,
  Runtime,
  type ModuleDefinition,
  type SigningIdentity,
} from '@/core';
import { identityModule, registerUser } from '../identity';

/**
 * Runtime with real signatures and several local users, for module scenario tests.
 */
export async function harness(modules: ModuleDefinition[] = []) {
  const keys = new Map<string, SigningIdentity>();
  const store = new InMemoryEventStore();
  let t = Date.UTC(2026, 0, 1);
  const runtime = new Runtime({
    store,
    node: 'test',
    now: () => (t += 1000),
    signerFor: (actor) => keys.get(actor),
    requireSignatures: true,
  }).use(identityModule);
  modules.forEach((m) => runtime.use(m));
  await runtime.start();

  return {
    runtime,
    store,
    keys,
    /** Advance the clock (for expiry tests). */
    advance: (ms: number) => (t += ms),
    async user(id: string, name = id) {
      const key = await generateSigningIdentity();
      keys.set(id, key);
      await runtime.dispatch(registerUser(id, name, key.publicKey));
      return key;
    },
  };
}
