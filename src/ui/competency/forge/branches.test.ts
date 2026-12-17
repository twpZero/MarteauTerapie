import {
  SEED_FRAMEWORKS,
  ecsfId,
  ecsfItemId,
  emptyTenant,
  importBundle,
  niceId,
} from '@/modules/competency';
import { itemsOf, valuesUnder } from './branches';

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
});
