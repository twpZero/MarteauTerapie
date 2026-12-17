import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { placeOf, useSpaces, type Space } from './spaces';

/** The tabs of the space the current page belongs to, above the page. */
export function SpaceTabs() {
  const { t } = useI18n();
  const spaces = useSpaces();
  const { pathname } = useLocation();
  const place = placeOf(spaces, pathname);
  if (!place || place.space.tabs.length === 0) return null;
  const { space, tab } = place;
  return (
    <nav className="space-tabs" aria-label={t('space.tabsOf', { space: t(space.label) })}>
      <ul>
        {space.tabs.map((x) => (
          <li key={x.to}>
            <NavLink
              to={x.to}
              end
              className={({ isActive }) => (isActive || x === tab ? 'active' : undefined)}
              aria-current={x === tab ? 'page' : undefined}
            >
              {t(x.label)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A space's own page: what each of its tabs is for. */
export function SpacePage({ id }: { id: Exclude<Space['id'], 'home'> }) {
  const { t } = useI18n();
  const space = useSpaces().find((s) => s.id === id);
  if (!space) {
    return (
      <section className="stack">
        <h1>{t('space.none')}</h1>
        <p>
          <Link to="/">{t('nav.home')}</Link>
        </p>
      </section>
    );
  }
  return (
    <section className="stack">
      <h1>
        <span aria-hidden="true">{space.icon}</span> {t(space.label)}
      </h1>
      <p className="lead">{t(`space.intro.${id}` as const)}</p>
      <ul className="space-cards">
        {space.tabs.map((x) => (
          <li key={x.to}>
            <Link className="card space-card" to={x.to}>
              <strong>{t(x.label)}</strong>
              <span className="muted">{t(x.about)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
