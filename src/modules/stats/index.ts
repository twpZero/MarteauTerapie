import { defineModule } from '@/core';
import { activityProjection } from './activity';

export * from './activity';
export * from './scope';
export * from './kpis';
export * from './report';

/** Statistics: read-only, from what the other modules record. */
export const statsModule = defineModule({
  id: 'stats',
  eventTypes: {},
  projections: [activityProjection],
});
