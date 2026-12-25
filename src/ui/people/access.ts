import { can, tenancyOf } from '@/modules/tenancy';
import { activeTrainer, coachingReaders, trainersOf } from '@/modules/trainers';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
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

/** The parts of a person's page, the first at the page's own address. */
export const PERSON_TABS = ['overview', 'skills', 'teaching', 'coaching'] as const;
export type PersonTab = (typeof PERSON_TABS)[number];

export const personPath = (person: string, tab: PersonTab = 'overview') =>
  `/people/${encodeURIComponent(person)}${tab === 'overview' ? '' : `/${tab}`}`;

/**
 * What the viewer may open on a person's page. Badges, forge and target job follow
 * `useCanSeePerson`. What a trainer does as a trainer is open to the organisation, and
 * their coaching file to them, their coaches and the programme's managers.
 */
export function usePersonAccess(person: string) {
  const { tenantId, userId } = useOrg();
  const sees = useCanSeePerson()(person);
  return useRuntimeState((r) => {
    const { framework, trainers } = trainersOf(r.state, tenantId);
    const active = activeTrainer(r.state, tenantId, person);
    const reads = coachingReaders(r.state, tenantId, person).includes(userId);
    // Those who lost the role keep their file, for those who could read it
    const trainer = active ?? (reads ? trainers[person] : undefined);
    const tabs: PersonTab[] = [
      ...(sees || (trainer && framework) ? (['overview', 'skills'] as const) : []),
      ...(trainer && (sees || framework) ? (['teaching'] as const) : []),
      ...(trainer && framework && reads ? (['coaching'] as const) : []),
    ];
    return { sees, reads, tabs, active: !!active, trainer: framework && trainer };
  });
}
