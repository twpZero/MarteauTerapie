import type { ModuleDefinition } from '@/core';
import { tenancyDrafts as d, tenancyModule, type Affiliation, type Role } from '../tenancy';
import { harness } from './harness';

/**
 * Organisation "acme" with: olga (owner), adam (admin), tom and tina (teachers),
 * sara and sam (internal students), xena (external student), and eve (not a member).
 */
export async function acme(modules: ModuleDefinition[] = []) {
  const h = await harness([tenancyModule, ...modules]);
  await h.user('olga');
  await h.runtime.dispatch(d.create('olga', 'acme', 'ACME Academy'));
  const people: [string, Role, Affiliation][] = [
    ['adam', 'admin', 'internal'],
    ['tom', 'teacher', 'internal'],
    ['tina', 'teacher', 'internal'],
    ['sara', 'student', 'internal'],
    ['sam', 'student', 'internal'],
    ['xena', 'student', 'external'],
  ];
  for (const [id, role, affiliation] of people) {
    await h.user(id);
    const code = `invite-${id}-code`;
    await h.runtime.dispatch(d.invite('olga', 'acme', { code, roles: [role], affiliation }));
    await h.runtime.dispatch(d.join(id, 'acme', code));
  }
  await h.user('eve');
  return h;
}
