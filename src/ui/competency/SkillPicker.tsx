import { useId, useState } from 'react';
import { contentCoverage, levelInfo, type Competency } from '@/modules/competency';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { useFramework, useLocalized } from './common';
import { AreaSelect, useAreas, useKindOf } from './areas';

const PAGE = 20;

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
  const coverage = useReaderState((r) => contentCoverage(r.state, tenantId));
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

  const { skillsOf } = useAreas();
  const kindOf = useKindOf();

  const words = query.trim().toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const browsing = words.length > 0 || !!area || gapsOnly;
  const results = (() => {
    if (!browsing) return [];
    const pool = skillsOf(area);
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
      courses.length ? t('gaps.upTo', { level: content?.reach ?? 0, levels: c.levels }) : undefined,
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
        <AreaSelect
          label={t('picker.area')}
          value={area}
          onChange={(next) => {
            setArea(next);
            setShown(PAGE);
          }}
        />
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
