import { useState, type FormEvent } from 'react';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { lrsProblem, useForwarding, type LrsConfig } from './xapi';

const appAddress = () => `${window.location.origin}${window.location.pathname}`;

function useDescribeProblem() {
  const { t } = useI18n();
  return (error: unknown) => {
    const { problem, status } = lrsProblem(error);
    return t(`lrs.problem.${problem}`, { status: status ?? '?' });
  };
}

/** Integrations page: forward the organisation's learning records to an LRS. */
export function LrsSection({ tenantId }: { tenantId: string }) {
  const { t, tn } = useI18n();
  const describe = useDescribeProblem();
  const { service, status, config } = useForwarding(tenantId);
  const [editing, setEditing] = useState(false);
  const stop = useAction(() => service.configure(tenantId, undefined));
  const flush = useAction(() => service.flush(tenantId));

  return (
    <section className="card stack" aria-labelledby="lrs">
      <h2 id="lrs">{t('lrs.title')}</h2>
      <p className="hint">{t('lrs.intro')}</p>
      {config && !editing ? (
        <>
          <p>
            {t('lrs.sendingTo')} <code className="wrap">{config.endpoint}</code>
          </p>
          <dl className="facts" data-testid="lrs-status">
            <dt>{t('lrs.sent')}</dt>
            <dd>{tn('lrs.statements', status?.sent ?? 0)}</dd>
            <dt>{t('lrs.pending')}</dt>
            <dd>{tn('lrs.statements', status?.pending ?? 0)}</dd>
            {status?.lastSentAt && (
              <>
                <dt>{t('lrs.lastSent')}</dt>
                <dd>{new Date(status.lastSentAt).toLocaleString()}</dd>
              </>
            )}
          </dl>
          {status?.error && (
            <p role="alert" className="error">
              {t('lrs.failing', { error: describe(status.error) })}
            </p>
          )}
          <p className="hint">{t('lrs.thisDevice')}</p>
          <div className="inline">
            <button type="button" onClick={() => void flush.run()} disabled={flush.pending}>
              {t('lrs.sendNow')}
            </button>
            <button type="button" className="secondary" onClick={() => setEditing(true)}>
              {t('common.edit')}
            </button>
            <button type="button" className="secondary" onClick={() => void stop.run()}>
              {t('lrs.stop')}
            </button>
          </div>
          <ErrorText error={(flush.error && describe(flush.error)) ?? stop.error} />
        </>
      ) : (
        <LrsForm
          tenantId={tenantId}
          initial={config}
          onDone={() => setEditing(false)}
          onCancel={config ? () => setEditing(false) : undefined}
        />
      )}
    </section>
  );
}

function LrsForm({
  tenantId,
  initial,
  onDone,
  onCancel,
}: {
  tenantId: string;
  initial: LrsConfig | undefined;
  onDone: () => void;
  onCancel: (() => void) | undefined;
}) {
  const { t } = useI18n();
  const { service } = useForwarding(tenantId);
  const [form, setForm] = useState<LrsConfig>(
    initial ?? {
      endpoint: '',
      username: '',
      password: '',
      version: '1.0.3',
      homePage: appAddress(),
    },
  );
  const [checked, setChecked] = useState<string | null>(null);
  const field = (k: keyof LrsConfig) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value });
    setChecked(null);
  };

  const validate = () => {
    const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(form.endpoint);
    if (!/^https:\/\/\S+$/.test(form.endpoint) && !local) throw new Error(t('lrs.httpsOnly'));
  };
  const describe = useDescribeProblem();
  const reach = (config: LrsConfig) =>
    service.check(config).catch((e: unknown) => {
      throw new Error(describe(e));
    });
  const check = useAction(async () => {
    validate();
    const versions = await reach(form);
    setChecked(t('lrs.connected', { versions: versions.join(', ') || '?' }));
  });
  const save = useAction(async () => {
    validate();
    await reach(form);
    await service.configure(tenantId, form);
    onDone();
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };

  return (
    <form className="stack" onSubmit={submit} aria-label={t('lrs.form')}>
      <label>
        {t('lrs.endpoint')}
        <input
          type="url"
          value={form.endpoint}
          onChange={field('endpoint')}
          placeholder="https://lrs.example.org/xapi/"
          required
        />
      </label>
      <div className="grid-2">
        <label>
          {t('lrs.username')}
          <input value={form.username} onChange={field('username')} required autoComplete="off" />
        </label>
        <label>
          {t('lrs.password')}
          <input
            type="password"
            value={form.password}
            onChange={field('password')}
            required
            autoComplete="new-password"
          />
        </label>
      </div>
      <div className="grid-2">
        <label>
          {t('lrs.version')}
          <select value={form.version} onChange={field('version')}>
            <option value="1.0.3">1.0.3</option>
            <option value="2.0.0">2.0.0</option>
          </select>
        </label>
        <label>
          {t('lrs.homePage')}
          <input type="url" value={form.homePage} onChange={field('homePage')} required />
        </label>
      </div>
      <p className="hint">{t('lrs.cors')}</p>
      <div className="inline">
        <button
          type="button"
          className="secondary"
          onClick={() => void check.run()}
          disabled={check.pending}
        >
          {t('lrs.check')}
        </button>
        <button type="submit" disabled={save.pending}>
          {t('lrs.save')}
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            {t('lrs.cancel')}
          </button>
        )}
      </div>
      {checked && <p role="status">{checked}</p>}
      <ErrorText error={check.error ?? save.error} />
    </form>
  );
}
