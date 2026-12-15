import { createHashRouter, RouterProvider } from 'react-router-dom';
import type { Runtime } from '@/core';
import { I18nProvider } from '@/ui/i18n/I18nProvider';
import type { Locale } from '@/ui/i18n/messages';
import { Shell } from '@/ui/layout/Shell';
import { ActivityLog } from '@/ui/pages/ActivityLog';
import { Home } from '@/ui/pages/Home';
import { RuntimeProvider, type Session } from '@/ui/runtime/RuntimeProvider';

// Hash routing: GitHub Pages has no server-side rewrites.
const router = createHashRouter([
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'activity', element: <ActivityLog /> },
    ],
  },
]);

export function App({
  runtime,
  session,
  locale,
}: {
  runtime: Runtime;
  session: Session;
  locale?: Locale;
}) {
  return (
    <I18nProvider {...(locale ? { initial: locale } : {})}>
      <RuntimeProvider runtime={runtime} session={session}>
        <RouterProvider router={router} />
      </RuntimeProvider>
    </I18nProvider>
  );
}
