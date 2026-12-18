import type { CompetencyInput, FrameworkBundle } from '../types';
import { ECSF_LICENSE, ECSF_URL, ecsfProfileId, type EcsfProfile } from './ecsf';
import { ECSF_TREE } from './ecsfTree';
import { INDUSTRY_SCALE } from './levels';
import { slug } from './slug';

/** Knowledge (savoirs), know-how (savoir-faire) and soft skills (savoir-être). */
export const APTITUDES = ['knowledge', 'know-how', 'soft'] as const;
export type Aptitude = (typeof APTITUDES)[number];
export const aptitudeId = (a: Aptitude) => `aptitude.${a}`;

type Row = [Aptitude, string, string, EcsfProfile[]];

/**
 * ECSF key knowledge and key skills, verbatim from the ENISA role profiles (CC BY 4.0).
 * An item listed by several profiles appears once, tagged with each of them. Key skills
 * that are about people and conduct are marked as soft skills. French text is our own.
 */
const ITEMS: Row[] = [
  [
    'knowledge',
    'Advanced and persistent cyber threats (APT)',
    'Menaces persistantes avancées (APT)',
    ['cti'],
  ],
  [
    'knowledge',
    'Auditing standards, methodologies and frameworks',
    'Normes, méthodes et référentiels d’audit',
    ['auditor'],
  ],
  ['knowledge', 'Auditing-related certification', 'Certifications en audit', ['auditor']],
  [
    'knowledge',
    'Computer networks security',
    'Sécurité des réseaux informatiques',
    ['responder', 'cti', 'implementer', 'forensics', 'pentester'],
  ],
  [
    'knowledge',
    'Computer programming',
    'Programmation informatique',
    ['cti', 'implementer', 'pentester'],
  ],
  [
    'knowledge',
    'Computer Security Incident Response Teams (CSIRTs) operation',
    'Fonctionnement des équipes de réponse aux incidents de sécurité informatique (CSIRT)',
    ['responder'],
  ],
  [
    'knowledge',
    'Computer systems vulnerabilities',
    'Vulnérabilités des systèmes informatiques',
    ['responder', 'risk', 'forensics', 'pentester'],
  ],
  [
    'knowledge',
    'Conformity assessment standards, methodologies and frameworks',
    'Normes, méthodes et référentiels d’évaluation de la conformité',
    ['auditor'],
  ],
  [
    'knowledge',
    'Criminal investigation procedures, standards, methodologies and frameworks',
    'Procédures, normes, méthodes et référentiels d’enquête pénale',
    ['forensics'],
  ],
  [
    'knowledge',
    'Cross-domain and border-domain knowledge related to cybersecurity',
    'Connaissances transverses et connexes à la cybersécurité',
    ['cti'],
  ],
  ['knowledge', 'Cyber threat actors', 'Acteurs de la cybermenace', ['cti']],
  [
    'knowledge',
    'Cyber Threat Intelligence (CTI) sharing standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de partage du renseignement sur les cybermenaces (CTI)',
    ['cti'],
  ],
  [
    'knowledge',
    'Cyber threats',
    'Cybermenaces',
    ['responder', 'cti', 'architect', 'risk', 'forensics'],
  ],
  [
    'knowledge',
    'Cybersecurity attack procedures',
    'Modes opératoires des cyberattaques',
    ['responder', 'cti', 'forensics', 'pentester'],
  ],
  [
    'knowledge',
    'Cybersecurity awareness, education and training programme development',
    'Conception de programmes de sensibilisation, d’éducation et de formation à la cybersécurité',
    ['educator'],
  ],
  [
    'knowledge',
    'Cybersecurity controls and solutions',
    'Mesures et solutions de cybersécurité',
    ['cti', 'architect', 'auditor', 'educator', 'implementer', 'risk'],
  ],
  [
    'knowledge',
    'Cybersecurity education and training standards, methodologies and frameworks',
    'Normes, méthodes et référentiels d’éducation et de formation à la cybersécurité',
    ['educator'],
  ],
  ['knowledge', 'Cybersecurity maturity models', 'Modèles de maturité en cybersécurité', ['ciso']],
  ['knowledge', 'Cybersecurity policies', 'Politiques de cybersécurité', ['ciso', 'legal']],
  ['knowledge', 'Cybersecurity procedures', 'Procédures de cybersécurité', ['ciso']],
  [
    'knowledge',
    'Cybersecurity recommendations and best practices',
    'Recommandations et bonnes pratiques de cybersécurité',
    ['ciso', 'architect', 'educator', 'implementer', 'pentester'],
  ],
  [
    'knowledge',
    'Cybersecurity related laws, regulations and legislations',
    'Lois, règlements et législations en matière de cybersécurité',
    ['ciso', 'responder', 'legal', 'educator', 'forensics'],
  ],
  ['knowledge', 'Cybersecurity risks', 'Risques de cybersécurité', ['architect', 'risk']],
  [
    'knowledge',
    'Cybersecurity standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de cybersécurité',
    ['ciso', 'legal', 'architect', 'auditor', 'educator', 'researcher'],
  ],
  ['knowledge', 'Cybersecurity trends', 'Tendances de la cybersécurité', ['architect']],
  [
    'knowledge',
    'Cybersecurity-related certifications',
    'Certifications en cybersécurité',
    [
      'ciso',
      'responder',
      'cti',
      'architect',
      'auditor',
      'educator',
      'risk',
      'forensics',
      'pentester',
    ],
  ],
  [
    'knowledge',
    'Cybersecurity-related requirements analysis',
    'Analyse des exigences de cybersécurité',
    ['architect'],
  ],
  [
    'knowledge',
    'Cybersecurity-related research, development and innovation (RDI)',
    'Recherche, développement et innovation (RDI) en cybersécurité',
    ['researcher'],
  ],
  [
    'knowledge',
    'Cybersecurity-related technologies',
    'Technologies de cybersécurité',
    ['architect', 'implementer', 'risk'],
  ],
  [
    'knowledge',
    'Digital forensics analysis procedures',
    'Procédures d’analyse en investigation numérique',
    ['forensics'],
  ],
  [
    'knowledge',
    'Digital forensics recommendations and best practices',
    'Recommandations et bonnes pratiques en investigation numérique',
    ['forensics'],
  ],
  [
    'knowledge',
    'Digital forensics standards, methodologies and frameworks',
    'Normes, méthodes et référentiels d’investigation numérique',
    ['forensics'],
  ],
  [
    'knowledge',
    'Ethical cybersecurity organisation requirements',
    'Exigences éthiques pour une organisation de cybersécurité',
    ['ciso'],
  ],
  [
    'knowledge',
    'Incident handling communication procedures',
    'Procédures de communication lors du traitement des incidents',
    ['responder'],
  ],
  [
    'knowledge',
    'Incident handling recommendations and best practices',
    'Recommandations et bonnes pratiques de traitement des incidents',
    ['responder'],
  ],
  [
    'knowledge',
    'Incident handling standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de traitement des incidents',
    ['responder'],
  ],
  ['knowledge', 'Incident handling tools', 'Outils de traitement des incidents', ['responder']],
  [
    'knowledge',
    'Information technology (IT) and operational technology (OT) appliances',
    'Équipements informatiques (IT) et industriels (OT)',
    ['pentester'],
  ],
  [
    'knowledge',
    'Legacy cybersecurity procedures',
    'Procédures de cybersécurité historiques',
    ['architect'],
  ],
  [
    'knowledge',
    'Legal, regulatory and legislative compliance requirements, recommendations and best practices',
    'Exigences, recommandations et bonnes pratiques de conformité légale, réglementaire et législative',
    ['legal', 'architect', 'auditor'],
  ],
  [
    'knowledge',
    'Legal, regulatory and legislative requirements on releasing or using cybersecurity related technologies',
    'Exigences légales, réglementaires et législatives sur la diffusion ou l’usage des technologies de cybersécurité',
    ['researcher'],
  ],
  [
    'knowledge',
    'Malware analysis tools',
    'Outils d’analyse de logiciels malveillants',
    ['forensics'],
  ],
  ['knowledge', 'Management practices', 'Pratiques de management', ['ciso']],
  [
    'knowledge',
    "Monitoring, testing and evaluating cybersecurity controls' effectiveness",
    'Surveillance, test et évaluation de l’efficacité des mesures de cybersécurité',
    ['auditor', 'risk'],
  ],
  [
    'knowledge',
    'Multidiscipline aspect of cybersecurity',
    'Dimension pluridisciplinaire de la cybersécurité',
    ['researcher'],
  ],
  [
    'knowledge',
    'Offensive and defensive security practices',
    'Pratiques de sécurité offensive et défensive',
    ['implementer'],
  ],
  [
    'knowledge',
    'Offensive and defensive security procedures',
    'Procédures de sécurité offensive et défensive',
    ['pentester'],
  ],
  [
    'knowledge',
    'Operating systems security',
    'Sécurité des systèmes d’exploitation',
    ['responder', 'cti', 'implementer', 'forensics', 'pentester'],
  ],
  [
    'knowledge',
    'Pedagogical standards, methodologies and frameworks',
    'Normes, méthodes et référentiels pédagogiques',
    ['educator'],
  ],
  ['knowledge', 'Penetration testing procedures', 'Procédures de test d’intrusion', ['pentester']],
  [
    'knowledge',
    'Penetration testing standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de test d’intrusion',
    ['pentester'],
  ],
  ['knowledge', 'Penetration testing tools', 'Outils de test d’intrusion', ['pentester']],
  [
    'knowledge',
    'Privacy impact assessment standards, methodologies and frameworks',
    'Normes, méthodes et référentiels d’analyse d’impact relative à la protection des données',
    ['legal'],
  ],
  [
    'knowledge',
    'Privacy-by-design standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de protection des données dès la conception',
    ['architect'],
  ],
  [
    'knowledge',
    'Privacy-Enhancing Technologies (PET)',
    'Technologies renforçant la protection de la vie privée (PET)',
    ['architect'],
  ],
  ['knowledge', 'Resource management', 'Gestion des ressources', ['ciso']],
  [
    'knowledge',
    'Responsible information disclosure procedures',
    'Procédures de divulgation responsable',
    ['cti', 'researcher'],
  ],
  [
    'knowledge',
    'Risk management recommendations and best practices',
    'Recommandations et bonnes pratiques de gestion des risques',
    ['risk'],
  ],
  [
    'knowledge',
    'Risk management standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de gestion des risques',
    ['ciso', 'risk'],
  ],
  ['knowledge', 'Risk management tools', 'Outils de gestion des risques', ['risk']],
  [
    'knowledge',
    'Secure coding recommendations and best practices',
    'Recommandations et bonnes pratiques de développement sécurisé',
    ['implementer'],
  ],
  [
    'knowledge',
    'Secure development lifecycle',
    'Cycle de développement sécurisé',
    ['architect', 'implementer'],
  ],
  [
    'knowledge',
    'Secure Operation Centres (SOCs) operation',
    'Fonctionnement des centres opérationnels de sécurité (SOC)',
    ['responder'],
  ],
  [
    'knowledge',
    'Security architecture reference models',
    'Modèles de référence d’architecture de sécurité',
    ['architect'],
  ],
  ['knowledge', 'Testing procedures', 'Procédures de test', ['implementer', 'forensics']],
  [
    'knowledge',
    'Testing standards, methodologies and frameworks',
    'Normes, méthodes et référentiels de test',
    ['implementer'],
  ],
  [
    'knowledge',
    'Threat actors Tactics, Techniques and Procedures (TTPs)',
    'Tactiques, techniques et procédures (TTP) des acteurs de la menace',
    ['cti'],
  ],
  [
    'know-how',
    'Analyse and comply with cybersecurity-related laws, regulations and legislations',
    'Analyser et respecter les lois, règlements et législations en matière de cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Analyse and consolidate organisation’s quality and risk management practices',
    'Analyser et consolider les pratiques de qualité et de gestion des risques de l’organisation',
    ['risk'],
  ],
  [
    'know-how',
    'Analyse and implement cybersecurity policies, certifications, standards, methodologies and frameworks',
    'Analyser et mettre en œuvre les politiques, certifications, normes, méthodes et référentiels de cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Analyse business processes, assess and review software or hardware security, as well as technical and organisational controls',
    'Analyser les processus métier, évaluer et revoir la sécurité des logiciels ou du matériel ainsi que les mesures techniques et organisationnelles',
    ['auditor'],
  ],
  [
    'know-how',
    'Anticipate cybersecurity threats, needs and upcoming challenges',
    'Anticiper les menaces, les besoins et les défis à venir en cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Anticipate required changes to the organisation’s information security strategy and formulate new plans',
    'Anticiper les évolutions nécessaires de la stratégie de sécurité de l’information de l’organisation et formuler de nouveaux plans',
    ['ciso'],
  ],
  [
    'know-how',
    'Apply auditing tools and techniques',
    'Appliquer les outils et techniques d’audit',
    ['auditor'],
  ],
  [
    'know-how',
    'Assess and enhance an organisation’s cybersecurity posture',
    'Évaluer et renforcer la posture de cybersécurité d’une organisation',
    ['ciso'],
  ],
  [
    'know-how',
    'Assess the security and performance of solutions',
    'Évaluer la sécurité et la performance des solutions',
    ['implementer'],
  ],
  [
    'know-how',
    'Automate threat intelligence management procedures',
    'Automatiser les procédures de gestion du renseignement sur la menace',
    ['cti'],
  ],
  [
    'know-how',
    'Build a cybersecurity risk-aware environment',
    'Instaurer un environnement conscient des risques de cybersécurité',
    ['risk'],
  ],
  [
    'know-how',
    'Build resilience against points of failure across the architecture',
    'Renforcer la résilience face aux points de défaillance de l’architecture',
    ['architect'],
  ],
  [
    'know-how',
    'Carry out working-life practices of the data protection and privacy issues involved in the implementation of the organisational processes, finance and business strategy',
    'Appliquer au quotidien la protection des données et de la vie privée dans les processus de l’organisation, sa gestion financière et sa stratégie',
    ['legal'],
  ],
  [
    'know-how',
    'Collect information while preserving its integrity',
    'Collecter des informations en préservant leur intégrité',
    ['forensics'],
  ],
  [
    'know-how',
    'Collect, analyse and correlate cyber threat information originating from multiple sources',
    'Collecter, analyser et corréler des informations sur les cybermenaces issues de sources multiples',
    ['responder', 'cti'],
  ],
  [
    'know-how',
    'Collect, evaluate, maintain and protect auditing information',
    'Collecter, évaluer, tenir à jour et protéger les informations d’audit',
    ['auditor'],
  ],
  [
    'know-how',
    'Comprehensive understanding of the business strategy, models and products and ability to factor into legal, regulatory and standards’ requirements',
    'Comprendre en profondeur la stratégie, les modèles et les produits de l’entreprise et savoir les intégrer aux exigences légales, réglementaires et normatives',
    ['legal'],
  ],
  ['know-how', 'Conduct ethical hacking', 'Pratiquer le piratage éthique', ['pentester']],
  [
    'know-how',
    'Conduct technical analysis and reporting',
    'Mener des analyses techniques et en rendre compte',
    ['cti', 'pentester'],
  ],
  [
    'know-how',
    'Conduct user and business security requirements analysis',
    'Analyser les exigences de sécurité des utilisateurs et des métiers',
    ['architect'],
  ],
  [
    'know-how',
    'Conduct, monitor and review privacy impact assessments using standards, frameworks, acknowledged methodologies and tools',
    'Mener, suivre et revoir des analyses d’impact relatives à la protection des données à l’aide de normes, référentiels, méthodes reconnues et outils',
    ['legal'],
  ],
  [
    'know-how',
    'Configure solutions according to the organisation’s security policy',
    'Configurer les solutions conformément à la politique de sécurité de l’organisation',
    ['implementer'],
  ],
  [
    'know-how',
    'Coordinate the integration of security solutions',
    'Coordonner l’intégration des solutions de sécurité',
    ['architect'],
  ],
  [
    'know-how',
    'Decompose and analyse systems to develop security and privacy requirements and identify effective solutions',
    'Décomposer et analyser les systèmes pour définir des exigences de sécurité et de protection des données et identifier des solutions efficaces',
    ['architect', 'researcher'],
  ],
  [
    'know-how',
    'Decompose and analyse systems to identify weaknesses and ineffective controls',
    'Décomposer et analyser les systèmes pour identifier les faiblesses et les mesures inefficaces',
    ['auditor', 'researcher', 'pentester'],
  ],
  [
    'know-how',
    'Define and apply maturity models for cybersecurity management',
    'Définir et appliquer des modèles de maturité pour la gestion de la cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Design systems and architectures based on security and privacy by design and by defaults cybersecurity principles',
    'Concevoir des systèmes et des architectures selon les principes de sécurité et de protection des données dès la conception et par défaut',
    ['architect'],
  ],
  [
    'know-how',
    'Design, apply, monitor and review Information Security Management System (ISMS) either directly or by leading its outsourcing',
    'Concevoir, appliquer, surveiller et revoir un système de management de la sécurité de l’information (SMSI), directement ou en pilotant son externalisation',
    ['ciso'],
  ],
  [
    'know-how',
    'Design, develop and deliver learning programmes to cover cybersecurity needs',
    'Concevoir, développer et animer des programmes de formation répondant aux besoins en cybersécurité',
    ['educator'],
  ],
  [
    'know-how',
    'Develop and communicate, detailed and reasoned investigation reports',
    'Rédiger et communiquer des rapports d’enquête détaillés et argumentés',
    ['forensics'],
  ],
  [
    'know-how',
    'Develop code, scripts and programmes',
    'Développer du code, des scripts et des programmes',
    ['implementer', 'pentester'],
  ],
  [
    'know-how',
    'Develop cybersecurity exercises including simulations using cyber range environments',
    'Concevoir des exercices de cybersécurité, dont des simulations sur cyber range',
    ['educator'],
  ],
  [
    'know-how',
    'Develop evaluation programs for the awareness, training and education activities',
    'Concevoir des dispositifs d’évaluation des actions de sensibilisation, de formation et d’éducation',
    ['educator'],
  ],
  [
    'know-how',
    'Develop, champion and lead the execution of a cybersecurity strategy',
    'Élaborer, porter et piloter la mise en œuvre d’une stratégie de cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Draw cybersecurity architectural and functional specifications',
    'Rédiger les spécifications architecturales et fonctionnelles de cybersécurité',
    ['architect'],
  ],
  [
    'know-how',
    'Enable business assets owners, executives and other stakeholders to make risk-informed decisions to manage and mitigate risks',
    'Permettre aux propriétaires d’actifs, aux dirigeants et aux autres parties prenantes de prendre des décisions éclairées par les risques pour les gérer et les réduire',
    ['risk'],
  ],
  ['know-how', 'Establish a cybersecurity plan', 'Établir un plan de cybersécurité', ['ciso']],
  [
    'know-how',
    'Follow and practice auditing frameworks, standards and methodologies',
    'Suivre et appliquer les référentiels, normes et méthodes d’audit',
    ['auditor'],
  ],
  [
    'know-how',
    'Identify and exploit vulnerabilities',
    'Identifier et exploiter des vulnérabilités',
    ['pentester'],
  ],
  [
    'know-how',
    'Identify and select appropriate pedagogical approaches for the intended audience',
    'Identifier et choisir des approches pédagogiques adaptées au public visé',
    ['educator'],
  ],
  [
    'know-how',
    'Identify and solve cybersecurity-related issues',
    'Identifier et résoudre des problèmes de cybersécurité',
    ['ciso', 'implementer', 'researcher', 'pentester'],
  ],
  [
    'know-how',
    'Identify needs in cybersecurity awareness, training and education',
    'Identifier les besoins de sensibilisation, de formation et d’éducation en cybersécurité',
    ['educator'],
  ],
  [
    'know-how',
    'Identify non-cyber events with implications on cyber-related activities',
    'Identifier les événements non cyber ayant des conséquences sur les activités cyber',
    ['cti'],
  ],
  [
    'know-how',
    'Identify threat actors TTPs and campaigns',
    'Identifier les TTP et les campagnes des acteurs de la menace',
    ['cti'],
  ],
  [
    'know-how',
    'Identify, analyse and correlate cybersecurity events',
    'Identifier, analyser et corréler des événements de cybersécurité',
    ['forensics'],
  ],
  [
    'know-how',
    'Implement cybersecurity recommendations and best practices',
    'Mettre en œuvre les recommandations et bonnes pratiques de cybersécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Implement cybersecurity risk management frameworks, methodologies and guidelines and ensure compliance with regulations and standards',
    'Mettre en œuvre des référentiels, méthodes et lignes directrices de gestion des risques de cybersécurité et assurer la conformité aux règlements et aux normes',
    ['risk'],
  ],
  [
    'know-how',
    'Integrate cybersecurity solutions to the organisation’s infrastructure',
    'Intégrer des solutions de cybersécurité à l’infrastructure de l’organisation',
    ['implementer'],
  ],
  [
    'know-how',
    'Lead the development of appropriate cybersecurity and privacy policies and procedures that complement the business needs and legal requirements; further ensure its acceptance, comprehension and implementation and communicate it between the involved parties',
    'Piloter l’élaboration de politiques et procédures de cybersécurité et de protection des données adaptées aux besoins métier et aux exigences légales ; en assurer l’adhésion, la compréhension et l’application, et les diffuser auprès des parties concernées',
    ['legal'],
  ],
  ['know-how', 'Manage and analyse log files', 'Gérer et analyser des journaux', ['responder']],
  ['know-how', 'Manage cybersecurity resources', 'Gérer les ressources de cybersécurité', ['ciso']],
  [
    'know-how',
    'Model threats, actors and TTPs',
    'Modéliser les menaces, les acteurs et les TTP',
    ['cti'],
  ],
  [
    'know-how',
    'Monitor new advancements in cybersecurity-related technologies',
    'Assurer une veille sur les avancées des technologies de cybersécurité',
    ['researcher'],
  ],
  ['know-how', 'Perform social engineering', 'Pratiquer l’ingénierie sociale', ['pentester']],
  [
    'know-how',
    'Practice all technical, functional and operational aspects of cybersecurity incident handling and response',
    'Maîtriser tous les aspects techniques, fonctionnels et opérationnels du traitement et de la réponse aux incidents de cybersécurité',
    ['responder'],
  ],
  [
    'know-how',
    'Propose and manage risk-sharing options',
    'Proposer et gérer des options de partage des risques',
    ['risk'],
  ],
  [
    'know-how',
    'Propose cybersecurity architectures based on stakeholder’s needs and budget',
    'Proposer des architectures de cybersécurité selon les besoins et le budget des parties prenantes',
    ['architect'],
  ],
  [
    'know-how',
    'Provide training towards cybersecurity and data protection professional certifications',
    'Préparer aux certifications professionnelles en cybersécurité et en protection des données',
    ['educator'],
  ],
  [
    'know-how',
    'Review and enhance security documents, reports, SLAs and ensure the security objectives',
    'Revoir et améliorer les documents de sécurité, rapports et SLA, et garantir les objectifs de sécurité',
    ['ciso'],
  ],
  [
    'know-how',
    'Review codes assess their security',
    'Relire du code et en évaluer la sécurité',
    ['pentester'],
  ],
  [
    'know-how',
    'Select appropriate specifications, procedures and controls',
    'Choisir les spécifications, procédures et mesures appropriées',
    ['architect'],
  ],
  [
    'know-how',
    'Understand legal framework modifications implications to the organisation’s cybersecurity and data protection strategy and policies',
    'Comprendre les conséquences des évolutions du cadre juridique sur la stratégie et les politiques de cybersécurité et de protection des données de l’organisation',
    ['legal'],
  ],
  [
    'know-how',
    'Use and apply CTI platforms and tools',
    'Utiliser les plateformes et outils de CTI',
    ['cti'],
  ],
  [
    'know-how',
    'Use penetration testing tools effectively',
    'Utiliser efficacement les outils de test d’intrusion',
    ['pentester'],
  ],
  [
    'know-how',
    'Utilise existing cybersecurity-related training resources',
    'Exploiter les ressources de formation existantes en cybersécurité',
    ['educator'],
  ],
  [
    'know-how',
    'Work on operating systems, servers, clouds and relevant infrastructures',
    'Travailler sur les systèmes d’exploitation, serveurs, clouds et infrastructures associées',
    ['responder'],
  ],
  [
    'soft',
    'Audit with integrity, being impartial and independent',
    'Auditer avec intégrité, en toute impartialité et indépendance',
    ['auditor'],
  ],
  [
    'soft',
    'Collaborate with other team members and colleagues',
    'Collaborer avec les membres de l’équipe et les collègues',
    ['legal', 'cti', 'implementer', 'researcher'],
  ],
  [
    'soft',
    'Communicate, coordinate and cooperate with internal and external stakeholders',
    'Communiquer, se coordonner et coopérer avec les parties prenantes internes et externes',
    ['ciso', 'cti'],
  ],
  [
    'soft',
    'Communicate, explain and adapt legal and regulatory requirements and business needs',
    'Communiquer, expliquer et concilier exigences légales et réglementaires et besoins métier',
    ['auditor'],
  ],
  [
    'soft',
    'Communicate, present and report to relevant stakeholders',
    'Communiquer, présenter et rendre compte aux parties prenantes concernées',
    ['responder', 'cti', 'architect', 'educator', 'implementer', 'researcher', 'risk', 'pentester'],
  ],
  [
    'soft',
    'Explain and communicate data protection and privacy topics to stakeholders and users',
    'Expliquer et communiquer les sujets de protection des données et de la vie privée aux parties prenantes et aux utilisateurs',
    ['legal'],
  ],
  [
    'soft',
    'Explain and present digital evidence in a simple, straightforward and easy to understand way',
    'Expliquer et présenter des preuves numériques de façon simple, directe et compréhensible',
    ['forensics'],
  ],
  [
    'soft',
    'Generate new ideas and transfer theory into practice',
    'Produire des idées nouvelles et passer de la théorie à la pratique',
    ['researcher'],
  ],
  [
    'soft',
    'Guide and communicate with implementers and IT/OT personnel',
    'Guider les équipes de mise en œuvre et le personnel IT/OT et communiquer avec eux',
    ['architect'],
  ],
  [
    'soft',
    'Influence an organisation’s cybersecurity culture',
    'Faire évoluer la culture de cybersécurité d’une organisation',
    ['ciso'],
  ],
  [
    'soft',
    'Motivate and encourage people',
    'Motiver et encourager les personnes',
    ['ciso', 'educator'],
  ],
  [
    'soft',
    'Organise and work in a systematic and deterministic way based on evidence',
    'S’organiser et travailler de façon méthodique et rigoureuse, à partir de preuves',
    ['auditor'],
  ],
  [
    'soft',
    'Think creatively and outside the box',
    'Faire preuve de créativité et sortir des sentiers battus',
    ['pentester'],
  ],
  [
    'soft',
    'Understand, practice and adhere to ethical requirements and standards',
    'Comprendre, appliquer et respecter les exigences et normes éthiques',
    ['legal'],
  ],
  [
    'soft',
    'Work ethically and independently; not influenced and biased by internal or external actors',
    'Travailler de façon éthique et indépendante, sans influence ni parti pris d’acteurs internes ou externes',
    ['forensics'],
  ],
  ['soft', 'Work under pressure', 'Travailler sous pression', ['responder']],
];

