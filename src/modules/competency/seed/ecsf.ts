import type { FrameworkBundle } from '../types';
import { slug } from './slug';

/** Short keys for the 12 profiles, used by the key skills and knowledge seed. */
export type EcsfProfile =
  | 'ciso'
  | 'responder'
  | 'legal'
  | 'cti'
  | 'architect'
  | 'auditor'
  | 'educator'
  | 'implementer'
  | 'researcher'
  | 'risk'
  | 'forensics'
  | 'pentester';

interface Profile {
  title: string;
  summary: string;
  fr: { title: string; summary: string };
}

/**
 * ENISA European Cybersecurity Skills Framework, version 1 (2022): the 12 role profiles.
 * Titles and summary statements are ENISA's (CC BY 4.0); the French text is our own.
 */
export const ECSF_PROFILES: Record<EcsfProfile, Profile> = {
  ciso: {
    title: 'Chief Information Security Officer (CISO)',
    summary:
      'Manages an organisation’s cybersecurity strategy and its implementation to ensure that digital systems, services and assets are adequately secure and protected.',
    fr: {
      title: 'Responsable de la sécurité des systèmes d’information (RSSI)',
      summary:
        'Pilote la stratégie de cybersécurité de l’organisation et sa mise en œuvre pour que les systèmes, services et actifs numériques soient correctement sécurisés et protégés.',
    },
  },
  responder: {
    title: 'Cyber Incident Responder',
    summary:
      'Monitor the organisation’s cybersecurity state, handle incidents during cyber-attacks and assure the continued operations of ICT systems.',
    fr: {
      title: 'Spécialiste de la réponse aux incidents cyber',
      summary:
        'Surveille l’état de cybersécurité de l’organisation, traite les incidents lors des cyberattaques et assure la continuité des systèmes numériques.',
    },
  },
  legal: {
    title: 'Cyber Legal, Policy & Compliance Officer',
    summary:
      'Manages compliance with cybersecurity-related standards, legal and regulatory frameworks based on the organisation’s strategy and legal requirements.',
    fr: {
      title: 'Responsable juridique, politiques et conformité cyber',
      summary:
        'Veille au respect des normes et des cadres légaux et réglementaires de cybersécurité, selon la stratégie de l’organisation et ses obligations légales.',
    },
  },
  cti: {
    title: 'Cyber Threat Intelligence Specialist',
    summary:
      'Collect, process, analyse data and information to produce actionable intelligence reports and disseminate them to target stakeholders.',
    fr: {
      title: 'Spécialiste du renseignement sur les cybermenaces',
      summary:
        'Collecte, traite et analyse données et informations pour produire des rapports de renseignement exploitables et les diffuser aux parties prenantes visées.',
    },
  },
  architect: {
    title: 'Cybersecurity Architect',
    summary:
      'Plans and designs security-by-design solutions (infrastructures, systems, assets, software, hardware and services) and cybersecurity controls.',
    fr: {
      title: 'Architecte en cybersécurité',
      summary:
        'Planifie et conçoit des solutions sécurisées dès la conception (infrastructures, systèmes, actifs, logiciels, matériels et services) et des mesures de cybersécurité.',
    },
  },
  auditor: {
    title: 'Cybersecurity Auditor',
    summary:
      'Perform cybersecurity audits on the organisation’s ecosystem. Ensuring compliance with statutory, regulatory, policy information, security requirements, industry standards and best practices.',
    fr: {
      title: 'Auditeur / Auditrice en cybersécurité',
      summary:
        'Réalise des audits de cybersécurité sur l’écosystème de l’organisation et vérifie sa conformité aux exigences légales, réglementaires, aux politiques, aux exigences de sécurité, aux normes du secteur et aux bonnes pratiques.',
    },
  },
  educator: {
    title: 'Cybersecurity Educator',
    summary: 'Improves cybersecurity knowledge, skills and competencies of humans.',
    fr: {
      title: 'Formateur / Formatrice en cybersécurité',
      summary:
        'Développe les connaissances, savoir-faire et compétences des personnes en cybersécurité.',
    },
  },
  implementer: {
    title: 'Cybersecurity Implementer',
    summary:
      'Develop, deploy and operate cybersecurity solutions (systems, assets, software, controls and services) on infrastructures and products.',
    fr: {
      title: 'Intégrateur / Intégratrice de solutions de cybersécurité',
      summary:
        'Développe, déploie et exploite des solutions de cybersécurité (systèmes, actifs, logiciels, mesures et services) sur les infrastructures et les produits.',
    },
  },
  researcher: {
    title: 'Cybersecurity Researcher',
    summary:
      'Research the cybersecurity domain and incorporate results in cybersecurity solutions.',
    fr: {
      title: 'Chercheur / Chercheuse en cybersécurité',
      summary:
        'Mène des recherches en cybersécurité et en intègre les résultats dans des solutions de cybersécurité.',
    },
  },
  risk: {
    title: 'Cybersecurity Risk Manager',
    summary:
      'Manage the organisation’s cybersecurity-related risks aligned to the organisation’s strategy. Develop, maintain and communicate the risk management processes and reports.',
    fr: {
      title: 'Responsable des risques de cybersécurité',
      summary:
        'Gère les risques de cybersécurité de l’organisation en cohérence avec sa stratégie. Élabore, tient à jour et communique les processus et rapports de gestion des risques.',
    },
  },
  forensics: {
    title: 'Digital Forensics Investigator',
    summary:
      'Ensure the cybercriminal investigation reveals all digital evidence to prove the malicious activity.',
    fr: {
      title: 'Enquêteur / Enquêtrice en investigation numérique',
      summary:
        'Veille à ce que l’enquête cybercriminelle mette au jour toutes les preuves numériques de l’activité malveillante.',
    },
  },
  pentester: {
    title: 'Penetration Tester',
    summary:
      'Assess the effectiveness of security controls, reveals and utilise cybersecurity vulnerabilities, assessing their criticality if exploited by threat actors.',
    fr: {
      title: 'Testeur / Testeuse d’intrusion',
      summary:
        'Évalue l’efficacité des mesures de sécurité, révèle et exploite les vulnérabilités, et estime leur criticité si des attaquants s’en servaient.',
    },
  },
};

