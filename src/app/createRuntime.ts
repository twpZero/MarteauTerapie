import { InMemoryEventStore, Runtime, type EventStore, type SigningIdentity } from '@/core';
import { accessModule } from '@/modules/access';
import { assessmentModule } from '@/modules/assessment';
import { createCatalogModule, defaultExerciseKinds } from '@/modules/catalog';
import { checkinModule } from '@/modules/checkin';
import { classroomModule } from '@/modules/classroom';
import { competencyModule } from '@/modules/competency';
import { credentialsModule } from '@/modules/credentials';
import { groupsModule } from '@/modules/groups';
import { identityModule } from '@/modules/identity';
import { keyringModule } from '@/modules/keyring';
import { navigationModule } from '@/modules/navigation';
import { recognitionModule } from '@/modules/recognition';
import { feedbackModule } from '@/modules/feedback';
import { gamificationModule } from '@/modules/gamification';
import { labExercise, rangeModule } from '@/modules/range';
import { statsModule } from '@/modules/stats';
import { tenancyModule } from '@/modules/tenancy';
import { timekeepingModule } from '@/modules/timekeeping';
import { trainersModule } from '@/modules/trainers';

/** The one place where modules are registered. New features are added here. */
export const modules = [
  identityModule,
  tenancyModule,
  groupsModule,
  accessModule,
  createCatalogModule({ ...defaultExerciseKinds, lab: labExercise }),
  competencyModule,
  recognitionModule,
  feedbackModule,
  gamificationModule,
  rangeModule,
  credentialsModule,
  keyringModule,
  classroomModule,
  assessmentModule,
  checkinModule,
  statsModule,
  trainersModule,
  timekeepingModule,
  navigationModule,
];

export function createRuntime(options: {
  store?: EventStore;
  signerFor: (actor: string) => SigningIdentity | undefined;
}): Runtime {
  const runtime = new Runtime({
    store: options.store ?? new InMemoryEventStore(),
    node: crypto.randomUUID().slice(0, 8),
    signerFor: options.signerFor,
    requireSignatures: true,
  });
  modules.forEach((m) => runtime.use(m));
  return runtime;
}
