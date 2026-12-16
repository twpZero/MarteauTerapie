/** Parts of an avatar. */
export type AvatarSlot = 'glyph' | 'background' | 'frame';
export const AVATAR_SLOTS: readonly AvatarSlot[] = ['glyph', 'background', 'frame'];

export interface Avatar {
  glyph: string;
  background: string;
  frame: string;
}

/** Parts everyone has without buying anything. */
export const FREE_PARTS: Record<AvatarSlot, readonly string[]> = {
  glyph: ['🦊', '🐧', '🤖', '🦉'],
  background: ['#1a7f5a', '#2f6fde', '#8a4fd8', '#c2410c'],
  frame: ['none'],
};

/** Frames the avatar component knows how to draw. */
export const FRAMES = ['none', 'bronze', 'silver', 'gold', 'neon'] as const;

export const DEFAULT_AVATAR: Avatar = { glyph: '🦊', background: '#1a7f5a', frame: 'none' };

export type ItemKind = 'avatar' | 'freeze';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  kind: ItemKind;
  /** For avatar parts */
  slot?: AvatarSlot;
  value?: string;
  price: number;
  available: boolean;
}

/** The shop every organisation starts with: premium avatar parts and a streak freeze. */
const STARTER: (Omit<ShopItem, 'available' | 'description'> & { description?: string })[] = [
  {
    id: 'freeze',
    kind: 'freeze',
    name: 'Streak freeze',
    description: 'Covers one missed day.',
    price: 50,
  },
  {
    id: 'glyph-alien',
    kind: 'avatar',
    slot: 'glyph',
    value: '👾',
    name: 'Space invader',
    price: 40,
  },
  { id: 'glyph-octopus', kind: 'avatar', slot: 'glyph', value: '🐙', name: 'Octopus', price: 40 },
  { id: 'glyph-ninja', kind: 'avatar', slot: 'glyph', value: '🥷', name: 'Ninja', price: 80 },
  { id: 'glyph-ufo', kind: 'avatar', slot: 'glyph', value: '🛸', name: 'Flying saucer', price: 80 },
  {
    id: 'bg-midnight',
    kind: 'avatar',
    slot: 'background',
    value: '#111827',
    name: 'Midnight',
    price: 30,
  },
  {
    id: 'bg-magenta',
    kind: 'avatar',
    slot: 'background',
    value: '#be185d',
    name: 'Magenta',
    price: 30,
  },
  {
    id: 'frame-bronze',
    kind: 'avatar',
    slot: 'frame',
    value: 'bronze',
    name: 'Bronze frame',
    price: 60,
  },
  {
    id: 'frame-silver',
    kind: 'avatar',
    slot: 'frame',
    value: 'silver',
    name: 'Silver frame',
    price: 120,
  },
  {
    id: 'frame-gold',
    kind: 'avatar',
    slot: 'frame',
    value: 'gold',
    name: 'Gold frame',
    price: 250,
  },
  {
    id: 'frame-neon',
    kind: 'avatar',
    slot: 'frame',
    value: 'neon',
    name: 'Neon frame',
    price: 400,
  },
];

export const STARTER_ITEMS: ShopItem[] = STARTER.map((i) => ({
  description: '',
  ...i,
  available: true,
}));

export interface Reward {
  xp: number;
  coins: number;
}

export interface StreakBonus extends Reward {
  days: number;
}

export interface GameSettings {
  enabled: boolean;
  /** Show the ranking of the organisation */
  leaderboard: boolean;
  /** IANA time zone in which days are counted for streaks */
  timezone: string;
  /** XP and coins per kind of event */
  rewards: Record<string, Reward>;
  /** Extra reward when a streak reaches a number of days */
  streakBonuses: StreakBonus[];
}

/**
 * Events that give XP and coins, and whose progress they are: the actor's, the user named
 * in the payload, or the trainer the event is about.
 */
