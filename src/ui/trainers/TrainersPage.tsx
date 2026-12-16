import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { tenancyOf } from '@/modules/tenancy';
import {
  coachedBy,
  coachesOf,
  cyberTrainers,
  managesTrainers,
  recentWins,
  trainersDrafts as d,
  type Season,
  type Trainer,
  type TrainersTenant,
  type Win,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { TrainerCard } from './TrainerCard';
import { today, useProgramme, useText } from './useTrainers';

/** The trainer programme: the team, its season, its recent wins, and its settings. */
export function TrainersPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const programme = useProgramme();
  const manages = useRuntimeState((r) => managesTrainers(r.state, tenantId, userId));
  const reads = useRuntimeState((r) => coachedBy(r.state, tenantId, userId));
  const active = Object.values(programme.trainers)
    .filter((tr) => !tr.withdrawn)
    .sort((a, b) => a.id.localeCompare(b.id));

  return (
    <section className="stack">
      <h1>{t('trainers.title')}</h1>
      <p className="muted">{t('trainers.intro')}</p>
      {!programme.framework ? (
        manages ? (
          <Setup />
        ) : (
          <p>{t('trainers.notSetUp')}</p>
        )
      ) : (
        <>
          <p>
            <Link to="/trainers/framework">{t('trainers.framework')}</Link>
          </p>
          {manages &&
            programme.framework.id === cyberTrainers.id &&
            programme.framework.version !== cyberTrainers.version && (
              <Update current={programme.framework.version} />
            )}
          <h2>{t('trainers.team')}</h2>
          {active.length === 0 ? (
            <p className="muted">{t('trainers.noTrainers')}</p>
          ) : (
            <ul className="plain trainer-grid">
              {active.map((tr) => (
                <TrainerCard
                  key={tr.id}
                  programme={programme}
                  trainer={tr}
                  reads={reads.includes(tr.id)}
                />
              ))}
            </ul>
          )}
          <Seasons programme={programme} manages={manages} />
          <Wins trainers={active} reads={reads} programme={programme} />
          {manages && <Manage programme={programme} />}
        </>
      )}
    </section>
  );
}

function Setup() {
  const { t } = useI18n();
  const text = useText();
  const { tenantId, userId, dispatch } = useOrg();
  const action = useAction(() => dispatch(d.importFramework(userId, tenantId, cyberTrainers)));
  return (
    <div className="card stack">
      <h2>{text(cyberTrainers.title)}</h2>
      <p>{text(cyberTrainers.description)}</p>
      <button type="button" disabled={action.pending} onClick={() => void action.run()}>
        {t('trainers.useFramework')}
      </button>
      <ErrorText error={action.error} />
    </div>
  );
}

/** A newer built-in framework: badges keep their ids, so earned ones stay earned. */
function Update({ current }: { current: string }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const action = useAction(() => dispatch(d.importFramework(userId, tenantId, cyberTrainers)));
  return (
    <div className="card stack" role="note">
      <p>{t('trainers.updateAvailable', { current, version: cyberTrainers.version })}</p>
      <p>
        <button type="button" disabled={action.pending} onClick={() => void action.run()}>
          {t('trainers.updateFramework')}
        </button>
      </p>
      <ErrorText error={action.error} />
    </div>
  );
}

function Seasons({ programme, manages }: { programme: TrainersTenant; manages: boolean }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const coaches = useRuntimeState((r) =>
    Object.keys(programme.trainers).some((tr) => coachesOf(r.state, tenantId, tr).includes(userId)),
  );
  const seasons = Object.values(programme.seasons).sort((a, b) => b.start.localeCompare(a.start));
  return (
    <>
      <h2>{t('trainers.seasons')}</h2>
      <p className="muted">{t('trainers.seasonsHint')}</p>
      {seasons.length === 0 && <p className="muted">{t('trainers.noSeasons')}</p>}
      <ul className="plain">
        {seasons.map((s) => (
          <SeasonItem key={s.id} season={s} canUpdate={manages || coaches} />
        ))}
      </ul>
      {manages && <SeasonForm />}
    </>
  );
}

