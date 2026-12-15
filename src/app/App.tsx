import { useState } from 'react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import type { Runtime } from '@/core';
import { GroupsPage } from '@/ui/groups/GroupsPage';
import { I18nProvider } from '@/ui/i18n/I18nProvider';
import type { Locale } from '@/ui/i18n/messages';
import { Shell } from '@/ui/layout/Shell';
import { OrganisationPage } from '@/ui/org/OrganisationPage';
import { ActivityLog } from '@/ui/pages/ActivityLog';
import { Home } from '@/ui/pages/Home';
import { RuntimeProvider } from '@/ui/runtime/RuntimeProvider';
import { SessionProvider, type DeviceServices } from '@/ui/session/SessionProvider';

// Hash routing: GitHub Pages has no server-side rewrites.
const routes = [
  {
    path: '/',
    element: <Shell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'organisation', element: <OrganisationPage /> },
      { path: 'groups', element: <GroupsPage /> },
      { path: 'activity', element: <ActivityLog /> },
    ],
  },
];

interface AppProps {
  runtime: Runtime;
  device: DeviceServices;
  locale?: Locale;
}

export function App({ runtime, device, locale }: AppProps) {
  const [router] = useState(() => createHashRouter(routes));
  return (
    <I18nProvider {...(locale ? { initial: locale } : {})}>
      <RuntimeProvider runtime={runtime}>
        <SessionProvider device={device}>
          <RouterProvider router={router} />
        </SessionProvider>
      </RuntimeProvider>
    </I18nProvider>
  );
}
