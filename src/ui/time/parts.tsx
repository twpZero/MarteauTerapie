import { useState, type FormEvent } from 'react';
import { hasStats, learnersInScope, statsScope } from '@/modules/stats';
import { can } from '@/modules/tenancy';
import {
  timekeepingDrafts as d,
  timekeepingOf,
  type Period,
  type ProviderSettings,
} from '@/modules/timekeeping';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { isDay, presets, today } from './period';

/** What the signed-in user may do with learning time. */
export function useTimeRights(learner?: string) {
  const { tenantId, userId } = useOrg();
  return useRuntimeState((r) => {
    const scope = statsScope(r.state, tenantId, userId);
    const self = learner === undefined || learner === userId;
    return {
      /** Sees other people's time. */
      team: hasStats(scope),
      /** May see this learner's time. */
      sees: self || (!!learner && learnersInScope(r.state, tenantId, scope).includes(learner)),
      certifies: can(r.state, tenantId, userId, 'time.certify'),
      /** Checks certificates and sends them to be signed. */
      requests: can(r.state, tenantId, userId, 'sessions.manage'),
      self,
    };
  });
}

export function PeriodPicker({
  period,
  onChange,
}: {
  period: Required<Period>;
  onChange: (p: Period) => void;
}) {
  const { t } = useI18n();
  const quick = presets(today());
  return (
    <fieldset className="period">
      <legend>{t('time.period')}</legend>
      <label>
        {t('time.from')}
        <input
          type="date"
          value={period.from}
          max={period.to}
          onChange={(e) => isDay(e.target.value) && onChange({ from: e.target.value })}
        />
      </label>
      <label>
        {t('time.to')}
        <input
          type="date"
          value={period.to}
          min={period.from}
          onChange={(e) => isDay(e.target.value) && onChange({ to: e.target.value })}
        />
      </label>
      {(['month', 'lastMonth', 'year'] as const).map((k) => (
        <button key={k} type="button" className="secondary" onClick={() => onChange(quick[k])}>
          {t(`time.preset.${k}`)}
        </button>
      ))}
    </fieldset>
  );
}

const FIELDS = [
  'name',
  'declaration',
  'siret',
  'address',
  'city',
  'signatory',
  'signatoryRole',
  'accessibility',
] as const satisfies readonly (keyof ProviderSettings)[];

/** The training provider's details, printed on certificates. */
export function ProviderForm({ open }: { open?: boolean }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const saved = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const [form, setForm] = useState<ProviderSettings>(saved);
  const [done, setDone] = useState(false);
  const save = useAction(() => dispatch(d.provider(userId, tenantId, form)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setDone(false);
    void save.run().then(setDone);
  };
  return (
    <details className="card" open={open}>
      <summary>{t('time.provider')}</summary>
      <form className="stack" onSubmit={submit} aria-label={t('time.provider')}>
        <p className="hint">{t('time.providerHint')}</p>
        {FIELDS.map((f) => (
          <label key={f}>
            {t(`time.provider.${f}`)}
            <input
              value={form[f] ?? ''}
              onChange={(e) => setForm({ ...form, [f]: e.target.value })}
            />
          </label>
        ))}
        <div className="inline">
          <button type="submit" disabled={save.pending}>
            {t('time.saveProvider')}
          </button>
          {done && <span className="muted">{t('time.saved')}</span>}
        </div>
        <ErrorText error={save.error} />
      </form>
    </details>
  );
}
