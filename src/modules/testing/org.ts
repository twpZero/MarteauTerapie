import type { ModuleDefinition } from '@/core';
import { tenancyDrafts as d, tenancyModule, type Role } from '../tenancy';
import { harness } from './harness';

/**
 * Organisation "acme" with: olga (owner), adam (admin), tom and tina (teachers),
 * sara, sam and xena (students), and eve (not a member).
 */
export async function acme(modules: ModuleDefinition[] = []) {
  const h = await harness([tenancyModule, ...modules]);
  await h.user('olga');
  await h.runtime.dispatch(d.create('olga', 'acme', 'ACME Academy'));
  const people: [string, Role][] = [
    ['adam', 'admin'],
    ['tom', 'teacher'],
    ['tina', 'teacher'],
    ['sara', 'student'],
    ['sam', 'student'],
    ['xena', 'student'],
  ];
  for (const [id, role] of people) {
    await h.user(id);
    const code = `invite-${id}-code`;
    await h.runtime.dispatch(d.invite('olga', 'acme', { code, roles: [role] }));
    await h.runtime.dispatch(d.join(id, 'acme', code));
  }
  await h.user('eve');
  return h;
}
