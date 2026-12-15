import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { pageViewed } from '@/modules/navigation';
import { useRuntime } from './RuntimeProvider';

/** Every navigation is an action, so it is recorded as an event. */
export function usePageViews(): void {
  const { pathname } = useLocation();
  const { runtime, session } = useRuntime();
  useEffect(() => {
    void runtime.dispatch(pageViewed(session.userId, session.tenant, pathname));
  }, [pathname, runtime, session]);
}
