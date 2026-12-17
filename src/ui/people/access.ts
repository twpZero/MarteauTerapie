import { can, tenancyOf } from '@/modules/tenancy';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';

/**
 * Whose page the viewer may open: their own, and any member's when they run sessions,
 * as for profile coverage. Guests have no account and so no page.
 */
export function useCanSeePerson(): (person: string) => boolean {
  const { user, tenant } = useSession();
  const staff = useRuntimeState((r) =>
    user && tenant ? can(r.state, tenant.id, user.id, 'sessions.manage') : false,
  );
  const members = useRuntimeState((r) =>
    tenant ? (tenancyOf(r.state).tenants[tenant.id]?.members ?? {}) : {},
  );
  return (person) => {
    const member = members[person];
    if (!user || !member || member.guest) return false;
    return person === user.id || staff;
  };
}

export const personPath = (person: string) => `/people/${encodeURIComponent(person)}`;
