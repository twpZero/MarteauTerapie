import { createCatalogModule } from './module';
import { defaultExerciseKinds } from './exercises';

export * from './types';
export * from './exercises';
export * from './state';
export * from './drafts';
export { createCatalogModule } from './module';

/** Catalog with the built-in exercise kinds (quiz, flag). */
export const catalogModule = createCatalogModule(defaultExerciseKinds);
