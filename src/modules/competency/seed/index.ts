import { ecsfFramework } from './ecsf';
import { ecsfSkills } from './ecsfSkills';
import { ecsfNiceMapping } from './mapping';
import { niceFramework } from './nice';
import { starterSkills } from './starter';

export { ecsfFramework, ecsfId, ecsfProfileId, ECSF_PROFILES, type EcsfProfile } from './ecsf';
export { APTITUDES, aptitudeId, ecsfItemId, ecsfSkills, type Aptitude } from './ecsfSkills';
export { niceFramework, niceId } from './nice';
export { ecsfNiceMapping } from './mapping';
export { starterSkills } from './starter';

/** Built-in frameworks, in an order that satisfies their `requires`. */
export const SEED_FRAMEWORKS = [
  ecsfFramework,
  ecsfSkills,
  niceFramework,
  ecsfNiceMapping,
  starterSkills,
];
export { INDUSTRY_SCALE } from './levels';
