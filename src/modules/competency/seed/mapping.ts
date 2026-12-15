import type { FrameworkBundle, MappingInput } from '../types';
import { ecsfId } from './ecsf';
import { niceId } from './nice';

/** Indicative ECSF profile <-> NICE work role links, written for MarteauTerapie. */
const LINKS: [string, string[]][] = [
  [
    'Chief Information Security Officer (CISO)',
    ['Executive Cybersecurity Leadership', 'Cybersecurity Policy and Planning'],
  ],
  ['Cyber Incident Responder', ['Incident Response', 'Defensive Cybersecurity']],
  [
    'Cyber Legal, Policy & Compliance Officer',
    ['Cybersecurity Legal Advice', 'Privacy Compliance'],
  ],
  ['Cyber Threat Intelligence Specialist', ['Threat Analysis']],
  ['Cybersecurity Architect', ['Cybersecurity Architecture', 'Enterprise Architecture']],
  ['Cybersecurity Auditor', ['Security Control Assessment', 'Technology Program Auditing']],
  ['Cybersecurity Educator', ['Cybersecurity Instruction', 'Cybersecurity Curriculum Development']],
  ['Cybersecurity Implementer', ['Systems Security Analysis', 'Infrastructure Support']],
  ['Cybersecurity Researcher', ['Technology Research and Development']],
  [
    'Cybersecurity Risk Manager',
    ['Systems Security Management', 'Cybersecurity Supply Chain Risk Management'],
  ],
  ['Digital Forensics Investigator', ['Digital Forensics', 'Digital Evidence Analysis']],
  ['Penetration Tester', ['Vulnerability Analysis']],
];

const mappings: MappingInput[] = LINKS.flatMap(([profile, roles]) =>
  roles.map((role) => ({
    id: `map.${ecsfId(profile)}.${niceId(role)}`,
    from: { kind: 'value' as const, id: ecsfId(profile) },
    to: { kind: 'value' as const, id: niceId(role) },
    relation: 'related' as const,
  })),
);

export const ecsfNiceMapping: FrameworkBundle = {
  id: 'ecsf-nice',
  name: 'ECSF ↔ NICE crosswalk (indicative)',
  version: '2026.1',
  note: 'Written for MarteauTerapie as a starting point, not an official ENISA or NIST crosswalk. Edit it to fit your organisation.',
  requires: ['ecsf', 'nice'],
  mappings,
};
