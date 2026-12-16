import { Component, type ReactNode } from 'react';
import { useRouteError } from 'react-router-dom';
import { detectLocale } from '../i18n/I18nProvider';
import { catalogs, type Locale } from '../i18n/messages';

/** A page's code file is gone: the app was updated while this tab stayed open. */
export const isStaleFile = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(
    error.message,
  );

const RELOADED = 'mt.reloadedForUpdate';

/**
 * Reloads once to fetch the new version. Returns false when it reloaded moments ago, so a
 * file that is really missing shows the error instead of reloading forever.
 */
export function reloadForUpdate(
  storage: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage,
  reload = () => location.reload(),
) {
  const last = Number(storage.getItem(RELOADED) ?? 0);
  if (Date.now() - last < 10_000) return false;
  storage.setItem(RELOADED, String(Date.now()));
  reload();
  return true;
}

/**
 * What's shown instead of a blank page when something breaks. It needs no provider, so it
 * also works when the app can't start.
 */
export function CrashScreen({
  error,
  locale = detectLocale(),
}: {
  error: unknown;
  locale?: Locale;
}) {
  const m = catalogs[locale];
  const stale = isStaleFile(error);
  const message = error instanceof Error ? error.message : String(error);
  return (
    <main className="crash stack narrow" role="alert">
      <h1>{stale ? m['crash.updated'] : m['crash.title']}</h1>
      <p className="lead">{stale ? m['crash.updatedIntro'] : m['crash.intro']}</p>
      <p className="inline">
        <button type="button" onClick={() => location.reload()}>
          {m['crash.reload']}
        </button>
        <a href="#/" onClick={() => setTimeout(() => location.reload())}>
          {m['nav.home']}
        </a>
      </p>
      {!stale && (
        <details>
          <summary>{m['crash.details']}</summary>
          <pre className="wrap">{message}</pre>
        </details>
      )}
    </main>
  );
}

/** Error screen for a page: picks up a new version first, if that's what went wrong. */
export function RouteError() {
  const error = useRouteError();
  if (isStaleFile(error) && reloadForUpdate()) return null;
  return <CrashScreen error={error} />;
}

/** Catches what breaks outside the pages (header, providers). */
export class CrashBoundary extends Component<{ children: ReactNode }, { error?: unknown }> {
  override state: { error?: unknown } = {};
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  override render() {
    return this.state.error !== undefined ? (
      <CrashScreen error={this.state.error} />
    ) : (
      this.props.children
    );
  }
}
