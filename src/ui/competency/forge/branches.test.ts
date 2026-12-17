import {
  SEED_FRAMEWORKS,
  ecsfId,
  ecsfItemId,
  emptyTenant,
  importBundle,
  niceId,
} from '@/modules/competency';
import { groupTile, itemsOf, valuesUnder } from './branches';

const all = SEED_FRAMEWORKS.reduce(
  (t, b) => importBundle(t, b, { actor: 'u', time: '2026-01-01T00:00:00.000Z' }),
  emptyTenant(),
);

describe('forge branches', () => {
  it('gathers a NICE category with its work roles', () => {
    const under = valuesUnder(all, 'nice.pd');
    expect(under.has('nice.pd')).toBe(true);
    expect(under.has(niceId('Threat Analysis'))).toBe(true);
    expect(under.has(niceId('Cybercrime Investigation'))).toBe(false);
  });

  it('borrows ECSF items for a work role through the crosswalk', () => {
    const threat = new Set([niceId('Threat Analysis')]);
    const plain = itemsOf(all, threat).map((c) => c.id);
    const crossed = itemsOf(all, threat, { crosswalk: true }).map((c) => c.id);
    expect(crossed.length).toBeGreaterThan(plain.length);
    expect(crossed).toContain(ecsfItemId('knowledge', 'Cyber threats'));
    // Starter skills tagged with the role directly stay in
    expect(crossed).toEqual(expect.arrayContaining(plain));
    // And it works both ways
    const profile = itemsOf(all, new Set([ecsfId('Cyber Threat Intelligence Specialist')]), {
      crosswalk: true,
    });
    expect(profile.map((c) => c.id)).toEqual(expect.arrayContaining(plain));
  });

  it('lights a group tile once half the group started it, rivets showing the share', () => {
    const c = Object.values(all.competencies)[0]!;
    expect(groupTile(c, 2, 4)).toEqual({ level: 3, started: true, locked: false, count: 2 });
    expect(groupTile(c, 1, 4)).toMatchObject({ level: 1, started: false });
    expect(groupTile(c, 0, 0)).toMatchObject({ level: 0, started: false });
  });
});
