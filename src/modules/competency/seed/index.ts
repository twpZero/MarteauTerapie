import { ecsfFramework } from './ecsf';
import { ecsfNiceMapping } from './mapping';
import { niceFramework } from './nice';
import { starterSkills } from './starter';

export { ecsfFramework, ecsfId } from './ecsf';
export { niceFramework, niceId } from './nice';
export { ecsfNiceMapping } from './mapping';
export { starterSkills } from './starter';

/** Built-in frameworks, in an order that satisfies their `requires`. */
export const SEED_FRAMEWORKS = [ecsfFramework, niceFramework, ecsfNiceMapping, starterSkills];
