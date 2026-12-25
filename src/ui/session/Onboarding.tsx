import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Hammer, LockKeyhole } from 'lucide-react';
import { Emblem } from '../competency/forge/tiles';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useSession } from './SessionProvider';

export function Onboarding() {
  const { t } = useI18n();
  const { createProfile, localProfiles, switchProfile } = useSession();
  const [name, setName] = useState('');
  const create = useAction(createProfile);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void create.run(name);
  };

  return (
    <div className="welcome">
      <div className="welcome__pitch">
        <Emblem size={112} />
        <p className="welcome__promise">{t('home.title')}</p>
        <ul className="plain">
          <li>
            <BookOpen className="icon" aria-hidden="true" /> {t('welcome.learn')}
          </li>
          <li>
            <Hammer className="icon" aria-hidden="true" /> {t('welcome.forge')}
          </li>
          <li>
            <LockKeyhole className="icon" aria-hidden="true" /> {t('welcome.private')}
          </li>
        </ul>
      </div>
      <section className="card stack">
        <h1>{t('onboarding.title')}</h1>
        <p className="lead">{t('onboarding.intro')}</p>
        <form onSubmit={submit} className="stack">
          <label>
            {t('onboarding.displayName')}
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
          </label>
          <button type="submit" disabled={create.pending}>
            {t('onboarding.create')}
          </button>
          <ErrorText error={create.error} />
        </form>
        <p className="hint">{t('onboarding.otherDevice')}</p>
        <p className="hint">
          <Link to="/recover">{t('onboarding.recover')}</Link>
        </p>
        <p className="hint">
          <Link to="/verify">{t('cred.verifyLink')}</Link>
        </p>
        {localProfiles.length > 0 && (
          <>
            <h2>{t('onboarding.existing')}</h2>
            <ul className="plain">
              {localProfiles.map((p) => (
                <li key={p.id}>
                  <button type="button" className="link" onClick={() => void switchProfile(p.id)}>
                    {p.displayName}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
