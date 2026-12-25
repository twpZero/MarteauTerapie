import { useCallback } from 'react';
import { isSealedPayload } from '@/core';
import { keyringOf } from '@/modules/keyring';
import { taughtByWeek } from '@/modules/stats';
import {
  activeTrainer,
  coachingReaders,
  evaluates,
  localDay,
  managesTrainers,
  mondayOf,
  pick,
  trainersOf,
  type Text,
  type Trainer,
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
    active: !!activeTrainer(r.state, tenantId, trainer),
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
export const today = (now = new Date()): string => localDay(now.getTime());

export { mondayOf };

/** "★★★☆☆" */
export const starsText = (level: number, of = 5) => '★'.repeat(level) + '☆'.repeat(of - level);

/** Platform sessions a trainer taught per week since joining the programme. */
export function useSessionWeeks(trainer: Trainer) {
  const { tenantId } = useOrg();
  return useRuntimeState((r) =>
    taughtByWeek(r.state, tenantId, trainer.id, Date.parse(trainer.since), Date.now()),
  );
}