function SeasonItem({ season, canUpdate }: { season: Season; canUpdate: boolean }) {
  const { t, locale } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [value, setValue] = useState(String(season.progress));
  const action = useAction((v: number) => dispatch(d.progress(userId, tenantId, season.id, v)));
  const ratio = Math.min(1, season.progress / season.target);
  const fmt = (n: number) => n.toLocaleString(locale);
  return (
    <li className="card stack">
      <div className="row">
        <h3>{season.title}</h3>
        <span className="muted">
          {season.start} → {season.end}
        </span>
      </div>
      <p>{season.goal}</p>
      <p className="meter-cell">
        <span className="meter" aria-hidden="true">
          <span style={{ width: `${Math.round(ratio * 100)}%` }} />
        </span>
        <span>
          {t('trainers.seasonProgress', {
            value: fmt(season.progress),
            target: fmt(season.target),
            unit: season.unit,
          })}
        </span>
      </p>
      {canUpdate && (
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault();
            void action.run(Number(value));
          }}
        >
          <label>
            {t('trainers.seasonValue')}
            <input
              type="number"
              min={0}
              step="any"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <button type="submit" disabled={action.pending}>
            {t('trainers.update')}
          </button>
          <ErrorText error={action.error} />
        </form>
      )}
    </li>
  );
}

function SeasonForm() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [form, setForm] = useState({
    title: '',
    start: today(),
    end: today(),
    goal: '',
    target: '90',
    unit: '%',
  });
  const action = useAction(() =>
    dispatch(
      d.season(userId, tenantId, newId('season'), {
        ...form,
        title: form.title.trim(),
        goal: form.goal.trim(),
        target: Number(form.target),
      }),
    ),
  );
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await action.run()) setForm({ ...form, title: '', goal: '' });
  };
  return (
    <details className="card">
      <summary>{t('trainers.newSeason')}</summary>
      <form className="stack" onSubmit={(e) => void submit(e)}>
        <label>
          {t('trainers.seasonTitle')}
          <input required value={form.title} onChange={set('title')} />
        </label>
        <label>
          {t('trainers.seasonGoal')}
          <input required value={form.goal} onChange={set('goal')} />
        </label>
        <div className="inline">
          <label>
            {t('trainers.start')}
            <input type="date" required value={form.start} onChange={set('start')} />
          </label>
          <label>
            {t('trainers.end')}
            <input type="date" required value={form.end} onChange={set('end')} />
          </label>
          <label>
            {t('trainers.target')}
            <input
              type="number"
              min={0}
              step="any"
              required
              value={form.target}
              onChange={set('target')}
            />
          </label>
          <label>
            {t('trainers.unit')}
            <input value={form.unit} onChange={set('unit')} />
          </label>
        </div>
        <button type="submit" disabled={action.pending}>
          {t('trainers.addSeason')}
        </button>
        <ErrorText error={action.error} />
      </form>
    </details>
  );
}

function WinText({ win, programme }: { win: Win; programme: TrainersTenant }) {
  const { t } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const f = programme.framework;
  if (win.kind === 'badge') {
    const b = f?.badges.find((x) => x.id === win.id);
    return (
      <>
        {t('trainers.winBadge', {
          name: name(win.trainer),
          badge: `${win.id} · ${text(b?.title)}`,
        })}
      </>
    );
  }
  if (win.kind === 'achievement') {
    const a = f?.achievements.find((x) => x.id === win.id);
    return (
      <>
        {t('trainers.winAchievement', {
          name: name(win.trainer),
          achievement: text(a?.title) || win.id,
        })}
      </>
    );
  }
  return <>{t('trainers.winGrade', { name: name(win.trainer), grade: win.grade })}</>;
}

