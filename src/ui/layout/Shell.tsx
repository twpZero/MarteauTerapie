import { NavLink, Outlet, useLocation, useMatch } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import type { Locale } from '../i18n/messages';
import { GameChip } from '../gamification/GameChip';
import { usePageViews } from '../runtime/usePageViews';
import { LearningClock } from '../time/LearningClock';
import { Onboarding } from '../session/Onboarding';
import { useSession } from '../session/SessionProvider';
import { SyncChip } from '../sync/SyncChip';
import { CredentialSigner } from '../credentials/CredentialSigner';
import { placeOf, useSpaces } from './spaces';
import { SpaceTabs } from './SpaceTabs';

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
  const spaces = useSpaces();
  const { pathname } = useLocation();
  const place = placeOf(spaces, pathname);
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
          <nav className="main-nav" aria-label={t('nav.main')}>
            {spaces.map((space) => (
              <NavLink
                key={space.id}
                to={space.to}
                end={space.id === 'home'}
                className={({ isActive }) =>
                  isActive || place?.space.id === space.id ? 'active' : undefined
                }
              >
                <span className="main-nav__icon" aria-hidden="true">
                  {space.icon}
                </span>
                <span className="main-nav__label">{t(space.label)}</span>
              </NavLink>
            ))}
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
            {user && <SpaceTabs />}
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
