import type { FrameworkBundle, ValueInput } from '../types';
import { slug } from './slug';

/** NICE Framework (NIST SP 800-181r1) Components v2.2.0: categories and work roles. */
const CATEGORIES: [string, string, string[]][] = [
  [
    'OG',
    'Oversight and Governance',
    [
      'Communications Security (COMSEC) Management',
      'Cybersecurity Curriculum Development',
      'Cybersecurity Instruction',
      'Cybersecurity Legal Advice',
      'Cybersecurity Policy and Planning',
      'Cybersecurity Supply Chain Risk Management',
      'Cybersecurity Workforce Management',
      'Executive Cybersecurity Leadership',
      'Privacy Compliance',
      'Product Support Management',
      'Program Management',
      'Secure Project Management',
      'Security Control Assessment',
      'Systems Authorization',
      'Systems Security Management',
      'Technology Portfolio Management',
      'Technology Program Auditing',
    ],
  ],
  [
    'DD',
    'Design and Development',
    [
      'Cybersecurity Architecture',
      'Enterprise Architecture',
      'Operational Technology (OT) Cybersecurity Engineering',
      'Secure Software Development',
      'Secure Systems Development',
      'Software Security Assessment',
      'Systems Requirements Planning',
      'Systems Testing and Evaluation',
      'Technology Research and Development',
    ],
  ],
  [
    'IO',
    'Implementation and Operation',
    [
      'Data Analysis',
      'Database Administration',
      'Knowledge Management',
      'Network Operations',
      'Systems Administration',
      'Systems Security Analysis',
      'Technical Support',
    ],
  ],
  [
    'PD',
    'Protection and Defense',
    [
      'Defensive Cybersecurity',
      'Digital Forensics',
      'Incident Response',
      'Infrastructure Support',
      'Insider Threat Analysis',
      'Threat Analysis',
      'Vulnerability Analysis',
    ],
  ],
  ['IN', 'Investigation', ['Cybercrime Investigation', 'Digital Evidence Analysis']],
];

export const niceId = (role: string) => `nice.${slug(role)}`;

const values: ValueInput[] = CATEGORIES.flatMap(([code, name, roles]) => [
  { id: `nice.${code.toLowerCase()}`, dimension: 'nice', label: `${name} (${code})` },
  ...roles.map((role) => ({
    id: niceId(role),
    dimension: 'nice',
    label: role,
    parent: `nice.${code.toLowerCase()}`,
  })),
]);

export const niceFramework: FrameworkBundle = {
  id: 'nice',
  name: 'NICE Workforce Framework for Cybersecurity',
  version: 'Components 2.2.0',
  url: 'https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center',
  license: 'U.S. Government work (NIST)',
  note: 'Work role categories and names as published on NICCS for Components v2.2.0. Official work role ids (such as OG-WRL-001) are not included: check NIST before relying on them.',
  dimensions: [
    {
      id: 'nice',
      name: 'NICE work role',
      description: 'US work roles from the NICE Framework, grouped by work role category.',
    },
  ],
  values,
};
