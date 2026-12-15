import type { Requirement } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/** Human description of missing prerequisites. */
export function RequirementList({ missing }: { missing: Requirement[] }) {
  const { t } = useI18n();
  const names = useRuntimeState((r) => {
    const s = catalogOf(r.state);
    return (ref: string) =>
      s.courses[ref]?.title ??
      s.lessons[ref]?.title ??
      s.exercises[ref]?.title ??
      s.paths[ref]?.title ??
      ref;
  });
  if (missing.length === 0) return null;
  const items = missing.map((m) =>
    m.kind === 'completed'
      ? t('catalog.req.completed', { name: names(m.ref) })
      : m.min !== undefined
        ? t('catalog.req.level', { kind: m.kind, name: names(m.ref), min: m.min })
        : t('catalog.req.other', { kind: m.kind, name: names(m.ref) }),
  );
  return <p className="hint">{t('catalog.requires', { items: items.join(', ') })}</p>;
}
