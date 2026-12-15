import { useCallback } from 'react';
import { isSealedPayload } from '@/core';
import { keyringOf } from '@/modules/keyring';
import {
  coachingReaders,
  evaluates,
  managesTrainers,
  pick,
  trainersOf,
  type Text,
  type TrainersTenant,
} from '@/modules/trainers';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

export function useProgramme(): TrainersTenant {
  const { tenantId } = useOrg();
  return useRuntimeState((r) => trainersOf(r.state, tenantId));
}

/** Framework text in the interface language. */
export function useText(): (text: Text | undefined) => string {
  const { locale } = useI18n();
  return useCallback((text) => pick(text, locale), [locale]);
}

/** What the signed-in user may do about one trainer. */
export function useRights(trainer: string) {
  const { tenantId, userId } = useOrg();
  return useRuntimeState((r) => ({
    self: userId === trainer,
    reads: coachingReaders(r.state, tenantId, trainer).includes(userId),
    evaluates: evaluates(r.state, tenantId, userId, trainer),
    manages: managesTrainers(r.state, tenantId, userId),
  }));
}

/** A trainer's private records this device holds but cannot open yet. */
export function useLockedCoaching(trainer: string): number {
  const { tenantId } = useOrg();
  return useRuntimeState((r) => {
    const keys = keyringOf(r.state, tenantId).keys;
    return r.log().filter((e) => {
      if (e.status !== 'sealed' || e.event.context.tenant !== tenantId) return false;
      const p = e.event.payload;
      const key = isSealedPayload(p) ? keys[p.sealed.keyId] : undefined;
      return key?.purpose === 'coaching' && key.member === trainer;
    }).length;
  });
}

/** Today, as YYYY-MM-DD in local time. */
export function today(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** Monday of the week of `day` (YYYY-MM-DD). */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** "★★★☆☆" */
export const starsText = (level: number, of = 5) => '★'.repeat(level) + '☆'.repeat(of - level);
