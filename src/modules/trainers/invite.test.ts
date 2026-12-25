import type { EventDraft } from '@/core';
import { memberOf, tenancyDrafts as t } from '../tenancy';
import { acme } from '../testing/org';
import {
  activeTrainer,
  activeTrainers,
  cyberTrainers,
  inProgramme,
  trainerOf,
  trainersDrafts as d,
  trainersModule,
  withoutRole,
} from '.';

async function setup() {
  const h = await acme([trainersModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(d.importFramework('olga', 'acme', cyberTrainers));
  const s = () => h.runtime.state;
  return {
    ...h,
    run,
    s,
    trainer: (id: string) => activeTrainer(s(), 'acme', id),
    team: () =>
      activeTrainers(s(), 'acme')
        .map((x) => x.id)
        .sort(),
  };
}

describe('the trainer role', () => {
  it('puts everyone who joins with it in the programme', async () => {
    const h = await setup();
    // Tom and Tina joined as trainers, before the framework was even there
    expect(h.team()).toEqual(['tina', 'tom']);
    expect(inProgramme(h.s(), 'acme', 'tom')).toBe(true);
    expect(inProgramme(h.s(), 'acme', 'sara')).toBe(false);

    await h.run(t.invite('olga', 'acme', { code: 'trainer-01', roles: ['teacher'] }));
    await h.run(t.join('eve', 'acme', 'trainer-01'));
    expect(h.trainer('eve')).toMatchObject({ coaches: [], byRole: true });
    const enrolled = h.runtime
      .log()
      .filter((e) => e.event.type === 'trainers.trainer.enrolled' && e.event.object.id === 'eve');
    expect(enrolled.map((e) => [e.event.actor, e.derived])).toEqual([['eve', true]]);
  });

  it('enrols a member who receives it, and lets them go without it', async () => {
    const h = await setup();
    await h.run(t.setRoles('olga', 'acme', 'sara', ['student', 'teacher']));
    expect(h.team()).toEqual(['sara', 'tina', 'tom']);
    await h.run(d.setCoaches('olga', 'acme', 'sara', ['tom']));
    await h.run(d.awardBadge('sara', 'acme', 'sara', 'H1.1'));

    await h.run(t.setRoles('olga', 'acme', 'sara', ['student']));
    expect(h.trainer('sara')).toBeUndefined();
    expect(inProgramme(h.s(), 'acme', 'sara')).toBe(false);
    await expect(h.run(d.awardBadge('sara', 'acme', 'sara', 'H3.1'))).rejects.toThrow(
      'Not allowed',
    );

    // The role back, they find their file as they left it
    const since = trainerOf(h.s(), 'acme', 'sara')!.since;
    await h.run(t.setRoles('olga', 'acme', 'sara', ['student', 'teacher']));
    expect(h.trainer('sara')).toMatchObject({ coaches: ['tom'], since });
    expect(h.trainer('sara')!.badges['H1.1']).toBeDefined();
  });

  it('is not something people give themselves', async () => {
    const h = await setup();
    await expect(h.run(d.enrol('sara', 'acme', 'sara', []))).rejects.toThrow('Not allowed');
    await expect(h.run(d.enrol('tom', 'acme', 'tom', []))).rejects.toThrow('Not allowed');
    await expect(h.run(t.setRoles('sara', 'acme', 'sara', ['teacher']))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.run(t.invite('tom', 'acme', { code: 'by-trainer-1', roles: ['teacher'] })),
    ).rejects.toThrow('Not allowed');
  });
});

describe('older organisations', () => {
  it('keep the coaches they chose and the day they enrolled each trainer', async () => {
    const h = await setup();
    const joined = h.trainer('tom')!.since;
    h.advance(30 * 86_400_000);
    await h.run(d.enrol('olga', 'acme', 'tom', ['adam']));
    const enrolled = h.trainer('tom')!;
    expect(enrolled.coaches).toEqual(['adam']);
    // Hours taught before that day were declared: sessions count from it
    expect(Date.parse(enrolled.since) - Date.parse(joined)).toBeGreaterThanOrEqual(30 * 86_400_000);
    await expect(h.run(d.enrol('olga', 'acme', 'tom', []))).rejects.toThrow('Not allowed');

    // Withdrawn then, a trainer today: the role decides, and nothing is lost on the way
    await h.run(d.withdraw('olga', 'acme', 'tom'));
    expect(h.trainer('tom')).toMatchObject({ coaches: ['adam'], since: enrolled.since });
    h.advance(86_400_000);
    await h.run(d.enrol('olga', 'acme', 'tom', ['tina']));
    expect(h.trainer('tom')).toMatchObject({ coaches: ['tina'], since: enrolled.since });
    await h.run(t.setRoles('olga', 'acme', 'tom', ['student']));
    expect(h.trainer('tom')).toBeUndefined();
  });

  it('keep those they enrolled without the role, who can still be withdrawn', async () => {
    const h = await setup();
    await h.run(d.enrol('olga', 'acme', 'adam', ['olga']));
    expect(h.team()).toEqual(['adam', 'tina', 'tom']);
    // Being in the programme gives no other right
    expect(memberOf(h.s(), 'acme', 'adam')!.roles).toEqual(['admin']);
    expect(withoutRole(h.s(), 'acme', 'adam')).toBe(true);
    expect(withoutRole(h.s(), 'acme', 'tom')).toBe(false);
    await h.run(d.withdraw('olga', 'acme', 'adam'));
    expect(h.trainer('adam')).toBeUndefined();
    expect(withoutRole(h.s(), 'acme', 'adam')).toBe(false);
  });

  it('still open the trainer invites they sent', async () => {
    const h = await setup();
    const invite = t.invite('olga', 'acme', { code: 'trainer-ext-01', roles: ['teacher'] });
    await h.run({ ...invite, payload: { ...(invite.payload as object), trainer: true } });
    await h.run(t.join('eve', 'acme', 'trainer-ext-01'));
    expect(h.trainer('eve')).toBeDefined();
    await expect(
      h.run({
        ...t.invite('olga', 'acme', { code: 'trainer-ext-02', roles: ['teacher'] }),
        payload: { code: 'trainer-ext-02', roles: ['teacher'], maxUses: 1, trainer: 'yes' },
      }),
    ).rejects.toThrow('trainer is no longer used');
  });
});
