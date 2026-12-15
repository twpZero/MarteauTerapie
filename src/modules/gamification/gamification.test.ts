import type { EventDraft } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { competencyModule } from '../competency';
import { feedbackDrafts as f, feedbackModule, relationOf } from '../feedback';
import { groupsModule } from '../groups';
import { holds, recognitionDrafts as r, recognitionModule } from '../recognition';
import { acme } from '../testing/org';
import {
  addDays,
  avatarOf,
  balanceOf,
  bestStreak,
  dayOf,
  DEFAULT_SETTINGS,
  gameDrafts as g,
  gamificationModule,
  leaderboard,
  partsOf,
  playerOf,
  STARTER_ITEMS,
  streakFor,
  streakOf,
  type GameSettings,
  type Player,
} from '.';

const DAY = 24 * 3600 * 1000;

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    recognitionModule,
    feedbackModule,
    gamificationModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const s = () => h.runtime.state;
  const p = (user = 'sara') => playerOf(s(), 'acme', user);
  const rewards = (user = 'sara') => p(user).rewards.map((x) => `${x.reason}:${x.xp}/${x.coins}`);
  for (const item of STARTER_ITEMS) {
    const { id, ...input } = item;
    await run(g.saveItem('olga', 'acme', id, input));
  }
  return { ...h, run, s, p, rewards };
}
type H = Awaited<ReturnType<typeof setup>>;

/** tom's published course with `n` empty lessons, open to the organisation. */
async function course(h: H, id = 'c1', n = 2) {
  await h.run(c.createCourse('tom', 'acme', id, { title: id, classification: 'internal' }));
  for (let i = 1; i <= n; i++) await h.run(c.createLesson('tom', 'acme', id, `${id}-l${i}`, 'L'));
  await h.run(c.publishCourse('tom', 'acme', id));
  await h.run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id },
      { to: { kind: 'tenant' }, permission: 'view' },
    ),
  );
}
const lesson = (h: H, user: string, i: number, id = 'c1') =>
  h.run(c.completeLesson(user, 'acme', id, `${id}-l${i}`));

describe('gamification: rewards', () => {
  it('pays XP and coins for learning, once per thing, and re-derives them on replay', async () => {
    const h = await setup();
    await course(h);
    await lesson(h, 'sara', 1);
    await lesson(h, 'sara', 2);
    expect(h.rewards()).toEqual([
      'catalog.lesson.completed:20/5',
      'catalog.course.completed:100/20',
      'catalog.lesson.completed:20/5',
    ]);
    expect(h.p().xp).toBe(140);
    expect(balanceOf(h.s(), 'acme', 'sara')).toBe(30);
    expect(h.p().rewards[1]?.object).toEqual({ kind: 'course', id: 'c1' });

    // Re-rating a course pays once
    const rate = (n: number) =>
      h.run(
        f.rateCourse('sara', 'acme', 'c1', {
          user: 'tom',
          relation: relationOf(h.s(), 'acme', 'sara', 'tom'),
          rating: n,
        }),
      );
    await rate(4);
    await rate(5);
    expect(h.rewards().filter((x) => x.startsWith('feedback.course.rated'))).toHaveLength(1);

    const before = h.p();
    await h.runtime.rebuild();
    expect(h.p()).toEqual(before);
  });

  it('rewards badges, and XP can be a badge criterion', async () => {
    const h = await setup();
    await course(h);
    await h.run(
      r.saveBadge('tom', 'acme', 'grinder', {
        name: 'Grinder',
        icon: '⚙',
        color: '#1a7f5a',
        audience: 'everyone',
        criteria: { kind: 'xp', ref: '', min: 100 },
      }),
    );
    await lesson(h, 'sara', 1);
    expect(holds(h.s(), 'acme', 'sara', 'grinder')).toBe(false);
    await lesson(h, 'sara', 2);
    expect(holds(h.s(), 'acme', 'sara', 'grinder')).toBe(true);
    expect(h.rewards()).toContain('recognition.badge.awarded:50/10');
    expect(h.p().xp).toBe(190);
  });

  it('follows the organisation settings, and pays nothing when switched off', async () => {
    const h = await setup();
    await course(h);
    const settings: GameSettings = {
      ...DEFAULT_SETTINGS,
      rewards: { 'catalog.lesson.completed': { xp: 7, coins: 0 } },
    };
    await expect(h.run(g.saveSettings('tom', 'acme', settings))).rejects.toThrow('Not allowed');
    await h.run(g.saveSettings('olga', 'acme', settings));
    await lesson(h, 'sara', 1);
    expect(h.rewards()).toEqual(['catalog.lesson.completed:7/0']);
    await h.run(g.saveSettings('olga', 'acme', { ...settings, enabled: false }));
    await lesson(h, 'sara', 2);
    expect(h.rewards()).toHaveLength(1);
  });

  it('refuses invalid settings', async () => {
    const h = await setup();
    const cases: [Partial<GameSettings>, RegExp][] = [
      [{ timezone: 'Mars/Olympus' }, /timezone must be a known time zone/],
      [{ rewards: { 'tenancy.member.joined': { xp: 1, coins: 1 } } }, /cannot be rewarded/],
      [{ rewards: { 'catalog.lesson.completed': { xp: -1, coins: 0 } } }, /xp must be a whole/],
      [
        {
          streakBonuses: [
            { days: 3, xp: 1, coins: 1 },
            { days: 3, xp: 1, coins: 1 },
          ],
        },
        /streak bonus 2 repeats/,
      ],
      [{ streakBonuses: [{ days: 1, xp: 1, coins: 1 }] }, /days must be a whole number from 2/],
      [{ enabled: 'yes' as never }, /enabled must be true or false/],
    ];
    for (const [patch, message] of cases) {
      await expect(
        h.run(g.saveSettings('olga', 'acme', { ...DEFAULT_SETTINGS, ...patch })),
      ).rejects.toThrow(message);
    }
  });

  it('lets reviewers grant coins to someone else', async () => {
    const h = await setup();
    await h.run(g.grantCoins('tom', 'acme', 'sara', 100, 'CTF winner'));
    expect(h.p().rewards[0]).toMatchObject({
      reason: 'grant',
      coins: 100,
      by: 'tom',
      note: 'CTF winner',
    });
    await expect(h.run(g.grantCoins('tom', 'acme', 'tom', 10))).rejects.toThrow('Not allowed');
    await expect(h.run(g.grantCoins('sam', 'acme', 'sara', 10))).rejects.toThrow('Not allowed');
    await expect(h.run(g.grantCoins('tom', 'acme', 'eve', 10))).rejects.toThrow('Not allowed');
    await expect(h.run(g.grantCoins('tom', 'acme', 'sara', 501))).rejects.toThrow(/coins must be/);
  });
});

