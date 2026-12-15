import { generateSigningIdentity, verifyEvent } from '../crypto';
import type { DomainEvent } from '../events';
import { defineModule } from '../module';
import { InMemoryEventStore } from '../store';
import { applied, demoModule, lesson, makeRuntime, type DemoState } from '../testing/fixtures';
import { DispatchError, Runtime } from './runtime';

const demo = (r: Runtime) => r.state.get<DemoState>('demo');

describe('Runtime', () => {
  it('turns an action into derived rewards (every action is a trigger)', async () => {
    const { runtime } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('alice', 'l1'));
    await runtime.dispatch(lesson('alice', 'l2'));
    await runtime.dispatch(lesson('alice', 'l3'));

    expect(demo(runtime).points.alice).toBe(30);
    expect(demo(runtime).badges.alice).toEqual(['starter']); // once per actor
    expect(applied(runtime.log())).toEqual([
      'demo.lesson.completed',
      'demo.points.awarded',
      'demo.lesson.completed',
      'demo.points.awarded',
      'demo.badge.granted',
      'demo.lesson.completed',
      'demo.points.awarded',
    ]);
  });

  it('explains why a reward was granted', async () => {
    const { runtime } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('alice', 'l1'));
    const second = await runtime.dispatch(lesson('alice', 'l2'));
    const badge = runtime.log().find((e) => e.event.type === 'demo.badge.granted')!;
    expect(badge.derived).toBe(true);
    expect(runtime.explain(badge.event.id).map((e) => e.id)).toEqual([second.id, badge.event.id]);
  });

  it('travels back in time', async () => {
    const { runtime } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('alice', 'l1'));
    await runtime.dispatch(lesson('alice', 'l2'));
    expect(runtime.stateAt(2).get<DemoState>('demo').points.alice).toBe(10);
    expect(runtime.stateAt(0).get<DemoState>('demo').points).toEqual({});
    expect(runtime.stateAt(99).get<DemoState>('demo').badges.alice).toEqual(['starter']);
  });

  it('stores only authored events; rewards are re-derived on replay', async () => {
    const { runtime, store } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('bob', 'l1'));
    await runtime.dispatch(lesson('bob', 'l2'));
    expect((await store.all()).map((e) => e.type)).toEqual([
      'demo.lesson.completed',
      'demo.lesson.completed',
    ]);

    const replica = makeRuntime({ store }).runtime;
    await replica.start();
    expect(demo(replica)).toEqual(demo(runtime));
    expect(replica.log().map((e) => e.event.id)).toEqual(runtime.log().map((e) => e.event.id));
  });

  it('validates and authorizes on dispatch', async () => {
    const { runtime } = makeRuntime();
    await runtime.start();
    await expect(runtime.dispatch({ ...lesson('a', 'x'), type: 'demo.nope' })).rejects.toThrow(
      'Unknown event type',
    );
    await expect(
      runtime.dispatch({
        type: 'demo.points.awarded',
        actor: 'a',
        object: { kind: 'p', id: 'xp' },
        payload: {},
        context: lesson('a', 'x').context,
      }),
    ).rejects.toThrow('amount must be a number');
    const grant = {
      type: 'demo.badge.granted',
      actor: 'mallory',
      object: { kind: 'badge', id: 'elite' },
      context: lesson('a', 'x').context,
    };
    await expect(runtime.dispatch(grant)).rejects.toBeInstanceOf(DispatchError);

    await runtime.dispatch({
      ...grant,
      type: 'demo.teacher.appointed',
      actor: 'admin',
      object: { kind: 'user', id: 'tina' },
    });
    await runtime.dispatch({ ...grant, actor: 'tina' });
    expect(demo(runtime).badges.tina).toEqual(['elite']);
  });

  it('ignores forged events arriving from other devices', async () => {
    const { runtime, store } = makeRuntime();
    await runtime.start();
    const forged = (over: Partial<DomainEvent>): DomainEvent => ({
      id: 'zz-forged',
      type: 'demo.badge.granted',
      verb: 'earned',
      actor: 'mallory',
      object: { kind: 'badge', id: 'elite' },
      context: { tenant: 't1', scope: { kind: 'tenant' }, source: 'user' },
      payload: {},
      time: 't',
      hlc: '999999999999999-000000-x',
      ...over,
    });
    await store.append([forged({})]);
    await store.append([
      forged({
        id: 'zz-rule',
        context: { tenant: 't1', scope: { kind: 'tenant' }, source: 'rule' },
      }),
    ]);
    await store.append([forged({ id: 'zz-type', type: 'future.thing' })]);
    await runtime.rebuild();

    const statuses = Object.fromEntries(runtime.log().map((e) => [e.event.id, e.status]));
    expect(statuses).toMatchObject({
      'zz-forged': 'rejected',
      'zz-rule': 'rejected',
      'zz-type': 'unknown-type',
    });
    expect(demo(runtime).badges.mallory).toBeUndefined();
  });

  it('signs events and drops those with bad or missing signatures', async () => {
    const alice = await generateSigningIdentity();
    const { runtime, store } = makeRuntime({
      signerFor: (actor) => (actor === 'alice' ? alice : undefined),
      requireSignatures: true,
    });
    await runtime.start();
    const signed = await runtime.dispatch(lesson('alice', 'l1'));
    expect(signed.signer).toBe(alice.publicKey);
    expect(await verifyEvent(signed)).toBe(true);
    await expect(runtime.dispatch(lesson('bob', 'l1'))).rejects.toThrow('No signing key');

    const { sig: _sig, ...unsigned } = signed;
    await store.append([
      { ...signed, id: 'tampered', hlc: signed.hlc + 'z', actor: 'mallory' },
      { ...unsigned, id: 'unsigned', hlc: signed.hlc + 'y' },
    ]);
    await runtime.rebuild();
    const status = (id: string) => runtime.log().find((e) => e.event.id === id)?.status;
    expect(status('tampered')).toBe('invalid-signature');
    expect(status('unsigned')).toBe('invalid-signature');
    expect(demo(runtime).completed.mallory).toBeUndefined();
  });

  it('marks malformed remote events instead of crashing', async () => {
    const { runtime, store } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('alice', 'l1'));
    await store.append([{ id: 'junk', hlc: 'zzz' } as DomainEvent]);
    await runtime.dispatch(lesson('alice', 'l2'));
    expect(runtime.log().find((e) => e.event.id === 'junk')).toMatchObject({
      status: 'malformed',
    });
    expect(demo(runtime).completed.alice).toEqual(['l1', 'l2']);
  });

  it('reports unexpected processing errors and keeps going', async () => {
    const errors: unknown[] = [];
    const broken = defineModule({
      id: 'broken',
      eventTypes: { 'broken.thing.done': { verb: 'v' } },
      projections: [
        {
          name: 'broken',
          initial: () => 0,
          apply: (s: number, e) => {
            if (e.type === 'broken.thing.done') throw new Error('boom');
            return s;
          },
        },
      ],
    });
    const { runtime } = makeRuntime({ onError: (e) => errors.push(e) });
    runtime.use(broken);
    await runtime.start();
    await runtime.dispatch({ ...lesson('a', 'x'), type: 'broken.thing.done' });
    await runtime.dispatch(lesson('alice', 'l1'));
    expect(errors).toHaveLength(1);
  });

  it('uses a custom verifier when given', async () => {
    const { runtime, store } = makeRuntime({ verify: async (e) => e.actor !== 'mallory' });
    await runtime.start();
    await store.append([
      { ...(await runtime.dispatch(lesson('alice', 'l1'))), id: 'x', actor: 'mallory' },
    ]);
    await runtime.rebuild();
    expect(runtime.log().find((e) => e.event.id === 'x')?.status).toBe('invalid-signature');
  });

  it('applies module guards to every authored event', async () => {
    const guarded = defineModule({
      id: 'guard',
      eventTypes: {},
      guards: [(e) => (e.actor === 'banned' ? 'banned users cannot act' : undefined)],
    });
    const { runtime, store } = makeRuntime();
    runtime.use(guarded);
    await runtime.start();
    await expect(runtime.dispatch(lesson('banned', 'l1'))).rejects.toThrow(
      'banned users cannot act',
    );
    await runtime.dispatch(lesson('alice', 'l1'));
    const [event] = await store.all();
    await store.append([{ ...event!, id: 'remote', actor: 'banned', hlc: event!.hlc + 'x' }]);
    await runtime.rebuild();
    expect(runtime.log().find((e) => e.event.id === 'remote')).toMatchObject({
      status: 'rejected',
      reason: 'banned users cannot act',
    });
  });

  it('merges late remote events in the shared order', async () => {
    const store = new InMemoryEventStore();
    const a = makeRuntime({ store, node: 'a' }).runtime;
    await a.start();
    await a.dispatch(lesson('alice', 'l2'));
    const updates: number[] = [];
    a.subscribe((entries) => updates.push(entries.length));
    // an older event from another device arrives after
    const late: DomainEvent = {
      id: 'remote-1',
      type: 'demo.lesson.completed',
      verb: 'completed',
      actor: 'alice',
      object: { kind: 'lesson', id: 'l1' },
      context: { tenant: 't1', scope: { kind: 'tenant' }, source: 'user' },
      payload: {},
      time: 't',
      hlc: '000000000000001-000000-b',
    };
    await store.append([late]);
    await a.dispatch(lesson('alice', 'l3'));
    expect(demo(a).completed.alice).toEqual(['l1', 'l2', 'l3']);
    expect(demo(a).badges.alice).toEqual(['starter']);
    expect(updates.length).toBeGreaterThan(0);
  });

  it('replays history when a rule changes', async () => {
    const { runtime } = makeRuntime();
    await runtime.start();
    await runtime.dispatch(lesson('alice', 'l1'));
    await runtime.setRule({
      id: 'points-per-lesson',
      when: { type: 'demo.lesson.completed' },
      then: [
        {
          type: 'demo.points.awarded',
          object: { kind: 'points', id: 'xp' },
          payload: { amount: 25 },
        },
      ],
    });
    expect(demo(runtime).points.alice).toBe(25);
    await expect(runtime.setRule({ id: 'x', when: {}, then: [] })).rejects.toThrow(
      'needs a "when"',
    );
  });

  it('stops rule loops at the configured depth', async () => {
    const loop = defineModule({
      id: 'loop',
      eventTypes: { 'loop.ping': { verb: 'v' } },
      rules: [
        {
          id: 'echo',
          when: { type: 'loop.ping' },
          then: [{ type: 'loop.ping', object: { kind: 'x', id: 'x' } }],
        },
      ],
    });
    const runtime = new Runtime({
      store: new InMemoryEventStore(),
      node: 'n',
      maxRuleDepth: 3,
    }).use(loop);
    await runtime.start();
    await runtime.dispatch({
      type: 'loop.ping',
      actor: 'a',
      object: { kind: 'x', id: 'x' },
      context: { tenant: 't', scope: { kind: 'tenant' } },
    });
    expect(runtime.log()).toHaveLength(4);
    runtime.stop();
  });

  it('refuses duplicate modules and badly named event types', () => {
    const runtime = new Runtime({ store: new InMemoryEventStore(), node: 'n' }).use(demoModule);
    expect(() => runtime.use(demoModule)).toThrow('already registered');
    expect(() => defineModule({ id: 'a', eventTypes: { 'b.x': { verb: 'v' } } })).toThrow(
      'prefixed',
    );
  });
});
