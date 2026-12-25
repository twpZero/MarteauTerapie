import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { canSeeCourse, catalogOf } from '@/modules/catalog';
import {
  labProgressOf,
  labScore,
  rangeDrafts as r,
  rangesOf,
  type LabSpec,
  type RangeConfig,
  type RangeConnector,
} from '@/modules/range';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';
import { useScenarios } from './LabBuilder';
import { useConnect, useRanges } from './RangesProvider';

export function LabsPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const ranges = useRanges(tenantId);
  const manages = useRuntimeState((x) => can(x.state, tenantId, userId, 'range.manage'));
  return (
    <div className="stack">
      <h1>{t('labs.title')}</h1>
      <p className="muted">{t('labs.intro')}</p>
      <MyLabs />
      <section className="stack" aria-labelledby="scenarios-title">
        <h2 id="scenarios-title">{t('labs.scenarios')}</h2>
        <p className="hint">{t('labs.scenariosHint')}</p>
        {ranges.map((range) => (
          <Scenarios key={range.id} range={range} />
        ))}
      </section>
      {manages && <ManageRanges />}
    </div>
  );
}

function MyLabs() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const rows = useReaderState((x) => {
    const cat = catalogOf(x.state);
    return Object.values(cat.exercises)
      .filter((e) => e.tenant === tenantId && e.kind === 'lab')
      .flatMap((e) => {
        const lesson = cat.lessons[e.lesson];
        const course = lesson && cat.courses[lesson.course];
        if (!lesson || !course || !canSeeCourse(x.state, tenantId, userId, course.id)) return [];
        const spec = e.spec as LabSpec;
        const progress = labProgressOf(x.state, tenantId, userId, e.id);
        return [
          {
            exercise: e,
            lesson,
            course,
            met: Object.keys(progress.passed).length,
            total: spec.objectives.length,
            score: labScore(spec, progress),
            started: progress.labs > 0,
            passed: !!progress.passedAt,
          },
        ];
      })
      .sort((a, b) => a.course.title.localeCompare(b.course.title));
  });
  return (
    <section className="stack" aria-labelledby="my-labs-title">
      <h2 id="my-labs-title">{t('labs.mine')}</h2>
      {rows.length === 0 ? (
        <p className="muted">{t('labs.none')}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('labs.lab')}</th>
              <th scope="col">{t('labs.course')}</th>
              <th scope="col">{t('lab.objectives')}</th>
              <th scope="col">{t('labs.status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.exercise.id}>
                <td>
                  <Link to={`/courses/${row.course.id}/lessons/${row.lesson.id}`}>
                    {row.exercise.title}
                  </Link>
                </td>
                <td>{row.course.title}</td>
                <td>
                  {t('labs.met', { met: row.met, total: row.total })} ·{' '}
                  {t('lab.score', { earned: row.score.earned, total: row.score.total })}
                </td>
                <td>
                  {row.passed
                    ? t('exercise.passed')
                    : row.started
                      ? t('labs.inProgress')
                      : t('labs.notStarted')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Scenarios({ range }: { range: RangeConnector }) {
  const { t } = useI18n();
  const { scenarios, error } = useScenarios(range);
  return (
    <div className="stack">
      <h3>{range.name}</h3>
      <ErrorText error={error} />
      {!scenarios && <p aria-busy="true">…</p>}
      <ul className="plain scenarios">
        {scenarios?.map((s) => (
          <li key={s.id} className="card stack">
            <div className="row">
              <strong>{s.title}</strong>
              <span className="tag">{t(`lab.level.${s.difficulty}`)}</span>
            </div>
            <p>{s.summary}</p>
            <p className="hint">
              {t('labs.minutes', { minutes: s.minutes })}
              {s.tags.length > 0 && ` · ${s.tags.join(', ')}`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ManageRanges() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const configs = useRuntimeState((x) => rangesOf(x.state, tenantId));
  const connect = useConnect();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [tested, setTested] = useState<Record<string, string>>({});
  const save = useAction(async () => {
    await dispatch(r.saveConnector(userId, tenantId, newId('range'), { name, url }));
    setName('');
    setUrl('https://');
  });
  const toggle = useAction((c: RangeConfig) =>
    dispatch(r.saveConnector(userId, tenantId, c.id, { ...c, enabled: !c.enabled })),
  );
  const test = async (c: RangeConfig) => {
    setTested((x) => ({ ...x, [c.id]: '…' }));
    try {
      const list = await connect(c).listScenarios();
      setTested((x) => ({ ...x, [c.id]: t('labs.testOk', { count: list.length }) }));
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setTested((x) => ({ ...x, [c.id]: t('labs.testFailed', { message }) }));
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <section className="stack" aria-labelledby="ranges-title">
      <h2 id="ranges-title">{t('labs.ranges')}</h2>
      <p className="hint">{t('labs.rangesHint')}</p>
      {configs.length > 0 && (
        <ul className="plain stack">
          {configs.map((c) => (
            <li key={c.id} className="card row">
              <span>
                <strong>{c.name}</strong> <span className="muted">{c.url}</span>{' '}
                {!c.enabled && <span className="tag">{t('labs.off')}</span>}
              </span>
              <span className="inline">
                {tested[c.id] && <span role="status">{tested[c.id]}</span>}
                <button type="button" className="secondary" onClick={() => void test(c)}>
                  {t('labs.test')}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void toggle.run(c)}
                  disabled={toggle.pending}
                >
                  {c.enabled ? t('labs.disable') : t('labs.enable')}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={toggle.error} />
      <form className="card stack" onSubmit={submit} aria-label={t('labs.connect')}>
        <label>
          {t('labs.rangeName')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <label>
          {t('labs.rangeUrl')}
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            pattern="https://.+"
          />
        </label>
        <div className="inline">
          <button type="submit" disabled={save.pending}>
            {t('labs.connect')}
          </button>
        </div>
        <ErrorText error={save.error} />
      </form>
    </section>
  );
}
