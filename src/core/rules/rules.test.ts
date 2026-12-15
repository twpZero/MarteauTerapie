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
  });

  it('treats unknown queries as false and reports them on validation', () => {
    const engine = new RulesEngine();
    const bad: Rule = { ...rule, if: { any: [{ query: 'ghost', gte: 1 }] } };
    engine.addRule(bad);
    expect(engine.evaluate(event, state)).toHaveLength(0);
    expect(engine.validate(bad)).toEqual(['Unknown query: ghost']);
    expect(engine.validate({ id: '', when: {}, then: [] })).toHaveLength(3);
  });
});
