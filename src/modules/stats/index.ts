import { defineModule } from '@/core';
import { activityProjection } from './activity';
import { teachingProjection } from './teaching';

export * from './activity';
export * from './scope';
export * from './kpis';
export * from './report';
export * from './teaching';

/** Statistics: read-only, from what the other modules record. */
export const statsModule = defineModule({
  id: 'stats',
  eventTypes: {},
  projections: [activityProjection, teachingProjection],
});
