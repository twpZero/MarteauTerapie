import type { EcsfProfile } from './ecsf';

/** English (ENISA's words) and French (our translation). */
export type Text = [en: string, fr: string];

export interface Deliverable {
  title: Text;
  description: Text;
  /**
   * The parts a learner can produce one at a time. Our breakdown, from common practice
   * (the incident response phases are ENISA's own); not ENISA text.
   */
  parts: Text[];
}

export interface ProfileWork {
  deliverables: Deliverable[];
  tasks: Text[];
}

/**
 * The real work of the 12 ECSF role profiles: their deliverables, from the deliverables
 * library, and their main tasks, verbatim from ENISA's European Cybersecurity Skills
 * Framework role profiles (2022, CC BY 4.0). French text and deliverable parts are ours.
 */
export const ECSF_WORK: Record<EcsfProfile, ProfileWork> = {
  ciso: {
    deliverables: [
      {
        title: ['Cybersecurity Strategy', 'Stratégie de cybersécurité'],
        description: [
          'Cybersecurity Strategy is a plan of actions designed to improve the security and resilience of an organisation’s infrastructures and services.',
          'Plan d’actions conçu pour améliorer la sécurité et la résilience des infrastructures et des services d’une organisation.',
        ],
        parts: [
          ['Context and business objectives', 'Contexte et objectifs métier'],
          ['Current posture and target state', 'Situation actuelle et cible'],
          ['Priorities and roadmap', 'Priorités et feuille de route'],
          ['Resources, budget and indicators', 'Moyens, budget et indicateurs'],
        ],
      },
      {
        title: ['Cybersecurity Policy', 'Politique de cybersécurité'],
        description: [
          'A policy listing rules to ensure the organisation’s cybersecurity.',
          'Politique qui fixe les règles garantissant la cybersécurité de l’organisation.',
        ],
        parts: [
          ['Scope and objectives', 'Périmètre et objectifs'],
          ['Roles and responsibilities', 'Rôles et responsabilités'],
          [
            'Rules by domain (access, data, devices, suppliers)',
            'Règles par domaine (accès, données, postes, fournisseurs)',
          ],
          ['Exceptions, sanctions and review', 'Dérogations, sanctions et révision'],
        ],
      },
    ],
    tasks: [
      [
        'Define, implement, communicate and maintain cybersecurity goals, requirements, strategies, policies, aligned with the business strategy to support the organisational objectives',
        'Définir, mettre en œuvre, communiquer et maintenir les objectifs, exigences, stratégies et politiques de cybersécurité, alignés sur la stratégie métier au service des objectifs de l’organisation',
      ],
      [
        'Prepare and present cybersecurity vision, strategies and policies for approval by the senior management of the organisation and ensure their execution',
        'Préparer et présenter la vision, les stratégies et les politiques de cybersécurité pour approbation par la direction, et veiller à leur exécution',
      ],
      [
        'Supervise the application and improvement of the Information Security Management System (ISMS)',
        'Superviser l’application et l’amélioration du système de management de la sécurité de l’information (SMSI)',
      ],
      [
        'Educate senior management about cybersecurity risks, threats and their impact to the organisation',
        'Sensibiliser la direction aux risques et menaces cyber et à leur impact sur l’organisation',
      ],
      [
        'Ensure the senior management approves the cybersecurity risks of the organisation',
        'Faire approuver par la direction les risques de cybersécurité de l’organisation',
      ],
      ['Develop cybersecurity plans', 'Élaborer les plans de cybersécurité'],
      [
        'Develop relationships with cybersecurity-related authorities and communities',
        'Développer les relations avec les autorités et les communautés de la cybersécurité',
      ],
      [
        'Report cybersecurity incidents, risks, findings to the senior management',
        'Rendre compte à la direction des incidents, risques et constats de cybersécurité',
      ],
      [
        'Monitor advancement in cybersecurity',
        'Assurer une veille sur les avancées de la cybersécurité',
      ],
      [
        'Secure resources to implement the cybersecurity strategy',
        'Obtenir les moyens de mettre en œuvre la stratégie de cybersécurité',
      ],
      [
        'Negotiate the cybersecurity budget with the senior management',
        'Négocier le budget de cybersécurité avec la direction',
      ],
      [
        'Ensure the organisation’s resiliency to cyber incidents',
        'Assurer la résilience de l’organisation face aux incidents cyber',
      ],
      [
        'Manage continuous capacity building within the organisation',
        'Piloter le développement continu des compétences dans l’organisation',
      ],
      [
        'Review, plan and allocate appropriate cybersecurity resources',
        'Revoir, planifier et allouer les ressources de cybersécurité adaptées',
      ],
    ],
  },
  responder: {
    deliverables: [
      {
        title: ['Incident Response Plan', 'Plan de réponse aux incidents'],
        description: [
          'A set of documented procedures detailing the steps that should be taken in each phase of an incident response (Preparation, Detection and Analysis, Containment, Eradication and Recovery, Post-Incident Activity).',
          'Ensemble de procédures documentées détaillant les étapes à suivre à chaque phase de la réponse à incident (préparation, détection et analyse, confinement, éradication et rétablissement, activités post-incident).',
        ],
        parts: [
          ['Preparation', 'Préparation'],
          ['Detection and Analysis', 'Détection et analyse'],
          ['Containment, Eradication and Recovery', 'Confinement, éradication et rétablissement'],
          ['Post-Incident Activity', 'Activités post-incident'],
        ],
      },
      {
        title: ['Cyber Incident Report', 'Rapport d’incident cyber'],
        description: [
          'A report providing details on one or more cyber incidents.',
          'Rapport détaillant un ou plusieurs incidents cyber.',
        ],
        parts: [
          ['Summary and timeline', 'Synthèse et chronologie'],
          ['Impact and affected assets', 'Impact et actifs touchés'],
          [
            'Root cause and indicators of compromise',
            'Cause première et indicateurs de compromission',
          ],
          ['Actions taken and recommendations', 'Actions menées et recommandations'],
        ],
      },
    ],
    tasks: [
      [
        'Contribute to the development, maintenance and assessment of the Incident Response Plan',
        'Contribuer à l’élaboration, à la mise à jour et à l’évaluation du plan de réponse aux incidents',
      ],
      [
        'Develop, implement and assess procedures related to incident handling',
        'Élaborer, mettre en œuvre et évaluer les procédures de traitement des incidents',
      ],
      [
        'Identify, analyse, mitigate and communicate cybersecurity incidents',
        'Identifier, analyser, atténuer et communiquer les incidents de cybersécurité',
      ],
      [
        'Assess and manage technical vulnerabilities',
        'Évaluer et gérer les vulnérabilités techniques',
      ],
      [
        'Measure cybersecurity incidents detection and response effectiveness',
        'Mesurer l’efficacité de la détection et de la réponse aux incidents',
      ],
      [
        'Evaluate the resilience of the cybersecurity controls and mitigation actions taken after a cybersecurity or data breach incident',
        'Évaluer la résilience des mesures de sécurité et des actions d’atténuation prises après un incident ou une violation de données',
      ],
      [
        'Adopt and develop incident handling testing techniques',
        'Adopter et développer des techniques de test du traitement des incidents',
      ],
      [
        'Establish procedures for incident results analysis and incident handling reporting',
        'Établir les procédures d’analyse des incidents et de compte rendu de leur traitement',
      ],
      [
        'Document incident results analysis and incident handling actions',
        'Documenter l’analyse des incidents et les actions de traitement',
      ],
      [
        'Cooperate with Secure Operation Centres (SOCs) and Computer Security Incident Response Teams (CSIRTs)',
        'Coopérer avec les centres opérationnels de sécurité (SOC) et les équipes de réponse aux incidents (CSIRT)',
      ],
      [
        'Cooperate with key personnel for reporting of security incidents according to applicable legal framework',
        'Coopérer avec les personnes clés pour signaler les incidents de sécurité selon le cadre légal applicable',
      ],
    ],
  },
  legal: {
    deliverables: [
      {
        title: ['Compliance Manual', 'Manuel de conformité'],
        description: [
          'A manual providing a thorough understanding of the regulatory compliance obligations of an organisation. It may include internal policies or procedures to ensure compliance with laws, regulations and/or standards.',
          'Manuel donnant une compréhension complète des obligations réglementaires d’une organisation. Il peut inclure les politiques ou procédures internes qui assurent le respect des lois, règlements et normes.',
        ],
        parts: [
          ['Applicable laws, regulations and standards', 'Lois, règlements et normes applicables'],
          ['Obligations mapped to processes', 'Obligations rapportées aux processus'],
          ['Internal policies and procedures', 'Politiques et procédures internes'],
          ['Roles and compliance controls', 'Rôles et contrôles de conformité'],
        ],
      },
      {
        title: ['Compliance Report', 'Rapport de conformité'],
        description: [
          'A report presenting the current state of the compliance posture of an organisation.',
          'Rapport présentant l’état actuel de la conformité d’une organisation.',
        ],
        parts: [
          ['Scope and reference requirements', 'Périmètre et exigences de référence'],
          ['State of each requirement', 'État de chaque exigence'],
          ['Compliance gaps', 'Écarts de conformité'],
          ['Remediation plan', 'Plan de mise en conformité'],
        ],
      },
    ],
    tasks: [
      [
        'Ensure compliance with and provide legal advice and guidance on data privacy and data protection standards, laws and regulations',
        'Assurer le respect des normes, lois et règlements sur la vie privée et la protection des données, et conseiller à leur sujet',
      ],
      [
        'Identify and document compliance gaps',
        'Identifier et documenter les écarts de conformité',
      ],
      [
        'Conduct privacy impact assessments and develop, maintain, communicate and train upon the privacy policies, procedures',
        'Mener des analyses d’impact sur la vie privée et élaborer, maintenir, communiquer et former aux politiques et procédures de protection des données',
      ],
      [
        'Enforce and advocate organisation’s data privacy and protection program',
        'Faire appliquer et promouvoir le programme de protection des données de l’organisation',
      ],
      [
        'Ensure that data owners, holders, controllers, processors, subjects, internal or external partners and entities are informed about their data protection rights, obligations and responsibilities',
        'Informer propriétaires, détenteurs, responsables de traitement, sous-traitants, personnes concernées et partenaires de leurs droits, obligations et responsabilités en matière de protection des données',
      ],
      [
        'Act as a key contact point to handle queries and complaints regarding data processing',
        'Être le point de contact pour les demandes et réclamations sur les traitements de données',
      ],
      [
        'Assist in designing, implementing, auditing and compliance testing activities in order to ensure cybersecurity and privacy compliance',
        'Contribuer à concevoir, mettre en œuvre et auditer les activités de contrôle de conformité en cybersécurité et protection des données',
      ],
      [
        'Monitor audits and data protection related training activities',
        'Suivre les audits et les formations à la protection des données',
      ],
      [
        'Cooperate and share information with authorities and professional groups',
        'Coopérer et partager l’information avec les autorités et les groupes professionnels',
      ],
      [
        'Contribute to the development of the organisation’s cybersecurity strategy, policy and procedures',
        'Contribuer à l’élaboration de la stratégie, de la politique et des procédures de cybersécurité de l’organisation',
      ],
      [
        'Develop and propose staff awareness training to achieve compliance and foster a culture of data protection within the organization',
        'Concevoir et proposer des formations de sensibilisation du personnel pour atteindre la conformité et ancrer une culture de protection des données',
      ],
      [
        'Manage legal aspects of information security responsibilities and third-party relations',
        'Gérer les aspects juridiques des responsabilités en sécurité de l’information et des relations avec les tiers',
      ],
    ],
  },
  cti: {
    deliverables: [
      {
        title: [
          'Cyber Threat Intelligence Manual (or Handbook)',
          'Manuel de renseignement sur la menace cyber',
        ],
        description: [
          'A manual presenting tools and/or methodologies for cyber threat intelligence gathering and/or sharing.',
          'Manuel présentant les outils et méthodes de collecte et de partage du renseignement sur la menace cyber.',
        ],
        parts: [
          ['Intelligence requirements', 'Besoins en renseignement'],
          ['Sources and collection', 'Sources et collecte'],
          ['Analysis methods and tools', 'Méthodes et outils d’analyse'],
          ['Sharing and dissemination', 'Partage et diffusion'],
        ],
      },
      {
        title: ['Cyber Threat Report', 'Rapport sur la menace cyber'],
        description: [
          'A report identifying prime threats, major trends observed with respect to threats, threat actors and/or attack techniques. The report may also include relevant mitigation measures.',
          'Rapport identifiant les principales menaces et les grandes tendances observées sur les menaces, les acteurs et les techniques d’attaque. Il peut aussi proposer des mesures d’atténuation.',
        ],
        parts: [
          ['Prime threats and trends', 'Principales menaces et tendances'],
          ['Threat actors and their techniques', 'Acteurs de la menace et leurs techniques'],
          ['Exposure of the organisation', 'Exposition de l’organisation'],
          ['Mitigation measures', 'Mesures d’atténuation'],
        ],
      },
    ],
    tasks: [
      [
        "Develop, implement and manage the organisation's cyber threat intelligence strategy",
        'Élaborer, mettre en œuvre et piloter la stratégie de renseignement sur la menace de l’organisation',
      ],
      [
        'Develop plans and procedures to manage threat intelligence',
        'Élaborer les plans et procédures de gestion du renseignement sur la menace',
      ],
      [
        'Translate business requirements into Intelligence Requirements',
        'Traduire les besoins métier en besoins en renseignement',
      ],
      [
        'Implement threat intelligence collection, analysis and production of actionable intelligence and dissemination to security stakeholders',
        'Mettre en œuvre la collecte et l’analyse du renseignement, produire un renseignement exploitable et le diffuser aux acteurs de la sécurité',
      ],
      [
        'Identify and assess cyber threat actors targeting the organisation',
        'Identifier et évaluer les acteurs de la menace qui ciblent l’organisation',
      ],
      [
        'Identify, monitor and assess the Tactics, Techniques and Procedures (TTPs) used by cyber threat actors by analysing open-source and proprietary data, information and intelligence',
        'Identifier, suivre et évaluer les tactiques, techniques et procédures (TTP) des attaquants en analysant des données et du renseignement ouverts et propriétaires',
      ],
      [
        'Produce actionable reports based on threat intelligence data',
        'Produire des rapports exploitables à partir des données de renseignement',
      ],
      [
        'Elaborate and advise on mitigation plans at the tactical, operational and strategic level',
        'Élaborer des plans d’atténuation et conseiller aux niveaux tactique, opérationnel et stratégique',
      ],
      [
        'Coordinate with stakeholders to share and consume intelligence on relevant cyber threats',
        'Se coordonner avec les parties prenantes pour partager et exploiter le renseignement sur les menaces pertinentes',
      ],
      [
        'Leverage intelligence data to support and assist with threat modelling, recommendations for Risk Mitigation and cyber threat hunting',
        'S’appuyer sur le renseignement pour la modélisation des menaces, les recommandations de réduction des risques et la chasse aux menaces',
      ],
      [
        'Articulate and communicate intelligence openly and publicly at all levels',
        'Formuler et communiquer le renseignement ouvertement, à tous les niveaux',
      ],
      [
        'Convey the proper security severity by explaining the risk exposure and its consequences to non-technical stakeholders',
        'Faire comprendre la gravité réelle en expliquant l’exposition au risque et ses conséquences à des interlocuteurs non techniques',
      ],
    ],
  },
  architect: {
    deliverables: [
      {
        title: ['Cybersecurity Architecture Diagram', 'Schéma d’architecture de cybersécurité'],
        description: [
          'A visual representation of an organisation’s cybersecurity system architecture used to protect assets against cyber-attacks.',
          'Représentation visuelle de l’architecture de sécurité d’une organisation, qui protège ses actifs contre les cyberattaques.',
        ],
        parts: [
          ['Assets and trust zones', 'Actifs et zones de confiance'],
          ['Data flows and interfaces', 'Flux de données et interfaces'],
          ['Security components and controls', 'Composants et mesures de sécurité'],
          ['Assumptions and residual risks', 'Hypothèses et risques résiduels'],
        ],
      },
      {
        title: ['Cybersecurity Requirements Report', 'Rapport d’exigences de cybersécurité'],
        description: [
          'A report listing a set of requirements needed for ensuring the cybersecurity of a system.',
          'Rapport listant les exigences nécessaires pour assurer la cybersécurité d’un système.',
        ],
        parts: [
          ['System context and assets', 'Contexte du système et actifs'],
          ['Security and privacy requirements', 'Exigences de sécurité et de vie privée'],
          ['Traceability to risks and standards', 'Traçabilité vers les risques et les normes'],
          ['Acceptance criteria', 'Critères d’acceptation'],
        ],
      },
    ],
    tasks: [
      [
        'Design and propose a secure architecture to implement the organisation’s strategy',
        'Concevoir et proposer une architecture sécurisée pour mettre en œuvre la stratégie de l’organisation',
      ],
      [
        'Develop organisation’s cybersecurity architecture to address security and privacy requirements',
        'Développer l’architecture de cybersécurité de l’organisation pour répondre aux exigences de sécurité et de vie privée',
      ],
      [
        'Produce architectural documentation and specifications',
        'Produire la documentation et les spécifications d’architecture',
      ],
      [
        'Present high-level security architecture design to stakeholders',
        'Présenter aux parties prenantes la conception générale de l’architecture de sécurité',
      ],
      [
        'Establish a secure environment during the development lifecycle of systems, services and products',
        'Mettre en place un environnement sécurisé tout au long du cycle de développement des systèmes, services et produits',
      ],
      [
        'Coordinate the development, integration and maintenance of cybersecurity components ensuring the cybersecurity specifications',
        'Coordonner le développement, l’intégration et la maintenance des composants de sécurité dans le respect des spécifications',
      ],
      [
        'Analyse and evaluate the cybersecurity of the organisation’s architecture',
        'Analyser et évaluer la cybersécurité de l’architecture de l’organisation',
      ],
      [
        'Assure the security of the solution architectures through security reviews and certification',
        'Garantir la sécurité des architectures de solutions par des revues de sécurité et la certification',
      ],
      [
        'Collaborate with other teams and colleagues',
        'Collaborer avec les autres équipes et collègues',
      ],
      [
        'Evaluate the impact of cybersecurity solutions on the design and performance of the organisation’s architecture',
        'Évaluer l’impact des solutions de sécurité sur la conception et les performances de l’architecture',
      ],
      [
        'Adapt the organisation’s architecture to emerging threats',
        'Adapter l’architecture de l’organisation aux menaces émergentes',
      ],
      [
        'Assess the implemented architecture to maintain an appropriate level of security',
        'Évaluer l’architecture en place pour maintenir un niveau de sécurité adapté',
      ],
    ],
  },
  auditor: {
    deliverables: [
      {
        title: ['Cybersecurity Audit Plan', 'Plan d’audit de cybersécurité'],
        description: [
          'A plan that presents the overall strategy and the procedures an auditor will follow to conduct a cybersecurity audit.',
          'Plan présentant la stratégie d’ensemble et les procédures que l’auditeur suivra pour mener un audit de cybersécurité.',
        ],
        parts: [
          ['Scope, objectives and criteria', 'Périmètre, objectifs et critères'],
          ['Frameworks, standards and methodology', 'Référentiels, normes et méthode'],
          ['Procedures and audit tests', 'Procédures et tests d’audit'],
          ['Schedule and evidence to collect', 'Calendrier et preuves à recueillir'],
        ],
      },
      {
        title: ['Cybersecurity Audit Report', 'Rapport d’audit de cybersécurité'],
        description: [
          'A report providing a thorough understanding of the level of security of a system, assessing its cybersecurity strengths and weaknesses. It may also provide remediation actions to improve the overall cybersecurity of the system.',
          'Rapport donnant une compréhension complète du niveau de sécurité d’un système, de ses forces et de ses faiblesses. Il peut aussi proposer des actions correctives pour améliorer sa sécurité.',
        ],
        parts: [
          ['Scope and method', 'Périmètre et méthode'],
          ['Findings and evidence', 'Constats et preuves'],
          ['Strengths and weaknesses', 'Forces et faiblesses'],
          ['Remediation actions', 'Actions correctives'],
        ],
      },
    ],
    tasks: [
      [
        "Develop the organisation's auditing policy, procedures, standards and guidelines",
        'Élaborer la politique, les procédures, les normes et les lignes directrices d’audit de l’organisation',
      ],
      [
        'Establish the methodologies and practices used for systems auditing',
        'Définir les méthodes et pratiques d’audit des systèmes',
      ],
      [
        'Establish the target environment and manage auditing activities',
        'Définir l’environnement cible et piloter les activités d’audit',
      ],
      [
        'Define audit scope, objectives and criteria to audit against',
        'Définir le périmètre, les objectifs et les critères de l’audit',
      ],
      [
        'Develop an audit plan describing the frameworks, standards, methodology, procedures and auditing tests',
        'Élaborer un plan d’audit décrivant les référentiels, normes, méthodes, procédures et tests d’audit',
      ],
      [
        'Review target of evaluation, security objectives and requirements based on the risk profile',
        'Examiner la cible d’évaluation, les objectifs et les exigences de sécurité au regard du profil de risque',
      ],
      [
        'Audit compliance with cybersecurity-related applicable laws and regulations',
        'Auditer la conformité aux lois et règlements de cybersécurité applicables',
      ],
      [
        'Audit conformity with cybersecurity-related applicable standards',
        'Auditer la conformité aux normes de cybersécurité applicables',
      ],
      [
        'Execute the audit plan and collect evidence and measurements',
        'Exécuter le plan d’audit et recueillir preuves et mesures',
      ],
      [
        'Maintain and protect the integrity of audit records',
        'Préserver et protéger l’intégrité des enregistrements d’audit',
      ],
      [
        'Develop and communicate conformity assessment, assurance, audit, certification and maintenance reports',
        'Rédiger et communiquer les rapports d’évaluation de conformité, d’assurance, d’audit, de certification et de suivi',
      ],
      ['Monitor risk remediation activities', 'Suivre les actions de traitement des risques'],
    ],
  },
  educator: {
    deliverables: [
      {
        title: [
          'Cybersecurity Awareness Program',
          'Programme de sensibilisation à la cybersécurité',
        ],
        description: [
          'A program of activities to raise awareness on cybersecurity-related issues (e.g. lectures on attacks and threats) helping organisations prevent and mitigate related cybersecurity risks.',
          'Programme d’activités de sensibilisation aux enjeux de cybersécurité (par exemple des conférences sur les attaques et les menaces) qui aide les organisations à prévenir et réduire les risques.',
        ],
        parts: [
          ['Audiences and needs', 'Publics et besoins'],
          ['Key messages and topics', 'Messages clés et thèmes'],
          ['Activities and calendar', 'Activités et calendrier'],
          ['Measuring effectiveness', 'Mesure de l’efficacité'],
        ],
      },
      {
        title: ['Cybersecurity Training Material', 'Supports de formation en cybersécurité'],
        description: [
          'Material providing explaining cybersecurity-related concepts, methodologies and tools for training or upskilling individuals. It might include Handbooks for teachers, Toolsets for students and/or Virtual Images to support hands on training sessions.',
          'Supports expliquant des notions, méthodes et outils de cybersécurité pour former ou faire monter en compétences. Ils peuvent comprendre des guides pour l’enseignant, des boîtes à outils pour les apprenants et des images virtuelles pour les travaux pratiques.',
        ],
        parts: [
          ['Learning objectives', 'Objectifs pédagogiques'],
          ['Handbook for teachers', 'Guide de l’enseignant'],
          ['Toolset for learners', 'Boîte à outils de l’apprenant'],
          ['Hands-on environment', 'Environnement de travaux pratiques'],
        ],
      },
    ],
    tasks: [
      [
        'Develop, update and deliver cybersecurity and data protection curricula and educational material for training and awareness based on content, method, tools, trainees need',
        'Concevoir, mettre à jour et dispenser des cursus et supports de formation et de sensibilisation en cybersécurité et protection des données, selon le contenu, la méthode, les outils et les besoins des apprenants',
      ],
      [
        'Organise, design and deliver cybersecurity and data protection awareness-raising activities, seminars, courses, practical training',
        'Organiser, concevoir et animer des actions de sensibilisation, séminaires, cours et travaux pratiques en cybersécurité et protection des données',
      ],
      [
        'Monitor, evaluate and report training effectiveness',
        'Suivre, évaluer et rendre compte de l’efficacité des formations',
      ],
      [
        'Evaluate and report trainee’s performance',
        'Évaluer les résultats des apprenants et en rendre compte',
      ],
      [
        'Finding new approaches for education, training and awareness-raising',
        'Trouver de nouvelles approches d’enseignement, de formation et de sensibilisation',
      ],
      [
        'Design, develop and deliver cybersecurity simulations, virtual labs or cyber range environments',
        'Concevoir, développer et animer des simulations, laboratoires virtuels ou cyber ranges',
      ],
      [
        'Provide guidance on cybersecurity certification programs for individuals',
        'Orienter les personnes vers les certifications professionnelles en cybersécurité',
      ],
      [
        'Continuously maintain and enhance expertise; encourage and empower continuous enhancement of cybersecurity capacities and capabilities building',
        'Entretenir et développer son expertise en continu ; encourager et soutenir le développement continu des capacités en cybersécurité',
      ],
    ],
  },
  implementer: {
    deliverables: [
      {
        title: ['Cybersecurity Solutions', 'Solutions de cybersécurité'],
        description: [
          'Cybersecurity solutions might include tools and services that aim to protect organizations against cyber-attacks.',
          'Outils et services qui visent à protéger les organisations contre les cyberattaques.',
        ],
        parts: [
          ['Requirements and design', 'Besoins et conception'],
          ['Secure configuration', 'Configuration sécurisée'],
          ['Tests and validation', 'Tests et validation'],
          ['Operating and maintenance guide', 'Guide d’exploitation et de maintenance'],
        ],
      },
    ],
    tasks: [
      [
        'Develop, implement, maintain, upgrade, test cybersecurity products',
        'Développer, déployer, maintenir, faire évoluer et tester des produits de cybersécurité',
      ],
      [
        'Provide cybersecurity-related support to users and customers',
        'Apporter un support en cybersécurité aux utilisateurs et aux clients',
      ],
      [
        'Integrate cybersecurity solutions and ensure their sound operation',
        'Intégrer des solutions de cybersécurité et assurer leur bon fonctionnement',
      ],
      [
        'Securely configure systems, services and products',
        'Configurer de façon sécurisée les systèmes, services et produits',
      ],
      [
        'Maintain and upgrade the security of systems, services and products',
        'Maintenir et renforcer la sécurité des systèmes, services et produits',
      ],
      [
        'Implement cybersecurity procedures and controls',
        'Mettre en œuvre les procédures et mesures de cybersécurité',
      ],
      [
        'Monitor and assure the performance of the implemented cybersecurity controls',
        'Surveiller et garantir l’efficacité des mesures de sécurité en place',
      ],
      [
        'Document and report on the security of systems, services and products',
        'Documenter la sécurité des systèmes, services et produits et en rendre compte',
      ],
      [
        'Work close with the IT/OT personnel on cybersecurity-related actions',
        'Travailler avec les équipes IT/OT sur les actions de cybersécurité',
      ],
      [
        'Implement, apply and manage patches to products to address technical vulnerabilities',
        'Déployer, appliquer et gérer les correctifs pour traiter les vulnérabilités techniques',
      ],
    ],
  },
  researcher: {
    deliverables: [
      {
        title: ['Publication in Cybersecurity', 'Publication en cybersécurité'],
        description: [
          'Academic publication releasing findings and results of research in the cybersecurity context. The purpose of the publication might be to advance the technology and/or develop new innovated solutions.',
          'Publication scientifique présentant les découvertes et résultats d’une recherche en cybersécurité, pour faire progresser la technologie ou développer des solutions innovantes.',
        ],
        parts: [
          ['State of the art', 'État de l’art'],
          ['Research question and method', 'Question de recherche et méthode'],
          ['Results and evaluation', 'Résultats et évaluation'],
          ['Discussion and future work', 'Discussion et perspectives'],
        ],
      },
    ],
    tasks: [
      [
        'Analyse and assess cybersecurity technologies, solutions, developments and processes',
        'Analyser et évaluer les technologies, solutions, évolutions et processus de cybersécurité',
      ],
      [
        'Conduct research, innovation and development work in cybersecurity-related topics',
        'Mener des travaux de recherche, d’innovation et de développement en cybersécurité',
      ],
      [
        'Manifest and generate research and innovation ideas',
        'Formuler et faire émerger des idées de recherche et d’innovation',
      ],
      [
        'Advance the current state-of-the-art in cybersecurity-related topics',
        'Faire progresser l’état de l’art en cybersécurité',
      ],
      [
        'Assist in the development of innovative cybersecurity-related solutions',
        'Contribuer au développement de solutions de cybersécurité innovantes',
      ],
      [
        'Conduct experiments and develop a proof of concept, pilots and prototypes for cybersecurity solutions',
        'Mener des expériences et développer preuves de concept, pilotes et prototypes de solutions de cybersécurité',
      ],
      [
        'Select and apply frameworks, methods, standards, tools and protocols including a building and testing a proof of concept to support projects',
        'Choisir et appliquer référentiels, méthodes, normes, outils et protocoles, y compris construire et tester une preuve de concept, pour soutenir les projets',
      ],
      [
        'Contributes towards cutting-edge cybersecurity business ideas, services and solutions',
        'Contribuer à des idées, services et solutions de cybersécurité de pointe',
      ],
      [
        'Assist in cybersecurity-related capacity building including awareness, theoretical training, practical training, testing, mentoring, supervising and sharing',
        'Contribuer au développement des compétences en cybersécurité : sensibilisation, formation théorique et pratique, tests, mentorat, encadrement et partage',
      ],
      [
        'Identify cross-sectoral cybersecurity achievements and apply them in a different context or propose innovative approaches and solutions',
        'Repérer les avancées de cybersécurité d’autres secteurs et les transposer, ou proposer des approches et solutions innovantes',
      ],
      [
        'Lead or participate in the innovation processes and projects including project management and budgeting',
        'Piloter des projets d’innovation ou y participer, y compris la gestion de projet et le budget',
      ],
      [
        'Publish and present scientific works and research and development results',
        'Publier et présenter des travaux scientifiques et des résultats de recherche et développement',
      ],
    ],
  },
  risk: {
    deliverables: [
      {
        title: ['Cybersecurity Risk Assessment Report', 'Rapport d’appréciation des risques cyber'],
        description: [
          'A report listing the results of the identification, analysis, and evaluation of cybersecurity risks of a system. It might also include controls to mitigate or reduce identified risks to an acceptable level.',
          'Rapport présentant les résultats de l’identification, de l’analyse et de l’évaluation des risques de cybersécurité d’un système. Il peut aussi proposer des mesures pour ramener les risques à un niveau acceptable.',
        ],
        parts: [
          ['Context and assets', 'Contexte et actifs'],
          ['Risk identification', 'Identification des risques'],
          ['Risk analysis and evaluation', 'Analyse et évaluation des risques'],
          ['Proposed controls', 'Mesures proposées'],
        ],
      },
      {
        title: [
          'Cybersecurity Risk Remediation Action Plan',
          'Plan d’action de traitement des risques cyber',
        ],
        description: [
          'An action plan listing activities related to the implementation of mitigation measures aiming at reducing cybersecurity risks.',
          'Plan d’action listant les activités de mise en œuvre des mesures d’atténuation qui visent à réduire les risques de cybersécurité.',
        ],
        parts: [
          ['Risks to treat and priorities', 'Risques à traiter et priorités'],
          ['Mitigation measures', 'Mesures d’atténuation'],
          ['Owners, deadlines and resources', 'Responsables, échéances et moyens'],
          ['Follow-up indicators', 'Indicateurs de suivi'],
        ],
      },
    ],
    tasks: [
      [
        'Develop an organisation’s cybersecurity risk management strategy',
        'Élaborer la stratégie de gestion des risques cyber de l’organisation',
      ],
      [
        'Manage an inventory of organisation’s assets',
        'Tenir l’inventaire des actifs de l’organisation',
      ],
      [
        'Identify and assess cybersecurity-related threats and vulnerabilities of ICT systems',
        'Identifier et évaluer les menaces et vulnérabilités des systèmes numériques',
      ],
      [
        'Identification of threat landscape including attackers’ profiles and estimation of attacks’ potential',
        'Identifier le paysage des menaces, y compris les profils d’attaquants, et estimer le potentiel des attaques',
      ],
      [
        'Assess cybersecurity risks and propose most appropriate risk treatment options, including security controls and risk mitigation and avoidance that best address the organisation’s strategy',
        'Apprécier les risques cyber et proposer les options de traitement les plus adaptées à la stratégie de l’organisation : mesures de sécurité, réduction ou évitement des risques',
      ],
      [
        'Monitor effectiveness of cybersecurity controls and risk levels',
        'Suivre l’efficacité des mesures de sécurité et les niveaux de risque',
      ],
      [
        'Ensure that all cybersecurity risks remain at an acceptable level for the organisation’s assets',
        'Veiller à ce que tous les risques cyber restent à un niveau acceptable pour les actifs de l’organisation',
      ],
      [
        'Develop, maintain, report and communicate complete risk management cycle',
        'Élaborer, maintenir, rapporter et communiquer le cycle complet de gestion des risques',
      ],
    ],
  },
  forensics: {
    deliverables: [
      {
        title: ['Digital Forensics Analysis Results', 'Résultats d’analyse forensique'],
        description: [
          'Results of the analysis of digital data uncovering potential evidence of malicious incidents and identifying possible threat actors.',
          'Résultats de l’analyse de données numériques révélant des preuves possibles d’actes malveillants et identifiant d’éventuels attaquants.',
        ],
        parts: [
          ['Questions to answer and scope', 'Questions posées et périmètre'],
          ['Evidence examined and methods', 'Éléments examinés et méthodes'],
          ['Timeline and findings', 'Chronologie et constats'],
          ['Possible threat actors and conclusions', 'Attaquants possibles et conclusions'],
        ],
      },
      {
        title: ['Electronic Evidence', 'Preuve électronique'],
        description: [
          'Potential evidence derived from data contained in or produced by any device, the functioning of which depends on a software program or data stored on or transmitted over a computer system or network. (e.g. accurate collection of logs)',
          'Preuve potentielle tirée des données contenues dans un appareil ou produites par lui, dont le fonctionnement dépend d’un logiciel ou de données stockées ou transmises par un système ou un réseau (par exemple une collecte fidèle des journaux).',
        ],
        parts: [
          ['Identification and acquisition', 'Identification et acquisition'],
          ['Integrity and chain of custody', 'Intégrité et chaîne de traçabilité'],
          ['Preservation and storage', 'Conservation et stockage'],
          ['Collection record', 'Procès-verbal de collecte'],
        ],
      },
    ],
    tasks: [
      [
        'Develop digital forensics investigation policy, plans and procedures',
        'Élaborer la politique, les plans et les procédures d’investigation numérique',
      ],
      [
        'Identify, recover, extract, document and analyse digital evidence',
        'Identifier, récupérer, extraire, documenter et analyser les preuves numériques',
      ],
      [
        'Preserve and protect digital evidence and make it available to authorised stakeholders',
        'Préserver et protéger les preuves numériques et les mettre à disposition des personnes autorisées',
      ],
      [
        'Inspect environments for evidence of unauthorised and unlawful actions',
        'Examiner les environnements à la recherche de traces d’actions non autorisées ou illicites',
      ],
      [
        'Systematically and deterministic document, report and present digital forensic analysis findings and results',
        'Documenter, rapporter et présenter de façon systématique et reproductible les constats et résultats de l’analyse forensique',
      ],
      [
        'Select and customise forensics testing, analysing and reporting techniques',
        'Choisir et adapter les techniques forensiques de test, d’analyse et de restitution',
      ],
    ],
  },
  pentester: {
    deliverables: [
      {
        title: [
          'Vulnerability Assessment Results Report',
          'Rapport de résultats d’évaluation des vulnérabilités',
        ],
        description: [
          'A report listing and assessing the criticality of vulnerabilities uncovered in a system during a (usually automatic) vulnerability scanning. The report might also suggest basic remediation actions.',
          'Rapport listant les vulnérabilités découvertes dans un système lors d’un scan (souvent automatique) et évaluant leur criticité. Il peut aussi suggérer des corrections de base.',
        ],
        parts: [
          ['Scope and scanning method', 'Périmètre et méthode de scan'],
          ['Vulnerabilities found', 'Vulnérabilités trouvées'],
          ['Criticality assessment', 'Évaluation de la criticité'],
          ['Basic remediation actions', 'Corrections de base'],
        ],
      },
      {
        title: ['Penetration Testing Report', 'Rapport de test d’intrusion'],
        description: [
          "A report providing a detailed and comprehensive analysis of a system's vulnerabilities identified during a security testing. The report might also include suggested remediation actions.",
          'Rapport présentant une analyse détaillée et complète des vulnérabilités d’un système identifiées lors d’un test de sécurité. Il peut aussi proposer des actions correctives.',
        ],
        parts: [
          ['Scope and rules of engagement', 'Périmètre et règles d’engagement'],
          ['Attack paths and exploitation', 'Chemins d’attaque et exploitation'],
          ['Findings, evidence and severity', 'Constats, preuves et gravité'],
          ['Remediation actions', 'Actions correctives'],
          ['Summary for management', 'Synthèse pour la direction'],
        ],
      },
    ],
    tasks: [
      [
        'Identify, analyse and assess technical and organisational cybersecurity vulnerabilities',
        'Identifier, analyser et évaluer les vulnérabilités techniques et organisationnelles',
      ],
      [
        'Identify attack vectors, uncover and demonstrate exploitation of technical cybersecurity vulnerabilities',
        'Identifier les vecteurs d’attaque, découvrir et démontrer l’exploitation de vulnérabilités techniques',
      ],
      [
        'Test systems and operations compliance with regulatory standards',
        'Tester la conformité des systèmes et des opérations aux normes réglementaires',
      ],
      [
        'Select and develop appropriate penetration testing techniques',
        'Choisir et développer des techniques de test d’intrusion adaptées',
      ],
      [
        'Organise test plans and procedures for penetration testing',
        'Organiser les plans et procédures de test d’intrusion',
      ],
      [
        'Establish procedures for penetration testing result analysis and reporting',
        'Établir les procédures d’analyse et de restitution des résultats de test d’intrusion',
      ],
      [
        'Document and report penetration testing results to stakeholders',
        'Documenter et présenter les résultats des tests d’intrusion aux parties prenantes',
      ],
      [
        'Deploy penetration testing tools and test programs',
        'Déployer les outils et programmes de test d’intrusion',
      ],
    ],
  },
};