export const REWARDED = {
  'catalog.exercise.passed': 'actor',
  'catalog.lesson.completed': 'actor',
  'catalog.course.completed': 'actor',
  'catalog.path.completed': 'actor',
  'recognition.badge.awarded': 'payload.user',
  'recognition.level.reached': 'payload.user',
  'feedback.review.submitted': 'actor',
  'feedback.course.rated': 'actor',
  'range.objective.passed': 'actor',
  // Teaching: publishing content, rating a session's learners, the trainer programme.
  'catalog.course.published': 'actor',
  'catalog.path.published': 'actor',
  'assessment.skills.rated': 'actor',
  'trainers.microbadge.awarded': 'object.id',
  'trainers.achievement.awarded': 'object.id',
  'trainers.grade.awarded': 'object.id',
} as const satisfies Record<string, 'actor' | 'payload.user' | 'object.id'>;
export type Rewarded = keyof typeof REWARDED;
export const REWARDED_TYPES = Object.keys(REWARDED) as Rewarded[];

/** Rewards for teaching, shown apart in the settings. */
export const TEACHING: readonly Rewarded[] = [
  'catalog.course.published',
  'catalog.path.published',
  'assessment.skills.rated',
  'trainers.microbadge.awarded',
  'trainers.achievement.awarded',
  'trainers.grade.awarded',
];

/** What a trainer event is about, for its reward to be paid once per badge, achievement or grade. */
export const TRAINER_REWARD_KEYS = {
  'trainers.microbadge.awarded': 'badge',
  'trainers.achievement.awarded': 'achievement',
  'trainers.grade.awarded': 'grade',
} as const satisfies Partial<Record<Rewarded, string>>;

/** Activity that keeps a streak alive. */
export const ACTIVITY = [
  'catalog.exercise.attempted',
  'catalog.lesson.completed',
  'feedback.review.submitted',
  'feedback.course.rated',
  'range.lab.started',
  'range.objective.submitted',
] as const;

export const DEFAULT_SETTINGS: GameSettings = {
  enabled: true,
  leaderboard: false,
  timezone: 'UTC',
  rewards: {
    'catalog.exercise.passed': { xp: 10, coins: 2 },
    'catalog.lesson.completed': { xp: 20, coins: 5 },
    'catalog.course.completed': { xp: 100, coins: 20 },
    'catalog.path.completed': { xp: 250, coins: 50 },
    'recognition.badge.awarded': { xp: 50, coins: 10 },
    'recognition.level.reached': { xp: 50, coins: 10 },
    'feedback.review.submitted': { xp: 15, coins: 5 },
    'feedback.course.rated': { xp: 5, coins: 1 },
    'range.objective.passed': { xp: 15, coins: 3 },
    'catalog.course.published': { xp: 150, coins: 30 },
    'catalog.path.published': { xp: 100, coins: 20 },
    'assessment.skills.rated': { xp: 40, coins: 10 },
    'trainers.microbadge.awarded': { xp: 30, coins: 5 },
    'trainers.achievement.awarded': { xp: 75, coins: 15 },
    'trainers.grade.awarded': { xp: 300, coins: 60 },
  },
  streakBonuses: [
    { days: 3, xp: 20, coins: 10 },
    { days: 7, xp: 50, coins: 30 },
    { days: 30, xp: 200, coins: 150 },
  ],
};

export interface RewardRecord extends Reward {
  /** What it was for: an event type, `streak` or `grant` */
  reason: string;
  object?: { kind: string; id: string };
  days?: number;
  by?: string;
  note?: string;
  at: string;
  event: string;
}

export interface Purchase {
  item: string;
  price: number;
  at: string;
  /** Day of the purchase in the organisation's time zone */
  day: string;
  event: string;
}

export interface Player {
  xp: number;
  coinsEarned: number;
  coinsSpent: number;
  /** Days with activity, sorted, in the organisation's time zone */
  days: string[];
  xpByDay: Record<string, number>;
  purchases: Purchase[];
  rewards: RewardRecord[];
  avatar?: Avatar;
  /** Left out of the leaderboard */
  hidden: boolean;
}

export interface TenantGame {
  settings: GameSettings;
  items: Record<string, ShopItem>;
  players: Record<string, Player>;
}

export interface GamificationState {
  tenants: Record<string, TenantGame>;
}

export interface Streak {
  /** Days in the current run (today counts once active; a missed yesterday ends it) */
  current: number;
  best: number;
  /** First day of the current run */
  start?: string;
  /** Freezes bought and not used yet */
  freezesLeft: number;
  /** Missed days covered by a freeze */
  frozen: string[];
}