export const ecsfId = (name: string) => `ecsf.${slug(name)}`;
export const ecsfProfileId = (profile: EcsfProfile) => ecsfId(ECSF_PROFILES[profile].title);

export const ECSF_URL =
  'https://www.enisa.europa.eu/publications/european-cybersecurity-skills-framework-role-profiles';
export const ECSF_LICENSE =
  '© European Union Agency for Cybersecurity (ENISA), 2022. Reused under CC BY 4.0.';

export const ecsfFramework: FrameworkBundle = {
  id: 'ecsf',
  name: 'European Cybersecurity Skills Framework (ECSF)',
  version: '1.0 (2022)',
  url: ECSF_URL,
  license: ECSF_LICENSE,
  note: 'Profile titles and summary statements from ENISA ECSF v1 role profiles. French titles and summaries are our own translation, not ENISA text.',
  dimensions: [
    {
      id: 'ecsf',
      name: 'ECSF role profile',
      description: 'European job profiles from the ENISA European Cybersecurity Skills Framework.',
      translations: {
        fr: {
          name: 'Profil ECSF',
          description:
            'Profils métiers européens du cadre européen des compétences en cybersécurité de l’ENISA.',
        },
      },
    },
  ],
  values: Object.values(ECSF_PROFILES).map((p) => ({
    id: ecsfId(p.title),
    dimension: 'ecsf',
    label: p.title,
    description: p.summary,
    translations: { fr: { label: p.fr.title, description: p.fr.summary } },
  })),
};
