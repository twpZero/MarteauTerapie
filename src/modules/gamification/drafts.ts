import type { EventDraft, ObjectRef } from '@/core';
import type { Avatar, GameSettings, ShopItem } from './types';

const draft = (
  type: string,
  actor: string,
  tenant: string,
  object: ObjectRef,
  payload?: unknown,
): EventDraft => ({
  type,
  actor,
  object,
  context: { tenant, scope: { kind: 'tenant' } },
  ...(payload !== undefined ? { payload } : {}),
});
const item = (id: string) => ({ kind: 'shopItem', id });
const user = (id: string) => ({ kind: 'user', id });

export type ItemInput = Omit<ShopItem, 'id' | 'available' | 'description'> & {
  description?: string;
  available?: boolean;
};

export const gameDrafts = {
  saveSettings: (actor: string, tenant: string, settings: GameSettings) =>
    draft('gamification.settings.saved', actor, tenant, { kind: 'tenant', id: tenant }, settings),
  saveItem: (actor: string, tenant: string, id: string, input: ItemInput) =>
    draft('gamification.item.saved', actor, tenant, item(id), input),
  buy: (actor: string, tenant: string, id: string, price: number) =>
    draft('gamification.item.purchased', actor, tenant, item(id), { price }),
  wear: (actor: string, tenant: string, avatar: Avatar) =>
    draft('gamification.avatar.saved', actor, tenant, user(actor), avatar),
  setHidden: (actor: string, tenant: string, hidden: boolean) =>
    draft('gamification.profile.updated', actor, tenant, user(actor), { hidden }),
  grantCoins: (actor: string, tenant: string, to: string, coins: number, note?: string) =>
    draft('gamification.coins.granted', actor, tenant, user(to), {
      user: to,
      coins,
      ...(note ? { note } : {}),
    }),
};

/** A ready-made shop: premium avatar parts and a streak freeze. */
export const STARTER_ITEMS: (ItemInput & { id: string })[] = [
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
