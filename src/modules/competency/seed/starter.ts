import type { RequirementExpr } from '@/core';
import type { CompetencyInput, FrameworkBundle } from '../types';
import { ecsfId } from './ecsf';
import { INDUSTRY_SCALE } from './levels';
import { niceId } from './nice';

const DOMAINS: [string, string][] = [
  ['network', 'Networks'],
  ['systems', 'Systems'],
  ['web', 'Web'],
  ['cloud', 'Cloud'],
  ['software', 'Software'],
  ['governance', 'Governance'],
  ['people', 'People'],
];
const CATEGORIES: [string, string][] = [
  ['foundations', 'Foundations'],
  ['offensive', 'Offensive security'],
  ['defensive', 'Defensive security'],
  ['investigation', 'Investigation'],
  ['intelligence', 'Intelligence'],
  ['grc', 'Governance, risk and compliance'],
  ['education', 'Education and research'],
];

const at = (ref: string, min = 1): RequirementExpr => ({ kind: 'competency', ref, min });
const domain = (id: string) => `domain.${id}`;
const category = (id: string) => `category.${id}`;

interface Skill {
  id: string;
  name: string;
  description: string;
  domain: string;
  category: string;
  ecsf?: string[];
  nice?: string[];
  parent?: string;
  requires?: RequirementExpr;
  /** Recommended first, never locking (M38) */
  buildsOn?: string[];
}

