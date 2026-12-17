import { useId, useState } from 'react';
import {
  APTITUDE_DIMENSION,
  contentCoverage,
  levelInfo,
  type Competency,
  type DimensionValue,
} from '@/modules/competency';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useFramework, useLocalized } from './common';
import { itemsOf, valuesUnder } from './forge/branches';

const PAGE = 20;
/** Ways to browse, in the order the menu lists them; NICE borrows ECSF items. */
const AREAS = [
  { dimension: 'ecsf', crosswalk: false },
  { dimension: APTITUDE_DIMENSION, crosswalk: false },
  { dimension: 'nice', crosswalk: true },
] as const;

/**
 * Finds a skill to add: by words in its name, description or areas, or by browsing a job
 * profile, an aptitude or a NICE work role. Each result says what already teaches it and,
 * given learners, how many of them started it, so gaps stand out while choosing.
 */
export function SkillPicker({
  chosen,
  onPick,
  learners = [],
  searchLabel,
}: {
  /** Already chosen: left out of the results */
  chosen: string[];
  onPick: (id: string) => void;
  /** Learners the content is for, to show how many started each skill */
  learners?: string[];
  searchLabel: string;
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const framework = useFramework();
  const loc = useLocalized();
  const id = useId();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [gapsOnly, setGapsOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const coverage = useRuntimeState((r) => contentCoverage(r.state, tenantId));
  const started = useRuntimeState((r) => {
    const out = new Map<string, number>();
    if (learners.length === 0) return out;
    for (const c of Object.values(framework.competencies)) {
      if (c.archived) continue;
      const n = learners.filter((u) => levelInfo(r.state, tenantId, u, c.id).level > 0).length;
      out.set(c.id, n);
    }
    return out;
  });

  const areas = AREAS.flatMap(({ dimension, crosswalk }) => {
    const dim = framework.dimensions[dimension];
    if (!dim) return [];
    const values = Object.values(framework.values).filter((v) => v.dimension === dimension);
    const sorted = (list: DimensionValue[]) =>
      [...list].sort((a, b) => loc.label(a).localeCompare(loc.label(b), locale));
    const options = sorted(values.filter((v) => !v.parent)).flatMap((top) => [
      { value: top, depth: 0 },
      ...sorted(values.filter((v) => v.parent === top.id)).map((v) => ({ value: v, depth: 1 })),
    ]);
    return [{ dimension: dim, crosswalk, options }];
  });
  const crosswalk = areas.some((a) => a.crosswalk && a.options.some((o) => o.value.id === area));

  const words = query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const browsing = words.length > 0 || !!area || gapsOnly;
  const results = (() => {
    if (!browsing) return [];
    const pool = area
      ? itemsOf(framework, valuesUnder(framework, area), { crosswalk })
      : Object.values(framework.competencies).filter((c) => !c.archived);
    const text = (c: Competency) =>
      [loc.name(c), loc.describe(c), ...c.tags.map((tag) => loc.label(framework.values[tag]))]
        .join(' ')
        .toLocaleLowerCase(locale);
    const byName = (c: Competency) => {
      const name = loc.name(c).toLocaleLowerCase(locale);
      return words.length > 0 && words.every((w) => name.includes(w)) ? 0 : 1;
    };
    return pool
      .filter((c) => !chosen.includes(c.id))
      .filter((c) => !gapsOnly || !coverage.get(c.id)?.courses.length)
      .filter((c) => {
        if (words.length === 0) return true;
        const all = text(c);
        return words.every((w) => all.includes(w));
      })
      .sort((a, b) => byName(a) - byName(b) || loc.name(a).localeCompare(loc.name(b), locale));
  })();

  const kindOf = (c: Competency) =>
    c.tags.map((tag) => framework.values[tag]).find((v) => v?.dimension === APTITUDE_DIMENSION);
  const taught = (c: Competency) => {
    const content = coverage.get(c.id);
    const courses = content?.courses ?? [];
    const parts = [
      courses.length
        ? `${tn('picker.courses', courses.length)}: ${courses
            .slice(0, 2)
            .map((x) => x.title)
            .join(', ')}${courses.length > 2 ? '…' : ''}`
        : undefined,
      content?.paths.length ? tn('picker.paths', content.paths.length) : undefined,
      content?.sessions ? tn('picker.sessions', content.sessions) : undefined,
    ].filter(Boolean);
    return { gap: courses.length === 0, text: parts.join(' · ') };
  };

  return (
    <div className="stack skill-picker">
      <div className="inline">
        <label>
          {searchLabel}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
          />
        </label>
        <label>
          {t('picker.area')}
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setShown(PAGE);
            }}
          >
            <option value="">{t('picker.allAreas')}</option>
            {areas.map((a) => (
              <optgroup key={a.dimension.id} label={loc.name(a.dimension)}>
                {a.options.map(({ value, depth }) => (
                  <option key={value.id} value={value.id}>
                    {depth ? '— ' : ''}
                    {loc.label(value)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={gapsOnly}
            onChange={(e) => {
              setGapsOnly(e.target.checked);
              setShown(PAGE);
            }}
          />
          {t('picker.gapsOnly')}
        </label>
      </div>
      <p className="hint" role="status" id={`${id}-count`}>
        {!browsing
          ? t('picker.start')
          : results.length === 0
            ? t('focus.noMatch')
            : tn('picker.found', results.length)}
      </p>
      {results.length > 0 && (
        <ul className="plain skill-results" aria-describedby={`${id}-count`}>
          {results.slice(0, shown).map((c) => {
            const { gap, text } = taught(c);
            const kind = kindOf(c);
            const count = started.get(c.id);
            return (
              <li key={c.id}>
                <div>
                  <strong>{loc.name(c)}</strong>
                  {kind && <span className="muted"> · {loc.label(kind)}</span>}
                  <br />
                  <span className="hint">
                    {gap && <span className="tag tag--warn">{t('picker.noCourse')}</span>} {text}
                    {count !== undefined &&
                      ` · ${t('picker.started', { count, total: learners.length })}`}
                  </span>
                </div>
                <button
                  type="button"
                  className="secondary"
                  aria-label={t('focus.add', { item: loc.name(c) })}
                  onClick={() => onPick(c.id)}
                >
                  {t('align.add')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {results.length > shown && (
        <p>
          <button type="button" className="secondary" onClick={() => setShown(shown + PAGE)}>
            {t('picker.more', { count: Math.min(PAGE, results.length - shown) })}
          </button>
        </p>
      )}
    </div>
  );
}
