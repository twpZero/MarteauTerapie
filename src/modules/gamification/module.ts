import { defineModule, Verbs, type DomainEvent, type Rule, type StateView } from '@/core';
import { can, memberOf } from '../tenancy';
import {
  balanceOf,
  bestStreak,
  gamificationProjection,
  isTimeZone,
  ownsItem,
  partsOf,
  playerOf,
  rewardFor,
  streakBonusesDue,
  tenantGame,
} from './state';
import {
  ACTIVITY,
  AVATAR_SLOTS,
  FRAMES,
  REWARDED,
  TRAINER_REWARD_KEYS,
  type Avatar,
  type AvatarSlot,
  type Rewarded,
} from './types';

// ---- validation ---------------------------------------------------------------------

type Errors = string[];
type Payload = Record<string, unknown>;

const text = (v: unknown, field: string, max: number, required = true): Errors => {
  if (v === undefined && !required) return [];
  if (typeof v !== 'string' || (required && !v.trim())) return [`${field} is required`];
  return v.length > max ? [`${field} must be at most ${max} characters`] : [];
};
const int = (v: unknown, field: string, min: number, max: number): Errors =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max
    ? []
    : [`${field} must be a whole number from ${min} to ${max}`];
const bool = (v: unknown, field: string): Errors =>
  typeof v === 'boolean' ? [] : [`${field} must be true or false`];
const isColor = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isGlyph = (v: unknown) => typeof v === 'string' && v.length > 0 && [...v].length <= 4;

const rewardErrors = (r: unknown, at: string): Errors => {
  const v = (r ?? {}) as Payload;
  return [...int(v.xp, `${at} xp`, 0, 10000), ...int(v.coins, `${at} coins`, 0, 1000)];
};

const settingsErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const rewards = (v.rewards ?? {}) as Payload;
  const bonuses = v.streakBonuses;
  const errors = [
    ...bool(v.enabled, 'enabled'),
    ...bool(v.leaderboard, 'leaderboard'),
    ...(typeof v.timezone === 'string' && isTimeZone(v.timezone)
      ? []
      : ['timezone must be a known time zone, such as Europe/Paris']),
    ...Object.keys(rewards).flatMap((type) =>
      type in REWARDED ? rewardErrors(rewards[type], type) : [`${type} cannot be rewarded`],
    ),
  ];
  if (!Array.isArray(bonuses) || bonuses.length > 10) {
    return [...errors, 'streakBonuses must be a list of at most 10 bonuses'];
  }
  const days = new Set<number>();
  bonuses.forEach((b: Payload, i) => {
    const at = `streak bonus ${i + 1}`;
    errors.push(...int(b?.days, `${at} days`, 2, 365), ...rewardErrors(b, at));
    if (days.has(b?.days as number)) errors.push(`${at} repeats a number of days`);
    days.add(b?.days as number);
  });
  return errors;
};

const itemErrors = (p: unknown): Errors => {
  const v = p as Payload;
  const errors = [
    ...text(v.name, 'name', 80),
    ...text(v.description, 'description', 500, false),
    ...int(v.price, 'price', 0, 100000),
    ...(v.available === undefined ? [] : bool(v.available, 'available')),
  ];
  if (v.kind === 'freeze') return errors;
  if (v.kind !== 'avatar') return [...errors, 'kind must be avatar or freeze'];
  const slot = v.slot as AvatarSlot;
  if (!AVATAR_SLOTS.includes(slot)) return [...errors, 'slot must be glyph, background or frame'];
  const ok =
    slot === 'glyph'
      ? isGlyph(v.value)
      : slot === 'background'
        ? isColor(v.value)
        : FRAMES.includes(v.value as never);
  return ok ? errors : [...errors, `value is not a valid ${slot}`];
};

const avatarErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...(isGlyph(v.glyph) ? [] : ['glyph must be one to four characters']),
    ...(isColor(v.background) ? [] : ['background must look like #1a7f5a']),
    ...(FRAMES.includes(v.frame as never) ? [] : ['unknown frame']),
  ];
};

const grantErrors = (p: unknown): Errors => {
  const v = p as Payload;
  return [
    ...text(v.user, 'user', 200),
    ...int(v.coins, 'coins', 1, 500),
    ...text(v.note, 'note', 500, false),
  ];
};

// ---- authorization ------------------------------------------------------------------

const tenantId = (e: DomainEvent) => e.context.tenant;
const manages = (e: DomainEvent, state: StateView) =>
  can(state, tenantId(e), e.actor, 'gamification.manage');
const member = (e: DomainEvent, state: StateView) => !!memberOf(state, tenantId(e), e.actor);
const enabled = (e: DomainEvent, state: StateView) =>
  tenantGame(state, tenantId(e)).settings.enabled;

function canBuy(e: DomainEvent, state: StateView): boolean {
  const tenant = tenantId(e);
  const item = tenantGame(state, tenant).items[e.object.id];
  const price = (e.payload as Payload).price;
  return (
    !!item &&
    item.available &&
    enabled(e, state) &&
    member(e, state) &&
    price === item.price &&
    balanceOf(state, tenant, e.actor) >= item.price &&
    // Avatar parts are bought once; freezes can be stocked.
    (item.kind === 'freeze' || !ownsItem(state, tenant, e.actor, item.id))
  );
}

