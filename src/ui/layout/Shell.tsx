import { personPath } from '../people/access';
import { NavLink, Outlet, useMatch } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import type { Locale } from '../i18n/messages';
import { GameChip } from '../gamification/GameChip';
import { usePageViews } from '../runtime/usePageViews';
import { LearningClock } from '../time/LearningClock';
import { Onboarding } from '../session/Onboarding';
import { useSession } from '../session/SessionProvider';
import { SyncChip } from '../sync/SyncChip';
import { CredentialSigner } from '../credentials/CredentialSigner';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { hasStats, statsScope } from '@/modules/stats';
import { can } from '@/modules/tenancy';
import { inProgramme } from '@/modules/trainers';

const NEW_PROFILE = '__new__';

export function Shell() {
  const { t, locale, setLocale } = useI18n();
  const { user, tenant, localProfiles, myTenants, switchProfile, switchTenant } = useSession();
  usePageViews();
  // A new device pairs before it has a profile of its own.
  const pairing = useMatch('/pair');
  // So does a device recovering an account with a kit.
  const recovering = useMatch('/recover');
  // And an attendee taking over the account staff kept for them.
  const claiming = useMatch('/claim');
  // Anyone shown a credential can check it, without a profile.
  const verifying = useMatch('/verify');
  const integrations = useRuntimeState((r) =>
    user && tenant ? can(r.state, tenant.id, user.id, 'credentials.issue') : false,
  );
  const stats = useRuntimeState((r) =>
    user && tenant ? hasStats(statsScope(r.state, tenant.id, user.id)) : false,
  );
  const trainers = useRuntimeState((r) =>
    user && tenant ? inProgramme(r.state, tenant.id, user.id) : false,
  );
  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <header className="shell__header">
        <div className="brand">
          <span className="brand__name">{t('app.name')}</span>
          <span className="brand__tagline">{t('app.tagline')}</span>
        </div>
        {user && (
          <nav aria-label={t('nav.main')}>
            <NavLink to="/" end>
              {t('nav.home')}
            </NavLink>
            {tenant && user && <NavLink to={personPath(user.id)}>{t('nav.me')}</NavLink>}
            {tenant && <NavLink to="/catalog">{t('nav.catalog')}</NavLink>}
            {tenant && <NavLink to="/sessions">{t('nav.sessions')}</NavLink>}
            {stats && <NavLink to="/stats">{t('nav.stats')}</NavLink>}
            {tenant && <NavLink to="/time">{t('nav.time')}</NavLink>}
            {trainers && <NavLink to="/trainers">{t('nav.trainers')}</NavLink>}
            {tenant && <NavLink to="/labs">{t('nav.labs')}</NavLink>}
            {tenant && <NavLink to="/competencies">{t('nav.skills')}</NavLink>}
            {tenant && <NavLink to="/badges">{t('nav.badges')}</NavLink>}
            {tenant && <NavLink to="/feedback">{t('nav.feedback')}</NavLink>}
            {tenant && <NavLink to="/organisation">{t('nav.organisation')}</NavLink>}
            {tenant && <NavLink to="/groups">{t('nav.groups')}</NavLink>}
            {integrations && <NavLink to="/integrations">{t('nav.integrations')}</NavLink>}
            <NavLink to="/activity">{t('nav.activity')}</NavLink>
            <NavLink to="/devices">{t('nav.devices')}</NavLink>
          </nav>
        )}
        <div className="shell__controls">
          {user && tenant && <SyncChip tenantId={tenant.id} />}
          {user && tenant && <GameChip tenantId={tenant.id} userId={user.id} />}
          {myTenants.length > 1 && (
            <label>
              <span className="visually-hidden">{t('nav.organisationSwitch')}</span>
              <select value={tenant?.id} onChange={(e) => void switchTenant(e.target.value)}>
                {myTenants.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {user && (
            <label>
              <span className="visually-hidden">{t('nav.profile')}</span>
              <select
                value={user.id}
                onChange={(e) =>
                  void switchProfile(e.target.value === NEW_PROFILE ? undefined : e.target.value)
                }
              >
                {localProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                  </option>
                ))}
                <option value={NEW_PROFILE}>{t('nav.newProfile')}</option>
              </select>
            </label>
          )}
          <label>
            <span className="visually-hidden">{t('nav.language')}</span>
            <select value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
      </header>
      <main id="main" className="shell__main">
        {user || pairing || recovering || claiming || verifying ? (
          <LearningClock>
            <Outlet />
          </LearningClock>
        ) : (
          <Onboarding />
        )}
        {user && tenant && <CredentialSigner tenantId={tenant.id} userId={user.id} />}
      </main>
    </div>
  );
}
