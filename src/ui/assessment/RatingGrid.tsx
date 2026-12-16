import { useRef, useState, type KeyboardEvent } from 'react';
import {
  assessmentDrafts as a,
  assessmentOf,
  RATINGS,
  type RatingValue,
} from '@/modules/assessment';
import type { LiveSession } from '@/modules/classroom';
import type { Competency, DimensionValue } from '@/modules/competency';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useRatingLabel } from './ratingLabel';

type Draft = Record<string, Record<string, RatingValue>>;
type Group = { aptitude?: DimensionValue; competencies: Competency[] };

const KEYS: Record<string, RatingValue> = { '0': 0, '1': 1, '2': 2, '3': 3, '4': 4 };

/**
 * The whole group at once: items as rows, learners as columns. Keys 1 to 4 rate the
 * focused cell, 0 clears it, arrows move; one select per row rates everyone on that item.
 */
export function RatingGrid({
  session,
  learners,
  groups,
}: {
  session: LiveSession;
  learners: string[];
  groups: Group[];
}) {
  const { t, tn, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const loc = useLocalized();
  const label = useRatingLabel();
  const current = useRuntimeState((r) => assessmentOf(r.state, tenantId).ratings[session.id]);
  const saved = (learner: string, item: string): RatingValue =>
    current?.[learner]?.[item]?.rating ?? 0;
  const [draft, setDraft] = useState<Draft>({});
  const [done, setDone] = useState(false);
  const [active, setActive] = useState({ row: 0, col: 0 });
  const cells = useRef(new Map<string, HTMLButtonElement>());

  const sorted = groups.map((g) => ({
    ...g,
    competencies: [...g.competencies].sort((x, y) =>
      loc.name(x).localeCompare(loc.name(y), locale),
    ),
  }));
  const rows = sorted.flatMap((g) => g.competencies);
  const value = (learner: string, item: string) => draft[learner]?.[item] ?? saved(learner, item);
  const set = (changes: [string, string, RatingValue][]) => {
    setDone(false);
    setDraft((d) => {
      const next = { ...d };
      for (const [learner, item, v] of changes) next[learner] = { ...next[learner], [item]: v };
      return next;
    });
  };
  const changes = learners
    .map((learner) => ({
      learner,
      ratings: Object.fromEntries(
        Object.entries(draft[learner] ?? {}).filter(([item, v]) => v !== saved(learner, item)),
      ),
    }))
    .filter((c) => Object.keys(c.ratings).length > 0);
  const pending = changes.reduce((n, c) => n + Object.keys(c.ratings).length, 0);

  const save = useAction(async () => {
    for (const c of changes) await dispatch(a.rate(userId, tenantId, session.id, c));
    setDraft({});
    setDone(true);
  });

  const move = (row: number, col: number) => {
    const r = Math.max(0, Math.min(rows.length - 1, row));
    const c = Math.max(0, Math.min(learners.length - 1, col));
    setActive({ row: r, col: c });
    cells.current.get(`${r}:${c}`)?.focus();
  };
  const onKey = (e: KeyboardEvent, row: number, col: number) => {
    const item = rows[row]!.id;
    const learner = learners[col]!;
    const rating = e.key === 'Delete' || e.key === 'Backspace' ? 0 : KEYS[e.key];
    const moves: Record<string, [number, number]> = {
      ArrowUp: [row - 1, col],
      ArrowDown: [row + 1, col],
      ArrowLeft: [row, col - 1],
      ArrowRight: [row, col + 1],
      Home: [row, 0],
      End: [row, learners.length - 1],
    };
    if (rating !== undefined) set([[learner, item, rating]]);
    else if (moves[e.key]) move(...moves[e.key]!);
    else return;
    e.preventDefault();
  };

  let index = 0;
  return (
    <div className="stack">
      <p className="hint" id="grid-help">
        {t('grid.help')}
      </p>
      <div className="grid-scroll">
        <table className="rating-grid" aria-describedby="grid-help">
          <caption className="sr-only">{t('grid.caption', { session: session.title })}</caption>
          <thead>
            <tr>
              <th scope="col">{t('grid.item')}</th>
              {learners.map((u) => (
                <th key={u} scope="col">
                  {name(u)}
                </th>
              ))}
              <th scope="col">{t('grid.everyone')}</th>
            </tr>
          </thead>
          {sorted.map((g) => (
            <tbody key={g.aptitude?.id ?? 'other'}>
              <tr>
                <th scope="colgroup" colSpan={learners.length + 2} className="grid-group">
                  {g.aptitude ? loc.label(g.aptitude) : t('aptitudes.other')}{' '}
                  <span className="muted">· {tn('grid.items', g.competencies.length)}</span>
                </th>
              </tr>
              {g.competencies.map((c) => {
                const row = index++;
                const item = loc.name(c);
                return (
                  <tr key={c.id}>
                    <th scope="row">{item}</th>
                    {learners.map((u, col) => {
                      const v = value(u, c.id);
                      const focusable = active.row === row && active.col === col;
                      return (
                        <td key={u}>
                          <button
                            type="button"
                            ref={(el) => {
                              if (el) cells.current.set(`${row}:${col}`, el);
                              else cells.current.delete(`${row}:${col}`);
                            }}
                            className={`rating-cell r${v}${v !== saved(u, c.id) ? ' changed' : ''}`}
                            tabIndex={focusable ? 0 : -1}
                            aria-label={t('grid.cell', { item, name: name(u), rating: label(v) })}
                            onFocus={() => setActive({ row, col })}
                            onClick={() => set([[u, c.id, ((v + 1) % 5) as RatingValue]])}
                            onKeyDown={(e) => onKey(e, row, col)}
                          >
                            {v > 0 ? v : '·'}
                          </button>
                        </td>
                      );
                    })}
                    <td>
                      <select
                        value=""
                        aria-label={t('grid.rateEveryone', { item })}
                        onChange={(e) => {
                          const v = Number(e.target.value) as RatingValue;
                          set(learners.map((u) => [u, c.id, v]));
                        }}
                      >
                        <option value="">—</option>
                        {RATINGS.map((n) => (
                          <option key={n} value={n}>
                            {n} · {label(n)}
                          </option>
                        ))}
                        <option value={0}>{t('grid.clear')}</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      <p className="inline">
        <button
          type="button"
          disabled={pending === 0 || save.pending}
          onClick={() => void save.run()}
        >
          {pending > 0 ? tn('grid.save', pending) : t('aptitudes.save')}
        </button>
        {pending > 0 && (
          <button type="button" className="secondary" onClick={() => setDraft({})}>
            {t('grid.discard')}
          </button>
        )}
        {done && pending === 0 && <span role="status">{t('aptitudes.saved')}</span>}
      </p>
      <ErrorText error={save.error} />
    </div>
  );
}