describe('gamification: shop and avatar', () => {
  it('sells items for coins and lets members wear what they own', async () => {
    const h = await setup();
    await h.run(g.grantCoins('tom', 'acme', 'sara', 100));
    const ninja = { glyph: '🥷', background: '#1a7f5a', frame: 'none' };
    await expect(h.run(g.wear('sara', 'acme', ninja))).rejects.toThrow('Not allowed');
    await expect(h.run(g.buy('sara', 'acme', 'glyph-ninja', 1))).rejects.toThrow('Not allowed'); // price
    await expect(h.run(g.buy('sara', 'acme', 'frame-gold', 250))).rejects.toThrow('Not allowed'); // funds
    await h.run(g.buy('sara', 'acme', 'glyph-ninja', 80));
    await expect(h.run(g.buy('sara', 'acme', 'glyph-ninja', 80))).rejects.toThrow('Not allowed'); // owned
    expect(balanceOf(h.s(), 'acme', 'sara')).toBe(20);
    expect(partsOf(h.s(), 'acme', 'sara').glyph).toContain('🥷');
    await h.run(g.wear('sara', 'acme', ninja));
    expect(avatarOf(h.s(), 'acme', 'sara')).toEqual(ninja);
    await expect(h.run(g.wear('sara', 'acme', { ...ninja, background: 'red' }))).rejects.toThrow(
      /background must look like/,
    );

    // Withdrawn items cannot be bought
    await h.run(
      g.saveItem('olga', 'acme', 'freeze', {
        kind: 'freeze',
        name: 'Freeze',
        price: 10,
        available: false,
      }),
    );
    await expect(h.run(g.buy('sara', 'acme', 'freeze', 10))).rejects.toThrow('Not allowed');
  });

  it('checks shop items', async () => {
    const h = await setup();
    const bad = [
      [{ kind: 'avatar', slot: 'hat', value: 'x', name: 'Hat', price: 1 }, /slot must be/],
      [
        { kind: 'avatar', slot: 'frame', value: 'plaid', name: 'Plaid', price: 1 },
        /not a valid frame/,
      ],
      [
        { kind: 'avatar', slot: 'background', value: 'blue', name: 'B', price: 1 },
        /not a valid background/,
      ],
      [{ kind: 'pet', name: 'Cat', price: 1 }, /kind must be avatar or freeze/],
      [{ kind: 'freeze', name: '', price: -1 }, /name is required; price must be/],
    ] as const;
    for (const [input, message] of bad) {
      await expect(h.run(g.saveItem('olga', 'acme', 'x', input as never))).rejects.toThrow(message);
    }
    await expect(
      h.run(g.saveItem('tom', 'acme', 'x', { kind: 'freeze', name: 'F', price: 1 })),
    ).rejects.toThrow('Not allowed');
  });
});