const PREFIX: Record<Aptitude, string> = { knowledge: 'k', 'know-how': 's', soft: 'b' };

/** Stable id: kind and the first words of the English text. */
export function ecsfItemId(aptitude: Aptitude, text: string): string {
  const words = slug(text).split('-');
  let id = '';
  for (const w of words) {
    if (id && id.length + w.length + 1 > 60) break;
    id = id ? `${id}-${w}` : w;
  }
  return `ecsf.${PREFIX[aptitude]}.${id}`;
}

const SHORT: Record<string, Aptitude> = { k: 'knowledge', s: 'know-how', b: 'soft' };

/** Resolves "k:Start of the text" to an item id: the exact text, or the only one it starts. */
export function ecsfRef(ref: string): string {
  const [kind = '', ...rest] = ref.split(':');
  const start = rest.join(':');
  const aptitude = SHORT[kind];
  const same = ITEMS.filter(([a]) => a === aptitude);
  const exact = same.filter(([, name]) => name === start);
  const found = exact.length ? exact : same.filter(([, name]) => name.startsWith(start));
  if (found.length !== 1) throw new Error(`ECSF tree: ${ref} matches ${found.length} items`);
  return ecsfItemId(found[0]![0], found[0]![1]);
}

const links = new Map(
  ECSF_TREE.map(([item, parent, ...buildsOn]) => [
    ecsfRef(item),
    { parent: parent ? ecsfRef(parent) : undefined, buildsOn: buildsOn.map(ecsfRef) },
  ]),
);

