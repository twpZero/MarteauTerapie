import { useState, type FormEvent } from 'react';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** The organisation's own Jitsi server, embedded in session pages. */
export function VideoSection() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const current = useRuntimeState((r) => classroomOf(r.state, tenantId).settings.jitsiServer);
  const [server, setServer] = useState(current ?? '');
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    const value = server.trim().replace(/\/+$/, '');
    await dispatch(c.settings(userId, tenantId, value ? { jitsiServer: value } : {}));
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <section className="card stack" aria-labelledby="video-title">
      <h2 id="video-title">{t('videoSettings.title')}</h2>
      <p className="hint">{t('videoSettings.intro')}</p>
      <form className="stack" onSubmit={submit} aria-label={t('videoSettings.title')}>
        <label>
          {t('videoSettings.server')}
          <input
            type="url"
            pattern="https://.*"
            placeholder="https://visio.example.edu"
            value={server}
            onChange={(e) => {
              setSaved(false);
              setServer(e.target.value);
            }}
          />
        </label>
        <div className="inline">
          <button type="submit" disabled={save.pending}>
            {t('common.save')}
          </button>
          {saved && <span role="status">{t('common.saved')}</span>}
        </div>
        <ErrorText error={save.error} />
      </form>
    </section>
  );
}
