import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/** userId -> display name lookup; attendees without an account go by the name staff gave. */
export function useDisplayNames(): (userId: string) => string {
  const users = useRuntimeState((r) => identityOf(r.state).users);
  const guests = useRuntimeState((r) => {
    const names: Record<string, string> = {};
    for (const t of Object.values(tenancyOf(r.state).tenants)) {
      for (const m of Object.values(t.members)) if (m.guest) names[m.userId] = m.guest.name;
    }
    return names;
  });
  return (id) => users[id]?.displayName ?? guests[id] ?? id;
}
