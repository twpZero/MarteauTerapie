import type { EventDraft, ObjectRef, RequirementExpr } from '@/core';
import type { Audience, LevelStep, RuleGrant } from './types';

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
const ref = (kind: string, id: string) => ({ kind, id });

export interface BadgeInput {
  name: string;
  description?: string;
  icon: string;
  color: string;
  audience: Audience;
  criteria?: RequirementExpr | null;
}
export interface TrackInput {
  name: string;
  description?: string;
  audience: Audience;
  steps: LevelStep[];
}
export interface RuleInput {
  description: string;
  enabled?: boolean;
  trigger: string;
  object?: string;
  grants: RuleGrant[];
}

export const recognitionDrafts = {
  saveBadge: (actor: string, tenant: string, id: string, badge: BadgeInput) =>
    draft('recognition.badge.saved', actor, tenant, ref('badge', id), badge),
  archiveBadge: (actor: string, tenant: string, id: string) =>
    draft('recognition.badge.archived', actor, tenant, ref('badge', id)),
  restoreBadge: (actor: string, tenant: string, id: string) =>
    draft('recognition.badge.restored', actor, tenant, ref('badge', id)),
  award: (actor: string, tenant: string, badge: string, user: string, note?: string) =>
    draft('recognition.badge.awarded', actor, tenant, ref('badge', badge), {
      user,
      ...(note ? { note } : {}),
    }),
  revoke: (actor: string, tenant: string, badge: string, user: string, note?: string) =>
    draft('recognition.badge.revoked', actor, tenant, ref('badge', badge), {
      user,
      ...(note ? { note } : {}),
    }),
  saveTrack: (actor: string, tenant: string, id: string, track: TrackInput) =>
    draft('recognition.track.saved', actor, tenant, ref('track', id), track),
  archiveTrack: (actor: string, tenant: string, id: string) =>
    draft('recognition.track.archived', actor, tenant, ref('track', id)),
  restoreTrack: (actor: string, tenant: string, id: string) =>
    draft('recognition.track.restored', actor, tenant, ref('track', id)),
  saveMilestone: (
    actor: string,
    tenant: string,
    id: string,
    m: { name: string; description?: string; requires: RequirementExpr },
  ) => draft('recognition.milestone.saved', actor, tenant, ref('milestone', id), m),
  removeMilestone: (actor: string, tenant: string, id: string) =>
    draft('recognition.milestone.removed', actor, tenant, ref('milestone', id)),
  saveRule: (actor: string, tenant: string, id: string, rule: RuleInput) =>
    draft('recognition.rule.saved', actor, tenant, ref('rule', id), rule),
  removeRule: (actor: string, tenant: string, id: string) =>
    draft('recognition.rule.removed', actor, tenant, ref('rule', id)),
};
