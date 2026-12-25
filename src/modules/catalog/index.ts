import { createCatalogModule } from './module';
import { defaultExerciseKinds } from './exercises';

export * from './types';
export * from './exercises';
export * from './games';
export * from './state';
export * from './translation';
export * from './suggest';
export * from './drafts';
export { createCatalogModule } from './module';

/** Catalog with the built-in exercise kinds (quiz, flag, game). */
export const catalogModule = createCatalogModule(defaultExerciseKinds);
