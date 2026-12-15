import type { FrameworkBundle } from '../types';
import { slug } from './slug';

/** ENISA European Cybersecurity Skills Framework, version 1 (2022): the 12 role profiles. */
const PROFILES: [string, string][] = [
  [
    'Chief Information Security Officer (CISO)',
    'Leads the security strategy and its governance across the organisation.',
  ],
  [
    'Cyber Incident Responder',
    'Monitors, detects and handles security incidents to restore normal operations.',
  ],
  [
    'Cyber Legal, Policy & Compliance Officer',
    'Keeps security practices aligned with laws, regulations and internal policy.',
  ],
  [
    'Cyber Threat Intelligence Specialist',
    'Collects and analyses threat information to support defence and decisions.',
  ],
  [
    'Cybersecurity Architect',
    'Designs secure systems and infrastructures, from requirements to architecture.',
  ],
  [
    'Cybersecurity Auditor',
    'Assesses whether security controls and processes meet their requirements.',
  ],
  ['Cybersecurity Educator', 'Designs and delivers cybersecurity training and awareness.'],
  ['Cybersecurity Implementer', 'Deploys and operates security solutions and controls.'],
  ['Cybersecurity Researcher', 'Studies and advances security techniques, tools and knowledge.'],
  ['Cybersecurity Risk Manager', 'Identifies, assesses and treats cybersecurity risks.'],
  [
    'Digital Forensics Investigator',
    'Collects and examines digital evidence to establish what happened.',
  ],
  ['Penetration Tester', 'Tests systems the way an attacker would to find exploitable weaknesses.'],
];

export const ecsfId = (name: string) => `ecsf.${slug(name)}`;

export const ecsfFramework: FrameworkBundle = {
  id: 'ecsf',
  name: 'European Cybersecurity Skills Framework (ECSF)',
  version: '1.0 (2022)',
  url: 'https://www.enisa.europa.eu/topics/skills-and-competences/skills-development/european-cybersecurity-skills-framework-ecsf',
  license: 'Profile names © ENISA, reproduced with acknowledgement of the source',
  note: 'Profile names from ENISA ECSF v1. The one-line descriptions are paraphrases written for MarteauTerapie, not ENISA text.',
  dimensions: [
    {
      id: 'ecsf',
      name: 'ECSF role profile',
      description: 'European job profiles from the ENISA European Cybersecurity Skills Framework.',
    },
  ],
  values: PROFILES.map(([label, description]) => ({
    id: ecsfId(label),
    dimension: 'ecsf',
    label,
    description,
  })),
};
