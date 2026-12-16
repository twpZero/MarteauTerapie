import type { EventDraft } from '@/core';
import { competencyDrafts as c, competencyModule, ecsfFramework } from '@/modules/competency';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { tenancyDrafts } from '@/modules/tenancy';
import { acme } from '@/modules/testing/org';
import { timekeepingDrafts, timekeepingModule } from '@/modules/timekeeping';
import { cyberTrainers, trainersDrafts as t, trainersModule } from '@/modules/trainers';
import { setupOf } from './setup';

describe('organisation setup', () => {
  it('ticks each step off and offers framework updates', async () => {
    const h = await acme([groupsModule, competencyModule, trainersModule, timekeepingModule]);
    const run = (d: EventDraft) => h.runtime.dispatch(d);
    const setup = () => setupOf(h.runtime.state, 'acme');
    expect(setup().done).toEqual({
      frameworks: false,
      trainers: false,
      provider: false,
      groups: false,
      // acme already has members
      invites: true,
    });
    expect(setup().updates).toEqual([]);

    await run(c.importFramework('olga', 'acme', { ...ecsfFramework, version: '0.9' }));
    await run(t.importFramework('olga', 'acme', { ...cyberTrainers, version: '2026.1' }));
    await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
    await run(
      timekeepingDrafts.provider('olga', 'acme', { name: 'ACME Academy', signatory: 'Olga' }),
    );
    expect(Object.values(setup().done).every(Boolean)).toBe(true);
    expect(setup().updates).toEqual([
      expect.objectContaining({
        kind: 'competency',
        id: 'ecsf',
        from: '0.9',
        to: ecsfFramework.version,
      }),
      expect.objectContaining({ kind: 'trainers', from: '2026.1', to: cyberTrainers.version }),
    ]);

    await run(c.importFramework('olga', 'acme', ecsfFramework));
    await run(t.importFramework('olga', 'acme', cyberTrainers));
    expect(setup().updates).toEqual([]);
  });

  it('counts an invite as a first step for a lone owner', async () => {
    const h = await acme([groupsModule, competencyModule, trainersModule, timekeepingModule]);
    await h.runtime.dispatch(tenancyDrafts.create('eve', 'solo', 'Solo'));
    expect(setupOf(h.runtime.state, 'solo').done.invites).toBe(false);
    await h.runtime.dispatch(
      tenancyDrafts.invite('eve', 'solo', {
        code: 'solo-invite-1',
        roles: ['student'],
        affiliation: 'internal',
      }),
    );
    expect(setupOf(h.runtime.state, 'solo').done.invites).toBe(true);
  });
});
