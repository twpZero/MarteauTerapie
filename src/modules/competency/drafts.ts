import type { EventDraft, ObjectRef } from '@/core';
import { alignmentId } from './state';
import type {
  CompetencyInput,
  DimensionInput,
  FrameworkBundle,
  MappingInput,
  ValueInput,
} from './types';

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

const strip = <T extends { id: string }>({ id: _id, ...rest }: T) => rest;
const ref = (kind: string, id: string) => ({ kind, id });

export const competencyDrafts = {
  /** The job profile the actor aims for; none clears it. */
  setTarget: (actor: string, tenant: string, profile?: string) =>
    draft('competency.target.set', actor, tenant, ref('user', actor), profile ? { profile } : {}),
  importFramework: (actor: string, tenant: string, bundle: FrameworkBundle) =>
    draft(
      'competency.framework.imported',
      actor,
      tenant,
      ref('framework', bundle.id),
      strip(bundle),
    ),
  saveDimension: (actor: string, tenant: string, d: DimensionInput) =>
    draft('competency.dimension.saved', actor, tenant, ref('dimension', d.id), strip(d)),
  removeDimension: (actor: string, tenant: string, id: string) =>
    draft('competency.dimension.removed', actor, tenant, ref('dimension', id)),
  saveValue: (actor: string, tenant: string, v: ValueInput) =>
    draft('competency.value.saved', actor, tenant, ref('value', v.id), strip(v)),
  removeValue: (actor: string, tenant: string, id: string) =>
    draft('competency.value.removed', actor, tenant, ref('value', id)),
  save: (actor: string, tenant: string, c: CompetencyInput) =>
    draft('competency.definition.saved', actor, tenant, ref('competency', c.id), strip(c)),
  archive: (actor: string, tenant: string, id: string) =>
    draft('competency.definition.archived', actor, tenant, ref('competency', id)),
  restore: (actor: string, tenant: string, id: string) =>
    draft('competency.definition.restored', actor, tenant, ref('competency', id)),
  saveMapping: (actor: string, tenant: string, m: MappingInput) =>
    draft('competency.mapping.saved', actor, tenant, ref('mapping', m.id), strip(m)),
  removeMapping: (actor: string, tenant: string, id: string) =>
    draft('competency.mapping.removed', actor, tenant, ref('mapping', id)),
  align: (
    actor: string,
    tenant: string,
    target: ObjectRef,
    competency: string,
    grant: { level: number; points: number },
  ) =>
    draft(
      'competency.alignment.saved',
      actor,
      tenant,
      ref('alignment', alignmentId(target, competency)),
      { target, competency, ...grant },
    ),
  unalign: (actor: string, tenant: string, target: ObjectRef, competency: string) =>
    draft(
      'competency.alignment.removed',
      actor,
      tenant,
      ref('alignment', alignmentId(target, competency)),
    ),
  grant: (
    actor: string,
    tenant: string,
    competency: string,
    user: string,
    grant: { level?: number; points?: number; note?: string },
  ) =>
    draft('competency.granted', actor, tenant, ref('competency', competency), { user, ...grant }),
  revoke: (actor: string, tenant: string, competency: string, user: string, note?: string) =>
    draft('competency.revoked', actor, tenant, ref('competency', competency), {
      user,
      ...(note ? { note } : {}),
    }),
};
