import type { StateView } from '@/core';
import { SEED_FRAMEWORKS, tenantOf } from '@/modules/competency';
import { groupsState } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { timekeepingOf } from '@/modules/timekeeping';
import { cyberTrainers, trainersOf } from '@/modules/trainers';

export const SETUP_STEPS = ['frameworks', 'trainers', 'provider', 'groups', 'invites'] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

/** A framework this organisation imported in an older version than the one we ship. */
export interface FrameworkUpdate {
  kind: 'competency' | 'trainers';
  id: string;
  name: string;
  from: string;
  to: string;
}

export interface Setup {
  done: Record<SetupStep, boolean>;
  updates: FrameworkUpdate[];
}

/** How far an organisation is in its setup, and the framework updates it can apply. */
export function setupOf(state: StateView, tenant: string): Setup {
  const competencies = tenantOf(state, tenant);
  const { framework: trainers } = trainersOf(state, tenant);
  const org = tenancyOf(state).tenants[tenant];
  const updates: FrameworkUpdate[] = SEED_FRAMEWORKS.flatMap((f) => {
    const imported = competencies.frameworks[f.id];
    return imported && imported.version !== f.version
      ? [
          {
            kind: 'competency' as const,
            id: f.id,
            name: f.name,
            from: imported.version,
            to: f.version,
          },
        ]
      : [];
  });
  if (trainers && trainers.id === cyberTrainers.id && trainers.version !== cyberTrainers.version) {
    updates.push({
      kind: 'trainers',
      id: trainers.id,
      name: cyberTrainers.title.en ?? cyberTrainers.id,
      from: trainers.version,
      to: cyberTrainers.version,
    });
  }
  return {
    done: {
      frameworks: Object.keys(competencies.frameworks).length > 0,
      trainers: !!trainers,
      provider: !!timekeepingOf(state, tenant).provider.name?.trim(),
      groups: Object.values(groupsState(state).groups).some(
        (g) => g.tenant === tenant && !g.archived,
      ),
      invites:
        Object.keys(org?.invites ?? {}).length > 0 || Object.keys(org?.members ?? {}).length > 1,
    },
    updates,
  };
}