function canWear(e: DomainEvent, state: StateView): boolean {
  if (!member(e, state)) return false;
  const parts = partsOf(state, tenantId(e), e.actor);
  const a = e.payload as Avatar;
  return AVATAR_SLOTS.every((slot) => parts[slot].includes(a[slot]));
}

function canGrant(e: DomainEvent, state: StateView): boolean {
  const user = String((e.payload as Payload).user);
  return (
    enabled(e, state) &&
    user !== e.actor &&
    !!memberOf(state, tenantId(e), user) &&
    can(state, tenantId(e), e.actor, 'content.review')
  );
}

// ---- rules ----------------------------------------------------------------------------

const ctx = '{{event.context.tenant}}';

function rewardRule(group: 'actor' | 'payload.user'): Rule {
  const user = group === 'actor' ? '{{event.actor}}' : '{{event.payload.user}}';
  return {
    id: `gamification.reward-${group === 'actor' ? 'actor' : 'subject'}`,
    description: 'Learning, recognition and feedback earn XP and coins.',
    when: {
      type: (Object.keys(REWARDED) as Rewarded[]).filter((type) => REWARDED[type] === group),
    },
    forEach: {
      query: 'gamification.rewardFor',
      args: { tenant: ctx, type: '{{event.type}}', user },
    },
    // Once per person and thing: answering again or re-rating pays nothing more.
    onceKey: `{{event.type}}|${ctx}|${user}|{{event.object.id}}`,
    then: [
      {
        type: 'gamification.reward.granted',
        actor: user,
        object: { kind: 'user', id: user },
        payload: {
          user,
          xp: '{{item.xp}}',
          coins: '{{item.coins}}',
          reason: '{{event.type}}',
          object: '{{event.object}}',
        },
      },
    ],
  };
}

/** Trainer milestones pay the trainer, once per badge, achievement or grade. */
function trainerRule(type: keyof typeof TRAINER_REWARD_KEYS): Rule {
  const key = TRAINER_REWARD_KEYS[type];
  const user = '{{event.object.id}}';
  return {
    id: `gamification.reward-${type}`,
    description: 'Progress in the trainer programme earns XP and coins.',
    when: { type },
    forEach: {
      query: 'gamification.rewardFor',
      args: { tenant: ctx, type: '{{event.type}}', user },
    },
    onceKey: `{{event.type}}|${ctx}|${user}|{{event.payload.${key}}}`,
    then: [
      {
        type: 'gamification.reward.granted',
        actor: user,
        object: { kind: 'user', id: user },
        payload: {
          user,
          xp: '{{item.xp}}',
          coins: '{{item.coins}}',
          reason: '{{event.type}}',
          object: { kind: key === 'badge' ? 'microbadge' : key, id: `{{event.payload.${key}}}` },
        },
      },
    ],
  };
}

const streakRule: Rule = {
  id: 'gamification.streak-bonus',
  description: 'Keeping a streak for a number of days earns a bonus, once per streak.',
  when: { type: [...ACTIVITY] },
  forEach: {
    query: 'gamification.streakBonusesDue',
    args: { tenant: ctx, user: '{{event.actor}}', at: '{{event.time}}' },
  },
  onceKey: `${ctx}|{{event.actor}}|{{item.start}}|{{item.days}}`,
  then: [
    {
      type: 'gamification.reward.granted',
      actor: '{{event.actor}}',
      object: { kind: 'user', id: '{{event.actor}}' },
      payload: {
        user: '{{event.actor}}',
        xp: '{{item.xp}}',
        coins: '{{item.coins}}',
        reason: 'streak',
        days: '{{item.days}}',
      },
    },
  ],
};

export const gamificationModule = defineModule({
  id: 'gamification',
  eventTypes: {
    'gamification.settings.saved': {
      verb: Verbs.updated,
      validate: settingsErrors,
      authorize: manages,
    },
    'gamification.item.saved': {
      verb: Verbs.updated,
      validate: itemErrors,
      authorize: manages,
    },
    // Derived only: rules turn activity into XP and coins.
    'gamification.reward.granted': { verb: Verbs.earned, authorize: () => false },
    'gamification.coins.granted': {
      verb: Verbs.earned,
      validate: grantErrors,
      authorize: canGrant,
    },
    'gamification.item.purchased': { verb: Verbs.updated, authorize: canBuy },
    'gamification.avatar.saved': {
      verb: Verbs.updated,
      validate: avatarErrors,
      authorize: canWear,
    },
    'gamification.profile.updated': {
      verb: Verbs.updated,
      validate: (p) => bool((p as Payload).hidden, 'hidden'),
      authorize: member,
    },
  },
  projections: [gamificationProjection],
  queries: {
    'gamification.rewardFor': (state, a) =>
      rewardFor(state, String(a.tenant), String(a.type), String(a.user)),
    'gamification.streakBonusesDue': (state, a) =>
      streakBonusesDue(state, String(a.tenant), String(a.user), String(a.at)),
  },
  progress: {
    xp: (state, s) => playerOf(state, s.tenant, s.user).xp,
    streak: (state, s) => bestStreak(state, s.tenant, s.user),
  },
  rules: [
    rewardRule('actor'),
    rewardRule('payload.user'),
    ...(Object.keys(TRAINER_REWARD_KEYS) as (keyof typeof TRAINER_REWARD_KEYS)[]).map(trainerRule),
    streakRule,
  ],
});