function Wins({
  trainers,
  reads,
  programme,
}: {
  trainers: Trainer[];
  reads: string[];
  programme: TrainersTenant;
}) {
  const { t, locale } = useI18n();
  const [since] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString());
  const wins = recentWins(trainers, since)
    // A grade shows only where the trainer shows their rank
    .filter(
      (w) =>
        w.kind !== 'grade' || reads.includes(w.trainer) || programme.trainers[w.trainer]?.showRank,
    )
    .slice(0, 20);
  return (
    <>
      <h2>{t('trainers.wins')}</h2>
      {wins.length === 0 ? (
        <p className="muted">{t('trainers.noWins')}</p>
      ) : (
        <ul className="plain">
          {wins.map((w) => (
            <li key={`${w.kind}-${w.trainer}-${w.at}-${'id' in w ? w.id : w.grade}`}>
              <time className="muted" dateTime={w.at}>
                {new Date(w.at).toLocaleDateString(locale)}
              </time>{' '}
              <WinText win={w} programme={programme} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CoachPicker({
  members,
  trainer,
  value,
  onChange,
}: {
  members: string[];
  trainer: string;
  value: string[];
  onChange: (coaches: string[]) => void;
}) {
  const { t } = useI18n();
  const name = useDisplayNames();
  return (
    <fieldset className="checks">
      <legend>{t('trainers.coaches')}</legend>
      {members
        .filter((m) => m !== trainer)
        .map((m) => (
          <label key={m}>
            <input
              type="checkbox"
              checked={value.includes(m)}
              onChange={(e) =>
                onChange(e.target.checked ? [...value, m] : value.filter((c) => c !== m))
              }
            />
            {name(m)}
          </label>
        ))}
    </fieldset>
  );
}

function Manage({ programme }: { programme: TrainersTenant }) {
  const { t } = useI18n();
  const text = useText();
  const name = useDisplayNames();
  const { tenantId, userId, dispatch } = useOrg();
  const members = useRuntimeState((r) =>
    Object.keys(tenancyOf(r.state).tenants[tenantId]?.members ?? {}).sort(),
  );
  const active = Object.values(programme.trainers).filter((tr) => !tr.withdrawn);
  const candidates = members.filter((m) => !active.some((tr) => tr.id === m));
  const [who, setWho] = useState('');
  const [coaches, setCoaches] = useState<string[]>([]);
  const enrol = useAction(() => dispatch(d.enrol(userId, tenantId, who, coaches)));
  const theme = useAction((id: string) => dispatch(d.settings(userId, tenantId, { theme: id })));
  const themes = programme.framework?.themes ?? [];

  return (
    <div className="card stack">
      <h2>{t('trainers.manage')}</h2>
      <label>
        {t('trainers.theme')}
        <select
          value={programme.settings.theme ?? themes[0]?.id ?? ''}
          onChange={(e) => void theme.run(e.target.value)}
        >
          {themes.map((th) => (
            <option key={th.id} value={th.id}>
              {text(th.title)} ({th.ranks.map((r) => text(r.name)).join(', ')})
            </option>
          ))}
        </select>
      </label>
      <ErrorText error={theme.error} />

      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void enrol.run().then((ok) => {
            if (ok) {
              setWho('');
              setCoaches([]);
            }
          });
        }}
      >
        <h3>{t('trainers.enrol')}</h3>
        <label>
          {t('trainers.member')}
          <select required value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">{t('trainers.pickMember')}</option>
            {candidates.map((m) => (
              <option key={m} value={m}>
                {name(m)}
              </option>
            ))}
          </select>
        </label>
        <CoachPicker members={members} trainer={who} value={coaches} onChange={setCoaches} />
        <button type="submit" disabled={!who || enrol.pending}>
          {t('trainers.enrolButton')}
        </button>
        <ErrorText error={enrol.error} />
      </form>

      {active.length > 0 && (
        <table className="table">
          <caption className="visually-hidden">{t('trainers.coachesTable')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('trainers.trainer')}</th>
              <th scope="col">{t('trainers.coaches')}</th>
              <th scope="col">
                <span className="visually-hidden">{t('trainers.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {active.map((tr) => (
              <TrainerRow key={tr.id} trainer={tr} members={members} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function TrainerRow({ trainer, members }: { trainer: Trainer; members: string[] }) {
  const { t } = useI18n();
  const name = useDisplayNames();
  const { tenantId, userId, dispatch } = useOrg();
  const [coaches, setCoaches] = useState(trainer.coaches);
  const save = useAction(() => dispatch(d.setCoaches(userId, tenantId, trainer.id, coaches)));
  const withdraw = useAction(() => dispatch(d.withdraw(userId, tenantId, trainer.id)));
  return (
    <tr>
      <th scope="row">{name(trainer.id)}</th>
      <td>
        <details>
          <summary>{trainer.coaches.map(name).join(', ') || t('trainers.noCoach')}</summary>
          <CoachPicker
            members={members}
            trainer={trainer.id}
            value={coaches}
            onChange={setCoaches}
          />
          <button type="button" disabled={save.pending} onClick={() => void save.run()}>
            {t('trainers.saveCoaches', { name: name(trainer.id) })}
          </button>
          <ErrorText error={save.error} />
        </details>
      </td>
      <td>
        <button
          type="button"
          className="secondary"
          disabled={withdraw.pending}
          onClick={() => void withdraw.run()}
        >
          {t('trainers.withdraw', { name: name(trainer.id) })}
        </button>
        <ErrorText error={withdraw.error} />
      </td>
    </tr>
  );
}
