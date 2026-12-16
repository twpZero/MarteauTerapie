import { defineProjection, type DomainEvent, type StateView } from '@/core';
import { memberOf } from '../tenancy';
import {
  ACTIVITY,
  DEFAULT_AVATAR,
  DEFAULT_SETTINGS,
  FREE_PARTS,
  STARTER_ITEMS,
  type Avatar,
  type AvatarSlot,
  type GamificationState,
  type GameSettings,
  type Player,
  type Reward,
  type RewardRecord,
  type ShopItem,
  type Streak,
  type TenantGame,
} from './types';

export const GAMIFICATION = 'gamification';

// ---- days -------------------------------------------------------------------------------

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Whether a time zone name is known to this runtime. */
export function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Calendar day (YYYY-MM-DD) of an instant in a time zone. */
export function dayOf(iso: string, timezone: string): string {
  let f = formatters.get(timezone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timezone, f);
  }
  return f.format(new Date(iso));
}

/** The day after (or `n` days after) a YYYY-MM-DD day. */
export function addDays(day: string, n = 1): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---- projection ---------------------------------------------------------------------

const DEFAULT_ITEMS = Object.fromEntries(STARTER_ITEMS.map((i) => [i.id, i]));
const emptyTenant = (): TenantGame => ({
  settings: DEFAULT_SETTINGS,
  items: DEFAULT_ITEMS,
  players: {},
});
const EMPTY = emptyTenant();
const emptyPlayer = (): Player => ({
  xp: 0,
  coinsEarned: 0,
  coinsSpent: 0,
  days: [],
  xpByDay: {},
  purchases: [],
  rewards: [],
  hidden: false,
});
const NO_PLAYER = emptyPlayer();

export const gamificationOf = (state: StateView) => state.get<GamificationState>(GAMIFICATION);
export const tenantGame = (state: StateView, tenant: string): TenantGame =>
  gamificationOf(state).tenants[tenant] ?? EMPTY;
export const playerOf = (state: StateView, tenant: string, user: string): Player =>
  tenantGame(state, tenant).players[user] ?? NO_PLAYER;

type Payload = Record<string, unknown>;

function inTenant(
  s: GamificationState,
  tenant: string,
  f: (t: TenantGame) => TenantGame,
): GamificationState {
  return { tenants: { ...s.tenants, [tenant]: f(s.tenants[tenant] ?? emptyTenant()) } };
}

function inPlayer(t: TenantGame, user: string, f: (p: Player) => Player): TenantGame {
  return { ...t, players: { ...t.players, [user]: f(t.players[user] ?? emptyPlayer()) } };
}

function addDay(days: string[], day: string): string[] {
  if (days.includes(day)) return days;
  return [...days, day].sort();
}

function credit(t: TenantGame, user: string, record: RewardRecord, e: DomainEvent): TenantGame {
  const day = dayOf(e.time, t.settings.timezone);
  return inPlayer(t, user, (p) => ({
    ...p,
    xp: p.xp + record.xp,
    coinsEarned: p.coinsEarned + record.coins,
    xpByDay: record.xp ? { ...p.xpByDay, [day]: (p.xpByDay[day] ?? 0) + record.xp } : p.xpByDay,
    rewards: [...p.rewards, record],
  }));
}

/** Grades come as numbers from their event: ids are kept as strings. */
const objectRef = (o: unknown) => {
  const { kind, id } = o as { kind: unknown; id: unknown };
  return { kind: String(kind), id: String(id) };
};

const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : 0);
const isActivity = (type: string) => (ACTIVITY as readonly string[]).includes(type);

export const gamificationProjection = defineProjection<GamificationState>({
  name: GAMIFICATION,
  initial: () => ({ tenants: {} }),
  apply: (s, e) => {
    const p = (e.payload ?? {}) as Payload;
    const tenant = e.context.tenant;
    if (isActivity(e.type) && tenant) {
      return inTenant(s, tenant, (t) =>
        inPlayer(t, e.actor, (pl) => ({
          ...pl,
          days: addDay(pl.days, dayOf(e.time, t.settings.timezone)),
        })),
      );
    }
    switch (e.type) {
      case 'gamification.settings.saved':
        return inTenant(s, tenant, (t) => ({ ...t, settings: p as unknown as GameSettings }));
      case 'gamification.item.saved':
        return inTenant(s, tenant, (t) => {
          const item: ShopItem = {
            id: e.object.id,
            name: String(p.name).trim(),
            description: typeof p.description === 'string' ? p.description.trim() : '',
            kind: p.kind as ShopItem['kind'],
            ...(p.kind === 'avatar' ? { slot: p.slot as AvatarSlot, value: String(p.value) } : {}),
            price: whole(p.price),
            available: p.available !== false,
          };
          return { ...t, items: { ...t.items, [item.id]: item } };
        });
      case 'gamification.reward.granted':
      case 'gamification.coins.granted': {
        const record: RewardRecord = {
          xp: whole(p.xp),
          coins: whole(p.coins),
          reason: e.type === 'gamification.coins.granted' ? 'grant' : String(p.reason),
          ...(p.object ? { object: objectRef(p.object) } : {}),
          ...(p.days ? { days: whole(p.days) } : {}),
          ...(e.type === 'gamification.coins.granted' ? { by: e.actor } : {}),
          ...(typeof p.note === 'string' && p.note.trim() ? { note: p.note.trim() } : {}),
          at: e.time,
          event: e.id,
        };
        return inTenant(s, tenant, (t) => credit(t, String(p.user), record, e));
      }
      case 'gamification.item.purchased':
        return inTenant(s, tenant, (t) =>
          inPlayer(t, e.actor, (pl) => ({
            ...pl,
            coinsSpent: pl.coinsSpent + whole(p.price),
            purchases: [
              ...pl.purchases,
              {
                item: e.object.id,
                price: whole(p.price),
                at: e.time,
                day: dayOf(e.time, t.settings.timezone),
                event: e.id,
              },
            ],
          })),
        );
      case 'gamification.avatar.saved':
        return inTenant(s, tenant, (t) =>
          inPlayer(t, e.actor, (pl) => ({
            ...pl,
            avatar: {
              glyph: String(p.glyph),
              background: String(p.background),
              frame: String(p.frame),
            },
          })),
        );
      case 'gamification.profile.updated':
        return inTenant(s, tenant, (t) =>
          inPlayer(t, e.actor, (pl) => ({ ...pl, hidden: p.hidden === true })),
        );
      default:
        return s;
    }
  },
});

