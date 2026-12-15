import type { DomainEvent } from '../events';
import { defineProjection, ProjectionEngine, replay } from '.';

const counter = defineProjection<number>({
  name: 'count',
  initial: () => 0,
  apply: (s) => s + 1,
});
const events = [{ id: '1' }, { id: '2' }, { id: '3' }] as DomainEvent[];

describe('projections', () => {
  it('applies events and resets', () => {
    const engine = new ProjectionEngine();
    engine.register(counter as never);
    events.forEach((e) => engine.apply(e));
    expect(engine.get<number>('count')).toBe(3);
    expect(engine.names()).toEqual(['count']);
    engine.reset();
    expect(engine.get<number>('count')).toBe(0);
  });

  it('rejects duplicates and unknown names', () => {
    const engine = new ProjectionEngine();
    engine.register(counter as never);
    expect(() => engine.register(counter as never)).toThrow('already registered');
    expect(() => engine.get('nope')).toThrow('Unknown projection');
  });

  it('replays up to a point in time', () => {
    expect(replay([counter as never], events).get<number>('count')).toBe(3);
    expect(replay([counter as never], events, (e) => e.id === '3').get<number>('count')).toBe(2);
  });
});