const competencies: CompetencyInput[] = ITEMS.map(([aptitude, name, fr, profiles]) => {
  const id = ecsfItemId(aptitude, name);
  const link = links.get(id);
  return {
    id,
    name,
    tags: [aptitudeId(aptitude), ...profiles.map(ecsfProfileId)],
    levels: INDUSTRY_SCALE.steps.length,
    scale: INDUSTRY_SCALE.id,
    // null clears a link an earlier version had
    parent: link?.parent ?? null,
    buildsOn: link?.buildsOn.length ? link.buildsOn : null,
    translations: { fr: { name: fr } },
  };
});

export const ecsfSkills: FrameworkBundle = {
  id: 'ecsf-skills',
  name: 'ECSF key skills and knowledge',
  version: '1.1 (2022), 5 levels, tree, hours',
  url: ECSF_URL,
  license: ECSF_LICENSE,
  note: 'Key knowledge and key skills of the 12 ECSF role profiles, as aptitudes teachers rate in live sessions. Soft skills are the key skills about people and conduct, as we classed them. The tree and the order in which items build on each other are our reading: ECSF gives none, and they only recommend. French text is our own translation, not ENISA text.',
  requires: ['ecsf'],
  dimensions: [
    {
      id: 'aptitude',
      name: 'Aptitude type',
      description: 'Knowledge, know-how or soft skill.',
      translations: {
        fr: { name: 'Type d’aptitude', description: 'Savoir, savoir-faire ou savoir-être.' },
      },
    },
  ],
  values: [
    {
      id: aptitudeId('knowledge'),
      dimension: 'aptitude',
      label: 'Knowledge',
      description: 'What a person knows: concepts, standards, threats, tools.',
      translations: {
        fr: {
          label: 'Savoirs',
          description: 'Ce que la personne connaît : notions, normes, menaces, outils.',
        },
      },
    },
    {
      id: aptitudeId('know-how'),
      dimension: 'aptitude',
      label: 'Know-how',
      description: 'What a person can do: technical and methodical skills.',
      translations: {
        fr: {
          label: 'Savoir-faire',
          description: 'Ce que la personne sait faire : compétences techniques et méthodes.',
        },
      },
    },
    {
      id: aptitudeId('soft'),
      dimension: 'aptitude',
      label: 'Soft skills',
      description: 'How a person works with others and conducts themselves.',
      translations: {
        fr: {
          label: 'Savoir-être',
          description: 'Comment la personne travaille avec les autres et se conduit.',
        },
      },
    },
  ],
  scales: [INDUSTRY_SCALE],
  competencies,
};
