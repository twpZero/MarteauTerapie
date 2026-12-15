import type { Requirement, RequirementExpr } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { tenantOf as competenciesOf } from '@/modules/competency';
import { tenantRecognition } from '@/modules/recognition';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

export interface RefOption {
  ref: string;
  label: string;
  /** Highest sensible minimum (levels of a competency) */
  max?: number;
  /** Named steps, for level tracks */
  steps?: string[];
}

export interface KindSpec {
  kind: string;
  label: string;
  options: RefOption[];
  /** Counters have no ref, only a minimum */
  counter?: boolean;
  /** Whether a minimum applies */
  min: boolean;
}

export const COUNTERS = [
  'courses',
  'lessons',
  'paths',
  'competencies',
  'badges',
  'reviewsFromPeers',
  'reviewsFromLearners',
  'reviewsFromTeachers',
  'rating',
  'xp',
  'streak',
  'objectives',
  'labs',
] as const;

const byLabel = (a: RefOption, b: RefOption) => a.label.localeCompare(b.label);

/** Everything a requirement can point at in the active organisation, by kind. */
export function useRequirementKinds(): KindSpec[] {
  const { t } = useI18n();
  const { tenantId } = useOrg();
  return useRuntimeState((r) => {
    const cat = catalogOf(r.state);
    const skills = competenciesOf(r.state, tenantId).competencies;
    const rec = tenantRecognition(r.state, tenantId);
    const courses = Object.values(cat.courses).filter((c) => c.tenant === tenantId && !c.archived);
    const completed: RefOption[] = [
      ...Object.values(cat.paths)
        .filter((p) => p.tenant === tenantId && !p.archived)
        .map((p) => ({ ref: p.id, label: p.title })),
      ...courses.map((c) => ({ ref: c.id, label: c.title })),
      ...courses.flatMap((c) =>
        c.lessons.flatMap((id) => {
          const l = cat.lessons[id];
          return l ? [{ ref: l.id, label: `${c.title} › ${l.title}` }] : [];
        }),
      ),
    ];
    return [
      { kind: 'completed', label: t('req.kind.completed'), min: false, options: completed },
      {
        kind: 'competency',
        label: t('req.kind.competency'),
        min: true,
        options: Object.values(skills)
          .filter((c) => !c.archived)
          .map((c) => ({ ref: c.id, label: c.name, max: c.levels }))
          .sort(byLabel),
      },
      {
        kind: 'badge',
        label: t('req.kind.badge'),
        min: false,
        options: Object.values(rec.badges)
          .filter((b) => !b.archived)
          .map((b) => ({ ref: b.id, label: `${b.icon} ${b.name}` }))
          .sort(byLabel),
      },
      {
        kind: 'level',
        label: t('req.kind.level'),
        min: true,
        options: Object.values(rec.tracks)
          .filter((x) => !x.archived)
          .map((x) => ({
            ref: x.id,
            label: x.name,
            max: x.steps.length,
            steps: x.steps.map((s) => s.name),
          }))
          .sort(byLabel),
      },
      {
        kind: 'milestone',
        label: t('req.kind.milestone'),
        min: false,
        options: Object.values(rec.milestones)
          .map((m) => ({ ref: m.id, label: m.name }))
          .sort(byLabel),
      },
      ...COUNTERS.map((kind) => ({
        kind,
        label: t(`req.count.${kind}`),
        min: true,
        counter: true,
        options: [],
      })),
    ];
  });
}

/** Plain-language text for one requirement ("level 2 in “Reconnaissance”"). */
export function useDescribe(): (req: Requirement) => string {
  const { t } = useI18n();
  const kinds = useRequirementKinds();
  return (req) => {
    const spec = kinds.find((k) => k.kind === req.kind);
    const option = spec?.options.find((o) => o.ref === req.ref);
    const name = option?.label ?? req.ref;
    const min = req.min ?? 1;
    if (spec?.counter) return t(`req.d.${req.kind as (typeof COUNTERS)[number]}`, { min });
    switch (req.kind) {
      case 'completed':
      case 'badge':
      case 'milestone':
        return t(`req.d.${req.kind}`, { name });
      case 'competency':
        return t('req.d.competency', { name, min });
      case 'level':
        return t('req.d.level', { name, step: option?.steps?.[min - 1] ?? String(min) });
      default:
        return t('req.d.other', { kind: req.kind, name });
    }
  };
}

/** Whole expression as a sentence, for summaries and the unlock map. */
export function useDescribeExpr(): (expr: RequirementExpr) => string {
  const { t } = useI18n();
  const describe = useDescribe();
  const text = (e: RequirementExpr): string => {
    if ('kind' in e) return describe(e);
    const list = (items: RequirementExpr[], key: MessageKey) =>
      items.length === 1 ? text(items[0]!) : `${t(key)} (${items.map(text).join('; ')})`;
    if ('all' in e) return list(e.all, 'req.all');
    if ('any' in e) return list(e.any, 'req.any');
    if ('not' in e) return t('req.not', { item: text(e.not) });
    return `${t('req.atLeast', { n: e.atLeast })} (${e.of.map(text).join('; ')})`;
  };
  return text;
}
