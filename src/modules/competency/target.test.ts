import type { EventDraft } from '@/core';
import { acme } from '../testing/org';
import {
  competencyDrafts as d,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfProfileId,
  ecsfSkills,
  aptitudeId,
  profileProgress,
  targetOf,
} from '.';

async function setup() {
  const h = await acme([competencyModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(d.importFramework('olga', 'acme', ecsfFramework));
  await run(d.importFramework('olga', 'acme', ecsfSkills));
  return { ...h, run, s: () => h.runtime.state };
}

describe('target job', () => {
  it('lets each member choose a job profile, and change or clear it', async () => {
    const h = await setup();
    const responder = ecsfProfileId('responder');
    await h.run(d.setTarget('sara', 'acme', responder));
    expect(targetOf(h.s(), 'acme', 'sara')).toBe(responder);
    expect(targetOf(h.s(), 'acme', 'sam')).toBeUndefined();
    await h.run(d.setTarget('sara', 'acme', ecsfProfileId('pentester')));
    expect(targetOf(h.s(), 'acme', 'sara')).toBe(ecsfProfileId('pentester'));
    await h.run(d.setTarget('sara', 'acme'));
    expect(targetOf(h.s(), 'acme', 'sara')).toBeUndefined();
  });

  it('accepts only one’s own target, a job profile, within the organisation', async () => {
    const h = await setup();
    const responder = ecsfProfileId('responder');
    await expect(
      h.run({ ...d.setTarget('tom', 'acme', responder), object: { kind: 'user', id: 'sara' } }),
    ).rejects.toThrow('Not allowed');
    await expect(h.run(d.setTarget('sara', 'acme', aptitudeId('soft')))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.run(d.setTarget('sara', 'acme', 'nope'))).rejects.toThrow('Not allowed');
    await expect(h.run(d.setTarget('eve', 'acme', responder))).rejects.toThrow('Not allowed');
    await expect(
      h.run({ ...d.setTarget('sara', 'acme'), payload: { profile: 42 } }),
    ).rejects.toThrow();
  });

  it('measures progress in the profile, nearest missing items first', async () => {
    const h = await setup();
    const responder = ecsfProfileId('responder');
    const pressure = ecsfItemId('soft', 'Work under pressure');
    const tools = ecsfItemId('knowledge', 'Incident handling tools');
    const before = profileProgress(h.s(), 'acme', 'sara', responder);
    expect(before.reached).toBe(0);
    expect(before.total).toBeGreaterThan(10);
    await h.run(d.grant('tom', 'acme', pressure, 'sara', { points: 20 }));
    await h.run(d.grant('tom', 'acme', tools, 'sara', { points: 5 }));
    const after = profileProgress(h.s(), 'acme', 'sara', responder);
    expect(after.reached).toBe(1);
    expect(after.missing).toHaveLength(after.total - 1);
    expect(after.missing[0]).toMatchObject({ points: 5, needed: 10 });
    expect(after.missing[0]!.competency.id).toBe(tools);
  });
});
