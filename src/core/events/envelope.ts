import { isHlc } from './hlc';
import type { DomainEvent } from './types';

const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Structural check for events coming from other devices. Returns problems found. */
export function envelopeErrors(e: unknown): string[] {
  if (!e || typeof e !== 'object') return ['not an object'];
  const ev = e as Partial<DomainEvent>;
  const errors: string[] = [];
  if (!isString(ev.id)) errors.push('id');
  if (!isString(ev.type)) errors.push('type');
  if (!isString(ev.actor)) errors.push('actor');
  if (!isHlc(ev.hlc)) errors.push('hlc');
  if (!isString(ev.time)) errors.push('time');
  if (!ev.object || !isString(ev.object.kind) || !isString(ev.object.id)) errors.push('object');
  if (!ev.context || !isString(ev.context.tenant) || !ev.context.scope) errors.push('context');
  return errors;
}
