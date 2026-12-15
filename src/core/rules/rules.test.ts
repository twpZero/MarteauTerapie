import type { DomainEvent } from '../events';
import type { StateView } from '../projection';
import { matches, resolveTemplates, RulesEngine, type Rule } from '.';

const event: DomainEvent = {
  id: 'e1',
  type: 'catalog.course.completed',
  verb: 'v',
  actor: 'alice',
  object: { kind: 'course', id: 'web-basics' },
  result: { score: 0.9 },
  context: { tenant: 't', scope: { kind: 'tenant' }, source: 'user' },
  payload: {},
  time: 't',
  hlc: 'h',
};
const state: StateView = { get: () => ({}) as never, progress: () => false };

const rule: Rule = {
  id: 'grant-recon',
  when: { type: 'catalog.course.completed', 'object.id': ['web-basics', 'web-advanced'] },
  if: { all: [{ fact: 'result.score', gte: 0.8 }] },
  then: [
    {
      type: 'competency.granted',
      object: { kind: 'competency', id: 'recon' },
      payload: { level: 1, by: '{{event.actor}}', note: 'course {{event.object.id}}' },
    },
  ],
};

describe('templates and matching', () => {
  it('keeps types for full templates and interpolates partial ones', () => {
    expect(
      resolveTemplates({ a: '{{event.result.score}}', b: 'x-{{event.actor}}', c: [1] }, { event }),
    ).toEqual({
      a: 0.9,
      b: 'x-alice',
      c: [1],
    });
    expect(resolveTemplates('{{event.nope}} left', { event })).toBe(' left');
    expect(resolveTemplates(3, { event })).toBe(3);
  });

  it('matches exact values and lists', () => {
    expect(matches(rule.when, event)).toBe(true);
    expect(matches({ type: 'other' }, event)).toBe(false);
  });
});

describe('RulesEngine', () => {
  it('emits drafts linked to their cause', () => {
    const engine = new RulesEngine();
    engine.addRule(rule);
    const [out] = engine.evaluate(event, state);
    expect(out?.drafts[0]).toMatchObject({
      type: 'competency.granted',
      actor: 'alice',
      payload: { level: 1, by: 'alice', note: 'course web-basics' },
      context: { causedBy: 'e1', source: 'rule', rule: 'grant-recon', tenant: 't' },
    });
  });

  it('skips failed conditions, disabled rules and already fired keys', () => {
    const engine = new RulesEngine();
    engine.addRule(rule);
    expect(engine.evaluate({ ...event, result: { score: 0.5 } }, state)).toHaveLength(0);
    expect(engine.evaluate(event, state)).toHaveLength(1);
    expect(engine.evaluate(event, state)).toHaveLength(0); // same trigger, already fired
    engine.reset();
    expect(engine.evaluate(event, state)).toHaveLength(1);
    engine.addRule({ ...rule, enabled: false });
    expect(engine.evaluate({ ...event, id: 'e2' }, state)).toHaveLength(0);
    engine.removeRule(rule.id);
    expect(engine.list()).toHaveLength(0);
  });

  it('evaluates queries against projections', () => {
    const engine = new RulesEngine();
    engine.addQuery('reviews', (_s, args) => (args.user === 'alice' ? 3 : 0));
    engine.addRule({
      ...rule,
      if: { query: 'reviews', args: { user: '{{event.actor}}' }, gte: 3 },
    });
    expect(engine.evaluate(event, state)).toHaveLength(1);
    expect(engine.evaluate({ ...event, id: 'e3', actor: 'bob' }, state)).toHaveLength(0);
    expect(() => engine.addQuery('reviews', () => 0)).toThrow('already registered');
    expect(engine.query('reviews', state, { user: 'alice' })).toBe(3);
    expect(engine.query('ghost', state)).toBeUndefined();
  });

  it('treats unknown queries as false and reports them on validation', () => {
    const engine = new RulesEngine();
    const bad: Rule = { ...rule, if: { any: [{ query: 'ghost', gte: 1 }] } };
    engine.addRule(bad);
    expect(engine.evaluate(event, state)).toHaveLength(0);
    expect(engine.validate(bad)).toEqual(['Unknown query: ghost']);
    expect(engine.validate({ id: '', when: {}, then: [] })).toHaveLength(3);
  });

  it('fans out over query results with forEach', () => {
    const engine = new RulesEngine();
    const aligned: Record<string, { competency: string; level: number }[]> = {
      'web-basics': [
        { competency: 'recon', level: 1 },
        { competency: 'web', level: 2 },
      ],
    };
    engine.addQuery('alignments', (_s, args) => aligned[String(args.course)] ?? 'not a list');
    engine.addQuery('level', (_s, args) => (args.c === 'web' ? 2 : 0));
    const fan: Rule = {
      id: 'from-alignment',
      when: { type: 'catalog.course.completed' },
      forEach: { query: 'alignments', args: { course: '{{event.object.id}}' } },
      if: { query: 'level', args: { c: '{{item.competency}}' }, lt: 2 },
      onceKey: '{{event.actor}}|{{item.competency}}',
      then: [
        {
          type: 'competency.granted',
          object: { kind: 'competency', id: '{{item.competency}}' },
          payload: { level: '{{item.level}}' },
        },
      ],
    };
    engine.addRule(fan);
    const [out] = engine.evaluate(event, state);
    expect(out?.drafts.map((d) => [d.object.id, d.payload])).toEqual([['recon', { level: 1 }]]);
    expect(engine.evaluate({ ...event, id: 'e4' }, state)).toHaveLength(0); // once per key
    expect(
      engine.evaluate({ ...event, id: 'e5', object: { kind: 'course', id: 'x' } }, state),
    ).toEqual([]);
    expect(engine.validate({ ...fan, forEach: { query: 'ghost' } })).toEqual([
      'Unknown query: ghost',
    ]);
  });

  it('defaults forEach to once per event and item', () => {
    const engine = new RulesEngine();
    engine.addQuery('items', () => ['a', 'b']);
    engine.addRule({
      id: 'each',
      when: { type: 'catalog.course.completed' },
      forEach: { query: 'items' },
      then: [{ type: 'x.y.z', object: { kind: 'k', id: '{{item}}' } }],
    });
    expect(engine.evaluate(event, state)[0]?.drafts.map((d) => d.object.id)).toEqual(['a', 'b']);
    expect(engine.evaluate(event, state)).toHaveLength(0);
    expect(engine.evaluate({ ...event, id: 'e6' }, state)[0]?.drafts).toHaveLength(2);
  });

  it('reads extra rules from state', () => {
    const engine = new RulesEngine();
    let stored: Rule[] = [];
    engine.addSource(() => stored);
    expect(engine.evaluate(event, state)).toHaveLength(0);
    stored = [{ ...rule, id: 'tenant:t:custom' }];
    expect(engine.active(state).map((r) => r.id)).toEqual(['tenant:t:custom']);
    expect(engine.evaluate(event, state)[0]?.drafts[0]?.context.rule).toBe('tenant:t:custom');
  });
});
