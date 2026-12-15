import type { DomainEvent } from './types';

/** Total order shared by every device: HLC first, id as tie-breaker. */
export function compareEvents(a: DomainEvent, b: DomainEvent): number {
  if (a.hlc !== b.hlc) return a.hlc < b.hlc ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}
