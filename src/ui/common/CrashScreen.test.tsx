import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import {
  CrashBoundary,
  CrashScreen,
  isStaleFile,
  reloadForUpdate,
  RouteError,
} from './CrashScreen';

const stale = new TypeError(
  'Failed to fetch dynamically imported module: https://example.org/assets/CatalogPage-abc.js',
);

function Broken(): never {
  throw new Error('projection exploded');
}

describe('crash screen', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    sessionStorage.clear();
  });
  afterEach(() => vi.restoreAllMocks());

  it('tells a missing file of an old version from other errors', () => {
    expect(isStaleFile(stale)).toBe(true);
    expect(isStaleFile(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isStaleFile(new Error('projection exploded'))).toBe(false);
    expect(isStaleFile('text')).toBe(false);
  });

  it('reloads once for a new version, not in a loop', () => {
    const reload = vi.fn();
    expect(reloadForUpdate(sessionStorage, reload)).toBe(true);
    expect(reloadForUpdate(sessionStorage, reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('shows what broke, in the reader’s language, with a way out', () => {
    render(<CrashScreen error={new Error('IndexedDB is broken')} locale="fr" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Un problème est survenu');
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute('href', '#/');
    expect(screen.getByText('IndexedDB is broken')).toBeInTheDocument();
  });

  it('asks to reload after an update when it already tried', () => {
    reloadForUpdate(sessionStorage, () => {});
    const router = createMemoryRouter([
      {
        path: '/',
        errorElement: <RouteError />,
        loader: () => {
          throw stale;
        },
        element: <p>never</p>,
      },
    ]);
    render(<RouterProvider router={router} />);
    return screen.findByText(/^A new version is available|^Une nouvelle version est disponible/);
  });

  it('catches errors outside the pages', () => {
    render(
      <CrashBoundary>
        <Broken />
      </CrashBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('projection exploded');
  });
});
