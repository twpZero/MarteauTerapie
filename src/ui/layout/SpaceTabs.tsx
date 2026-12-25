import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { TabIcon } from './icons';
import { placeOf, useSpaces, type Space } from './spaces';

/** The tabs of the space the current page belongs to, next to the spaces. */
export function SpaceTabs() {
  const { t } = useI18n();
  const spaces = useSpaces();
  const { pathname } = useLocation();
  const place = placeOf(spaces, pathname);
  const nav = useRef<HTMLElement>(null);
  const current = place?.tab?.to;
  // On a phone the tabs are a strip wider than the screen: keep the current one in sight
  useEffect(() => {
    const strip = nav.current;
    const link = strip?.querySelector<HTMLElement>('a.active');
    if (strip && link)
      strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
  }, [current]);
  if (!place || place.space.tabs.length === 0) return null;
  const { space, tab } = place;
  return (
    <nav ref={nav} className="space-tabs" aria-label={t('space.tabsOf', { space: t(space.label) })}>
      <p className="space-tabs__title" aria-hidden="true">
        {t(space.label)}
      </p>
      <ul>
        {space.tabs.map((x) => (
          <li key={x.to}>
            <NavLink
              to={x.to}
              end
              className={({ isActive }) => (isActive || x === tab ? 'active' : undefined)}
              aria-current={x === tab ? 'page' : undefined}
            >
              <TabIcon tab={x} />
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
      <h1>{t(space.label)}</h1>
      <p className="lead">{t(`space.intro.${id}` as const)}</p>
      <ul className="space-cards">
        {space.tabs.map((x) => (
          <li key={x.to}>
            <Link className="card space-card" to={x.to}>
              <span className="space-card__icon">
                <TabIcon tab={x} />
              </span>
              <strong>{t(x.label)}</strong>
              <span className="muted">{t(x.about)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
