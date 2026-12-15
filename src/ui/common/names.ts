import { identityOf } from '@/modules/identity';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/** userId -> display name lookup. */
export function useDisplayNames(): (userId: string) => string {
  const users = useRuntimeState((r) => identityOf(r.state).users);
  return (id) => users[id]?.displayName ?? id;
}