// ---- selectors ------------------------------------------------------------------------

export const balanceOf = (state: StateView, tenant: string, user: string) => {
  const p = playerOf(state, tenant, user);
  return p.coinsEarned - p.coinsSpent;
};

export const avatarOf = (state: StateView, tenant: string, user: string): Avatar =>
  playerOf(state, tenant, user).avatar ?? DEFAULT_AVATAR;

export const ownsItem = (state: StateView, tenant: string, user: string, item: string) =>
  playerOf(state, tenant, user).purchases.some((p) => p.item === item);

/** Avatar parts a member may use: the free ones and those bought. */
export function partsOf(
  state: StateView,
  tenant: string,
  user: string,
): Record<AvatarSlot, string[]> {
  const t = tenantGame(state, tenant);
  const owned = playerOf(state, tenant, user).purchases.flatMap((p) => {
    const item = t.items[p.item];
    return item?.kind === 'avatar' && item.slot && item.value ? [item] : [];
  });
  const of = (slot: AvatarSlot) => [
    ...new Set([...FREE_PARTS[slot], ...owned.filter((i) => i.slot === slot).map((i) => i.value!)]),
  ];
  return { glyph: of('glyph'), background: of('background'), frame: of('frame') };
}

/**
 * Streak as of `today`: consecutive active days, where a missed day is covered by a
 * streak freeze bought on or before it. Today does not break a streak until it is over.
 */
export function streakOf(player: Player, items: Record<string, ShopItem>, today: string): Streak {
  const active = new Set(player.days);
  const freezes = player.purchases
    .filter((p) => items[p.item]?.kind === 'freeze')
    .map((p) => p.day)
    .sort();
  const first = player.days[0];
  let current = 0;
  let best = 0;
  let start: string | undefined;
  let bought = 0;
  let used = 0;
  const frozen: string[] = [];
  if (first) {
    for (let d = first; d <= today; d = addDays(d)) {
      while (bought < freezes.length && freezes[bought]! <= d) bought++;
      if (active.has(d)) {
        if (current === 0) start = d;
        current++;
        best = Math.max(best, current);
      } else if (d === today) {
        break;
      } else if (current > 0 && used < bought) {
        used++;
        frozen.push(d);
      } else {
        current = 0;
        start = undefined;
      }
    }
  }
  return {
    current,
    best,
    ...(start ? { start } : {}),
    freezesLeft: freezes.length - used,
    frozen,
  };
}

export function streakFor(state: StateView, tenant: string, user: string, now: string): Streak {
  const t = tenantGame(state, tenant);
  return streakOf(playerOf(state, tenant, user), t.items, dayOf(now, t.settings.timezone));
}

/** Best streak so far, without a clock: as of the last active day. */
export function bestStreak(state: StateView, tenant: string, user: string): number {
  const t = tenantGame(state, tenant);
  const p = playerOf(state, tenant, user);
  const last = p.days[p.days.length - 1];
  return last ? streakOf(p, t.items, last).best : 0;
}

/** Reward an event is worth for its subject, if any (for the reward rules). */
export function rewardFor(state: StateView, tenant: string, type: string, user: string): Reward[] {
  const { settings } = tenantGame(state, tenant);
  // Kinds of reward added after the settings were saved get their default amounts.
  const r = settings.rewards[type] ?? DEFAULT_SETTINGS.rewards[type];
  if (!settings.enabled || !r || r.xp + r.coins <= 0 || !memberOf(state, tenant, user)) return [];
  return [{ xp: r.xp, coins: r.coins }];
}

/** Streak bonuses reached by the activity at `at` (the rule keeps one per run). */
export function streakBonusesDue(state: StateView, tenant: string, user: string, at: string) {
  const t = tenantGame(state, tenant);
  if (!t.settings.enabled || !memberOf(state, tenant, user)) return [];
  const s = streakOf(playerOf(state, tenant, user), t.items, dayOf(at, t.settings.timezone));
  return t.settings.streakBonuses
    .filter((b) => b.days <= s.current && b.xp + b.coins > 0)
    .map((b) => ({ ...b, start: s.start }));
}

export interface Standing {
  user: string;
  xp: number;
  rank: number;
}

/** XP ranking, all time or since a day, without members who hid themselves. */
export function leaderboard(state: StateView, tenant: string, since?: string): Standing[] {
  const t = tenantGame(state, tenant);
  const rows = Object.entries(t.players)
    .filter(([user, p]) => !p.hidden && memberOf(state, tenant, user))
    .map(([user, p]) => ({
      user,
      xp: since
        ? Object.entries(p.xpByDay).reduce((a, [d, x]) => (d >= since ? a + x : a), 0)
        : p.xp,
    }))
    .filter((r) => r.xp > 0)
    .sort((a, b) => b.xp - a.xp || a.user.localeCompare(b.user));
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || r.xp !== rows[i - 1]!.xp) rank = i + 1;
    return { ...r, rank };
  });
}