const SKILLS: Skill[] = [
  {
    id: 'networking',
    name: 'Networking fundamentals',
    description: 'TCP/IP, routing, common protocols and reading packet captures.',
    domain: 'network',
    category: 'foundations',
    nice: ['Network Operations'],
  },
  {
    id: 'linux',
    name: 'Linux administration',
    description: 'Shell, permissions, services and logs on Linux systems.',
    domain: 'systems',
    category: 'foundations',
    nice: ['Systems Administration'],
  },
  {
    id: 'windows',
    name: 'Windows and Active Directory',
    description: 'Windows internals, domains, Kerberos and group policy.',
    domain: 'systems',
    category: 'foundations',
    nice: ['Systems Administration'],
    buildsOn: ['networking'],
  },
  {
    id: 'cryptography',
    name: 'Applied cryptography',
    description: 'Choosing and using hashing, encryption, signatures and TLS correctly.',
    domain: 'software',
    category: 'foundations',
    ecsf: ['Cybersecurity Implementer'],
  },
  {
    id: 'recon',
    name: 'Reconnaissance',
    description: 'Mapping hosts, services and attack surface before testing.',
    domain: 'network',
    category: 'offensive',
    ecsf: ['Penetration Tester'],
    nice: ['Vulnerability Analysis'],
    parent: 'networking',
    requires: at('networking'),
  },
  {
    id: 'web-testing',
    name: 'Web application testing',
    description: 'Finding and demonstrating injection, access control and session flaws.',
    domain: 'web',
    category: 'offensive',
    ecsf: ['Penetration Tester'],
    nice: ['Vulnerability Analysis', 'Software Security Assessment'],
    parent: 'recon',
    buildsOn: ['secure-coding'],
  },
  {
    id: 'exploitation',
    name: 'Exploitation and privilege escalation',
    description: 'Turning a weakness into access, then moving up and across systems.',
    domain: 'systems',
    category: 'offensive',
    ecsf: ['Penetration Tester'],
    nice: ['Vulnerability Analysis'],
    parent: 'recon',
    requires: { all: [at('recon'), at('linux')] },
    buildsOn: ['windows'],
  },
  {
    id: 'osint',
    name: 'Open-source intelligence',
    description: 'Collecting and verifying information from public sources.',
    domain: 'people',
    category: 'intelligence',
    ecsf: ['Cyber Threat Intelligence Specialist', 'Penetration Tester'],
    nice: ['Threat Analysis'],
  },
  {
    id: 'threat-intel',
    name: 'Threat intelligence',
    description: 'Tracking adversaries, their techniques and indicators, and sharing them.',
    domain: 'governance',
    category: 'intelligence',
    ecsf: ['Cyber Threat Intelligence Specialist'],
    nice: ['Threat Analysis'],
    buildsOn: ['osint', 'log-analysis'],
  },
  {
    id: 'log-analysis',
    name: 'Log analysis and detection',
    description: 'Collecting logs, writing detections and triaging alerts.',
    domain: 'systems',
    category: 'defensive',
    ecsf: ['Cyber Incident Responder'],
    nice: ['Defensive Cybersecurity'],
    buildsOn: ['networking', 'linux'],
  },
  {
    id: 'incident-handling',
    name: 'Incident handling',
    description: 'Containing, eradicating and recovering from incidents, then learning from them.',
    domain: 'systems',
    category: 'defensive',
    ecsf: ['Cyber Incident Responder'],
    nice: ['Incident Response'],
    parent: 'log-analysis',
    requires: at('log-analysis'),
    buildsOn: ['windows'],
  },
  {
    id: 'forensics',
    name: 'Digital forensics',
    description: 'Acquiring and analysing disk, memory and network evidence soundly.',
    domain: 'systems',
    category: 'investigation',
    ecsf: ['Digital Forensics Investigator'],
    nice: ['Digital Forensics', 'Digital Evidence Analysis'],
    parent: 'incident-handling',
    buildsOn: ['linux', 'windows'],
  },
  {
    id: 'cloud-security',
    name: 'Cloud security',
    description: 'Identity, network and data protection in public cloud platforms.',
    domain: 'cloud',
    category: 'defensive',
    ecsf: ['Cybersecurity Implementer', 'Cybersecurity Architect'],
    nice: ['Systems Security Analysis'],
    buildsOn: ['networking', 'linux'],
  },
  {
    id: 'secure-coding',
    name: 'Secure development',
    description: 'Writing, reviewing and testing code that resists common attacks.',
    domain: 'software',
    category: 'defensive',
    ecsf: ['Cybersecurity Implementer'],
    nice: ['Secure Software Development'],
    buildsOn: ['cryptography'],
  },
  {
    id: 'threat-modelling',
    name: 'Threat modelling',
    description: 'Finding what can go wrong in a design and deciding what to do about it.',
    domain: 'software',
    category: 'grc',
    ecsf: ['Cybersecurity Architect'],
    nice: ['Cybersecurity Architecture'],
  },
  {
    id: 'architecture',
    name: 'Security architecture',
    description: 'Designing systems with layered, measurable security controls.',
    domain: 'systems',
    category: 'grc',
    ecsf: ['Cybersecurity Architect'],
    nice: ['Cybersecurity Architecture', 'Enterprise Architecture'],
    parent: 'threat-modelling',
    requires: at('threat-modelling'),
    buildsOn: ['cloud-security', 'cryptography'],
  },
  {
    id: 'risk-management',
    name: 'Risk management',
    description: 'Assessing and treating cyber risk with a recognised method.',
    domain: 'governance',
    category: 'grc',
    ecsf: ['Cybersecurity Risk Manager'],
    nice: ['Systems Security Management'],
  },
  {
    id: 'audit',
    name: 'Security audit',
    description: 'Planning audits and assessing controls against a reference.',
    domain: 'governance',
    category: 'grc',
    ecsf: ['Cybersecurity Auditor'],
    nice: ['Security Control Assessment', 'Technology Program Auditing'],
    parent: 'risk-management',
    buildsOn: ['compliance'],
  },
  {
    id: 'compliance',
    name: 'Regulation and compliance',
    description: 'Applying NIS2, GDPR and sector rules to security practice.',
    domain: 'governance',
    category: 'grc',
    ecsf: ['Cyber Legal, Policy & Compliance Officer'],
    nice: ['Privacy Compliance', 'Cybersecurity Legal Advice'],
  },
  {
    id: 'leadership',
    name: 'Security leadership',
    description: 'Setting strategy, budgets and priorities for a security programme.',
    domain: 'governance',
    category: 'grc',
    ecsf: ['Chief Information Security Officer (CISO)'],
    nice: ['Executive Cybersecurity Leadership'],
    parent: 'risk-management',
    requires: at('risk-management', 2),
    buildsOn: ['compliance'],
  },
  {
    id: 'teaching',
    name: 'Cybersecurity teaching',
    description: 'Designing exercises, running labs and giving useful feedback.',
    domain: 'people',
    category: 'education',
    ecsf: ['Cybersecurity Educator'],
    nice: ['Cybersecurity Instruction', 'Cybersecurity Curriculum Development'],
  },
  {
    id: 'research',
    name: 'Security research',
    description: 'Investigating new attacks and defences and publishing the results.',
    domain: 'software',
    category: 'education',
    ecsf: ['Cybersecurity Researcher'],
    nice: ['Technology Research and Development'],
    buildsOn: ['exploitation', 'secure-coding'],
  },
];

const competencies: CompetencyInput[] = SKILLS.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  levels: INDUSTRY_SCALE.steps.length,
  scale: INDUSTRY_SCALE.id,
  tags: [
    domain(s.domain),
    category(s.category),
    ...(s.ecsf ?? []).map(ecsfId),
    ...(s.nice ?? []).map(niceId),
  ],
  ...(s.parent ? { parent: s.parent } : {}),
  ...(s.requires ? { requires: s.requires } : {}),
  buildsOn: s.buildsOn ?? null,
}));

export const starterSkills: FrameworkBundle = {
  id: 'starter',
  name: 'MarteauTerapie starter skills',
  version: '2026.3',
  note: 'A starting skill tree written for MarteauTerapie, tagged with ECSF profiles and NICE work roles. Not an official ENISA or NIST statement: adapt it freely.',
  requires: ['ecsf', 'nice'],
  dimensions: [
    { id: 'domain', name: 'IT domain', description: 'Where the skill applies.' },
    { id: 'category', name: 'Category', description: 'What kind of work the skill supports.' },
  ],
  values: [
    ...DOMAINS.map(([id, label]) => ({ id: domain(id), dimension: 'domain', label })),
    ...CATEGORIES.map(([id, label]) => ({ id: category(id), dimension: 'category', label })),
  ],
  scales: [INDUSTRY_SCALE],
  competencies,
};
