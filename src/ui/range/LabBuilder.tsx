import { useEffect, useState, type FormEvent } from 'react';
import { catalogDrafts as c, type Lesson } from '@/modules/catalog';
import { labSpecFrom, type RangeConnector, type ScenarioSummary } from '@/modules/range';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { useRanges } from './RangesProvider';

/** Scenarios a range offers; undefined while loading. */
export function useScenarios(connector: RangeConnector | undefined) {
  // Kept with the connector it came from, so switching ranges never shows stale ones.
  const [result, setResult] = useState<{
    from: RangeConnector;
    scenarios: ScenarioSummary[];
    error: string | null;
  }>();
  useEffect(() => {
    if (!connector) return;
    let live = true;
    connector
      .listScenarios()
      .then((scenarios) => live && setResult({ from: connector, scenarios, error: null }))
      .catch((e: unknown) => {
        const error = e instanceof Error ? e.message : String(e);
        if (live) setResult({ from: connector, scenarios: [], error });
      });
    return () => {
      live = false;
    };
  }, [connector]);
  const current = result && result.from === connector ? result : undefined;
  return { scenarios: current?.scenarios, error: current?.error ?? null };
}

export function LabBuilder({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const ranges = useRanges(tenantId);
  const [rangeId, setRangeId] = useState(ranges[0]?.id ?? '');
  const connector = ranges.find((x) => x.id === rangeId);
  const { scenarios, error } = useScenarios(connector);
  const [scenarioId, setScenarioId] = useState('');
  const [title, setTitle] = useState('');
  const [passScore, setPassScore] = useState(100);
  const [timeLimit, setTimeLimit] = useState(30);
  const chosen = scenarios?.find((s) => s.id === scenarioId);

  const choose = (id: string) => {
    setScenarioId(id);
    const s = scenarios?.find((x) => x.id === id);
    if (!s) return;
    setTimeLimit(s.minutes);
    if (!title.trim() || scenarios?.some((x) => x.title === title)) setTitle(s.title);
  };

  const save = useAction(async () => {
    if (!connector) return;
    const scenario = await connector.getScenario(scenarioId);
    const spec = labSpecFrom(connector.id, scenario, { passScore: passScore / 100, timeLimit });
    await dispatch(
      c.createExercise(userId, tenantId, lesson.id, newId('ex'), {
        title: title.trim() || scenario.title,
        kind: 'lab',
        spec,
      }),
    );
    onDone();
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };

  return (
    <form className="card stack" onSubmit={submit} aria-label={t('lab.add')}>
      <label>
        {t('lab.range')}
        <select
          value={rangeId}
          onChange={(e) => {
            setRangeId(e.target.value);
            setScenarioId('');
          }}
        >
          {ranges.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('lab.scenario')}
        <select
          value={scenarioId}
          onChange={(e) => choose(e.target.value)}
          required
          aria-busy={!scenarios}
        >
          <option value="">{scenarios ? t('lab.pickScenario') : '…'}</option>
          {scenarios?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({t(`lab.level.${s.difficulty}`)}, {s.minutes} min)
            </option>
          ))}
        </select>
      </label>
      <ErrorText error={error} />
      {chosen && (
        <p className="hint">
          {chosen.summary} {chosen.tags.length > 0 && `· ${chosen.tags.join(', ')}`}
        </p>
      )}
      <label>
        {t('editor.exerciseTitle')}
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </label>
      <div className="inline">
        <label>
          {t('lab.passScore')}
          <input
            type="number"
            min={1}
            max={100}
            value={passScore}
            onChange={(e) => setPassScore(Number(e.target.value))}
          />
        </label>
        <label>
          {t('lab.timeLimit')}
          <input
            type="number"
            min={5}
            max={480}
            value={timeLimit}
            onChange={(e) => setTimeLimit(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="inline">
        <button type="submit" disabled={save.pending || !chosen}>
          {t('editor.saveExercise')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}
