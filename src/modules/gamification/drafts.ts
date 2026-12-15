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
