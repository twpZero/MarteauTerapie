import { generateSymmetricKey, seal } from '@/core/crypto/encryption';
import { accessDrafts, accessModule } from '../access';
import { groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  catalogDrafts as c,
  catalogModule,
  catalogOf,
  game,
  GAME_HEIGHT,
  jsonBytes,
  MAX_CONTENT_BYTES,
  progressOf,
  type Block,
  type GameSpec,
} from '.';

const html = '<!doctype html><title>Port quest</title><script>/* … */</script>';
const spec: GameSpec = { html, height: 480, passScore: 70 };

async function setup() {
  const h = await acme([groupsModule, accessModule, catalogModule]);
  const run = (d: Parameters<typeof h.runtime.dispatch>[0]) => h.runtime.dispatch(d);
  await run(c.createCourse('tom', 'acme', 'games', { title: 'Games', classification: 'internal' }));
  await run(c.createLesson('tom', 'acme', 'games', 'l1', 'Ports'));
  await run(c.publishCourse('tom', 'acme', 'games'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'games' },
      { to: { kind: 'user', id: 'sara' }, permission: 'view' },
    ),
  );
  return { ...h, run };
}

/** A lesson holding one game block whose blocks weigh exactly `bytes` as JSON. */
function blocksOf(bytes: number): Block[] {
  const shell: Block[] = [
    { id: 'g1', type: 'game', title: '🎮'.repeat(60), html: '', height: GAME_HEIGHT.max },
  ];
  const fill = bytes - jsonBytes(shell);
  return [{ ...(shell[0] as Block & { type: 'game' }), html: 'x'.repeat(fill) }];
}

describe('catalog: scored games', () => {
  it('grades a score against the pass mark, or a plain win', () => {
    expect(game.grade(spec, { score: 85 })).toEqual({ score: 0.85, success: true });
    expect(game.grade(spec, { score: 40, passed: true })).toEqual({ score: 0.4, success: false });
    expect(game.grade(spec, { score: 250 })).toEqual({ score: 1, success: true });
    expect(game.grade(spec, { score: -3 })).toEqual({ score: 0, success: false });
    expect(game.grade(spec, { passed: true })).toEqual({ score: 1, success: true });
    expect(game.grade(spec, { passed: 'yes' })).toEqual({ score: 0, success: false });
    expect(game.grade(spec, null)).toEqual({ score: 0, success: false });
    expect(game.grade(spec, { score: Number.NaN })).toEqual({ score: 0, success: false });
  });

  it('validates the spec', () => {
    expect(game.validate(spec)).toEqual([]);
    expect(game.validate(undefined)).toEqual([
      'the game needs its HTML',
      'the game height must be 240 to 1200 pixels',
      'passScore must be between 0 and 100',
    ]);
    expect(game.validate({ ...spec, html: '  ', height: 480.5, passScore: 101 })).toHaveLength(3);
    expect(game.validate({ ...spec, html: 'x'.repeat(MAX_CONTENT_BYTES) })).toEqual([
      'the game is too large: at most 180 KB',
    ]);
  });

  it('records attempts graded from what the game reported', async () => {
    const h = await setup();
    await h.run(
      c.createExercise('tom', 'acme', 'l1', 'x-game', { title: 'Port quest', kind: 'game', spec }),
    );
    await h.run(c.attempt('sara', 'acme', 'x-game', { score: 50 }));
    expect(progressOf(h.runtime.state, 'acme', 'sara').exercises['x-game']).toEqual({
      attempts: 1,
      best: 0.5,
      passed: false,
    });
    await h.run(c.attempt('sara', 'acme', 'x-game', { score: 70 }));
    expect(progressOf(h.runtime.state, 'acme', 'sara').exercises['x-game']?.passed).toBe(true);
    await expect(
      h.run(
        c.createExercise('tom', 'acme', 'l1', 'x-big', {
          title: 'Too big',
          kind: 'game',
          spec: { ...spec, html: 'x'.repeat(MAX_CONTENT_BYTES) },
        }),
      ),
    ).rejects.toThrow('180 KB');
  });
});

describe('catalog: game blocks', () => {
  it('stores games in lessons and checks them', async () => {
    const h = await setup();
    const block: Block = { id: 'g1', type: 'game', title: 'Port quest', html, height: 520 };
    await h.run(c.updateLesson('tom', 'acme', 'l1', { title: 'Ports', blocks: [block] }));
    expect(catalogOf(h.runtime.state).lessons.l1?.blocks).toEqual([block]);
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', { title: 'Ports', blocks: [{ ...block, title: '' }] }),
      ),
    ).rejects.toThrow();
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'Ports',
          blocks: [{ ...block, height: 100 }],
        }),
      ),
    ).rejects.toThrow('240 to 1200');
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', { title: 'Ports', blocks: [{ ...block, html: '' }] }),
      ),
    ).rejects.toThrow('needs its HTML');
  });

  it('caps a whole lesson, not just each game', async () => {
    const h = await setup();
    const half = blocksOf(MAX_CONTENT_BYTES / 2 + 10)[0]!;
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'Ports',
          blocks: [half, { ...half, id: 'g2' }],
        }),
      ),
    ).rejects.toThrow('at most 180 KB');
  });

  it('keeps the largest lesson small enough for sync to carry', async () => {
    const h = await setup();
    const blocks = blocksOf(MAX_CONTENT_BYTES);
    expect(jsonBytes(blocks)).toBe(MAX_CONTENT_BYTES);
    await h.run(
      c.updateLesson('tom', 'acme', 'l1', { title: '🔐'.repeat(60), blocks, requires: null }),
    );
    const event = h.runtime
      .log()
      .map((e) => e.event)
      .find((e) => e.type === 'catalog.lesson.updated');
    expect(event).toBeDefined();
    const sealed = await seal(event, await generateSymmetricKey('k'));
    // The replicator refuses entries over 256 KiB of base64.
    expect(sealed.data.length).toBeLessThanOrEqual(256 * 1024);
    await expect(
      h.run(
        c.updateLesson('tom', 'acme', 'l1', {
          title: 'Ports',
          blocks: blocksOf(MAX_CONTENT_BYTES + 1),
        }),
      ),
    ).rejects.toThrow('at most 180 KB');
  });
});