describe('gamification: streaks', () => {
  const player = (days: string[], freezes: string[] = []): Player => ({
    xp: 0,
    coinsEarned: 0,
    coinsSpent: 0,
    days,
    xpByDay: {},
    rewards: [],
    hidden: false,
    purchases: freezes.map((day, i) => ({
      item: 'freeze',
      price: 50,
      at: '',
      day,
      event: `p${i}`,
    })),
  });
  const items = {
    freeze: {
      id: 'freeze',
      kind: 'freeze',
      name: 'F',
      description: '',
      price: 50,
      available: true,
    } as const,
  };

  it('counts consecutive days, keeps today open and breaks on a missed day', () => {
    const days = ['2026-03-01', '2026-03-02', '2026-03-03'];
    expect(streakOf(player(days), items, '2026-03-03')).toMatchObject({
      current: 3,
      best: 3,
      start: '2026-03-01',
    });
    expect(streakOf(player(days), items, '2026-03-04').current).toBe(3); // today not over
    expect(streakOf(player(days), items, '2026-03-05')).toMatchObject({ current: 0, best: 3 });
    expect(streakOf(player([]), items, '2026-03-05')).toEqual({
      current: 0,
      best: 0,
      freezesLeft: 0,
      frozen: [],
    });
  });

  it('uses a freeze bought before a missed day', () => {
    const days = ['2026-03-01', '2026-03-02', '2026-03-04'];
    expect(streakOf(player(days, ['2026-03-02']), items, '2026-03-04')).toMatchObject({
      current: 3,
      freezesLeft: 0,
      frozen: ['2026-03-03'],
    });
    // Bought after the gap: too late
    expect(streakOf(player(days, ['2026-03-04']), items, '2026-03-04')).toMatchObject({
      current: 1,
      best: 2,
      freezesLeft: 1,
    });
  });

  it('counts days in the organisation time zone', () => {
    expect(dayOf('2026-03-01T23:30:00Z', 'UTC')).toBe('2026-03-01');
    expect(dayOf('2026-03-01T23:30:00Z', 'Europe/Paris')).toBe('2026-03-02');
    expect(addDays('2026-02-28')).toBe('2026-03-01');
  });

  it('pays streak bonuses once per streak', async () => {
    const h = await setup();
    await course(h, 'c1', 8);
    for (let i = 1; i <= 3; i++) {
      await lesson(h, 'sara', i);
      h.advance(DAY);
    }
    expect(h.rewards().filter((x) => x.startsWith('streak'))).toEqual(['streak:20/10']);
    expect(
      streakFor(h.s(), 'acme', 'sara', new Date(Date.UTC(2026, 0, 3)).toISOString()).current,
    ).toBe(3);
    // Break, then a new three-day streak pays again
    h.advance(2 * DAY);
    for (let i = 4; i <= 6; i++) {
      await lesson(h, 'sara', i);
      h.advance(DAY);
    }
    expect(h.rewards().filter((x) => x.startsWith('streak'))).toHaveLength(2);
    expect(bestStreak(h.s(), 'acme', 'sara')).toBe(3);
    expect(h.p().days).toHaveLength(6);
  });
});

describe('gamification: leaderboard', () => {
  it('ranks by XP, all time or since a day, without hidden members', async () => {
    const h = await setup();
    await course(h, 'c1', 3);
    await lesson(h, 'sara', 1);
    await lesson(h, 'sam', 1);
    await lesson(h, 'sam', 2);
    h.advance(10 * DAY);
    await lesson(h, 'sara', 2);
    await lesson(h, 'sara', 3);
    expect(leaderboard(h.s(), 'acme').map((x) => [x.user, x.xp, x.rank])).toEqual([
      ['sara', 160, 1],
      ['sam', 40, 2],
    ]);
    const since = dayOf(new Date(Date.UTC(2026, 0, 5)).toISOString(), 'UTC');
    expect(leaderboard(h.s(), 'acme', since).map((x) => x.user)).toEqual(['sara']);
    await h.run(g.setHidden('sara', 'acme', true));
    expect(leaderboard(h.s(), 'acme').map((x) => x.user)).toEqual(['sam']);
    await expect(h.run(g.setHidden('eve', 'acme', true))).rejects.toThrow('Not allowed');
  });
});
