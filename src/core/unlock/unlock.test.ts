import { ProjectionEngine, replay } from '../projection';
import { meets, requirementErrors, UnlockGraph, type Requirement } from '.';

const progress: Record<string, number | boolean> = {
  'course.linux-101': true,
  'comp.networking': 2,
};
const resolve = (r: Requirement) => progress[r.ref] ?? false;

describe('UnlockGraph', () => {
  const graph = new UnlockGraph([
    { id: 'course.linux-101' },
    {
      id: 'course.pentest-101',
      requires: {
        all: [
          { kind: 'completed', ref: 'course.linux-101' },
          { kind: 'competency', ref: 'comp.networking', min: 2 },
        ],
      },
    },
    {
      id: 'lab.ad-attack',
      requires: {
        all: [
          { kind: 'completed', ref: 'course.pentest-101' },
          { kind: 'competency', ref: 'comp.networking', min: 3 },
        ],
      },
    },
  ]);

  it('unlocks items whose requirements are met and explains what is missing', () => {
    expect(graph.status('course.linux-101', resolve).unlocked).toBe(true);
    expect(graph.status('course.pentest-101', resolve)).toEqual({
      id: 'course.pentest-101',
      unlocked: true,
      missing: [],
    });
    expect(graph.status('lab.ad-attack', resolve).missing).toEqual([
      { kind: 'completed', ref: 'course.pentest-101' },
      { kind: 'competency', ref: 'comp.networking', min: 3 },
    ]);
    expect(() => graph.status('ghost', resolve)).toThrow('Unknown lockable');
  });

  it('lists dependents', () => {
    expect(graph.dependents('course.linux-101')).toEqual(['course.pentest-101']);
  });

  it('validates unknown references and cycles', () => {
    expect(graph.validate((r) => r.kind === 'competency')).toEqual([]);
    const g = new UnlockGraph([
      { id: 'a', requires: { kind: 'completed', ref: 'b' } },
      { id: 'b', requires: { any: [{ kind: 'completed', ref: 'a' }] } },
      { id: 'c', requires: { kind: 'badge', ref: 'ghost' } },
    ]);
    const errors = g.validate(() => false);
    expect(errors).toContain('c requires unknown badge "ghost"');
    expect(errors.some((e) => e.startsWith('Prerequisite cycle: a -> b -> a'))).toBe(true);
    g.remove('b');
    g.upsert({ id: 'b' });
    expect(g.validate((r) => r.ref === 'ghost')).toEqual([]);
  });
});

describe('pluggable requirement kinds', () => {
  const engine = new ProjectionEngine();
  engine.registerProgress('competency', (_s, subject, req) =>
    subject.user === 'ana' && req.ref === 'net' ? 3 : 0,
  );
  engine.registerProgress('completed', (_s, subject) => subject.user === 'ana');
  const subject = { tenant: 't', user: 'ana' };

  it('evaluates expressions through registered kinds', () => {
    const requires = {
      all: [
        { kind: 'competency', ref: 'net', min: 2 },
        { kind: 'completed', ref: 'c1' },
      ],
    };
    expect(meets(engine, requires, subject)).toEqual({ ok: true, missing: [] });
    expect(meets(engine, requires, { ...subject, user: 'bob' }).missing).toHaveLength(2);
    expect(meets(engine, undefined, subject).ok).toBe(true);
  });

  it('treats unknown kinds as unmet and refuses duplicates', () => {
    expect(meets(engine, { kind: 'badge', ref: 'b' }, subject).ok).toBe(false);
    expect(() => engine.registerProgress('completed', () => true)).toThrow('already registered');
  });

  it('keeps kinds when replaying', () => {
    const view = replay([], [], undefined, engine.progressKinds());
    expect(view.progress({ kind: 'completed', ref: 'x' }, subject)).toBe(true);
  });
});

describe('requirementErrors', () => {
  it('accepts well-formed expressions and empty requirements', () => {
    expect(requirementErrors(undefined)).toEqual([]);
    expect(requirementErrors(null)).toEqual([]);
    expect(
      requirementErrors({
        all: [
          { kind: 'completed', ref: 'c1' },
          { any: [{ kind: 'badge', ref: 'b' }, { not: { kind: 'level', ref: 't', min: 2 } }] },
          { atLeast: 1, of: [{ kind: 'courses', ref: '', min: 3 }] },
        ],
      }),
    ).toEqual([]);
  });

  it('rejects malformed leaves, operators and oversized expressions', () => {
    const bad = [
      'x',
      { kind: 'completed' },
      { kind: '', ref: 'x' },
      { kind: 'level', ref: 'x', min: 'two' },
      { all: 'nope' },
      { atLeast: -1, of: [] },
      { atLeast: 1, of: [{ kind: 1, ref: 'x' }] },
    ];
    for (const b of bad)
      expect(requirementErrors(b, 'criteria')).toEqual(['criteria has invalid requirements']);
    let deep: unknown = { kind: 'a', ref: 'b' };
    for (let i = 0; i < 10; i++) deep = { not: deep };
    expect(requirementErrors(deep)).toHaveLength(1);
    const many = { all: Array.from({ length: 201 }, (_, i) => ({ kind: 'a', ref: String(i) })) };
    expect(requirementErrors(many)).toEqual(['requires has more than 200 requirements']);
  });
});
