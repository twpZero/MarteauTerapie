import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { GLOBAL_TENANT } from '@/modules/identity';
import { pageViewed } from '@/modules/navigation';
import { useSession } from '../session/SessionProvider';
import { useRuntime } from './RuntimeProvider';

/** Every navigation is an action, so it is recorded as an event. */
export function usePageViews(): void {
  const { pathname } = useLocation();
  const runtime = useRuntime();
  const { user, tenant } = useSession();
  const userId = user?.id;
  const tenantId = tenant?.id ?? GLOBAL_TENANT;
  useEffect(() => {
    if (!userId) return;
    runtime.dispatch(pageViewed(userId, tenantId, pathname)).catch(() => {
      // A page view that cannot be recorded must never break navigation.
    });
  }, [pathname, runtime, userId, tenantId]);
}
