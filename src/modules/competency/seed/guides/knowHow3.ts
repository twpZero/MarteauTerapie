import type { GuideRow } from '.';

/** ECSF know-how items 45 to 66, same format as knowHow1. */
export const KNOW_HOW_3: Record<string, GuideRow[]> = {
  'Identify, analyse and correlate cybersecurity events': [
    [
      'Can triage an alert with a playbook: source checked, related events searched, alert closed or escalated with a note | Triage an alert with a playbook | read the whole alert first // search the same host and user around the time // write why you closed or escalated | Fast, documented triage keeps real attacks from waiting | Triaged alerts with clear notes',
      'Sait trier une alerte avec un playbook : source vérifiée, événements liés recherchés, alerte close ou escaladée avec une note | Trier une alerte avec un playbook | lire toute l’alerte d’abord // chercher le même hôte et le même utilisateur autour de l’heure // écrire pourquoi on clôt ou on escalade | Un tri rapide et documenté évite aux vraies attaques d’attendre | Des alertes triées avec des notes claires',
    ],
    [
      'Can correlate events across sources alone: endpoint, network and identity logs linked into one timeline, false positives explained | Build a timeline from several sources | normalise time zones // link events by host, user and time // explain each false positive | A timeline shows what one log hides | An incident timeline from several sources',
      'Sait corréler seul des événements de plusieurs sources : journaux de poste, réseau et identité reliés en une chronologie, faux positifs expliqués | Construire une chronologie à partir de plusieurs sources | normaliser les fuseaux horaires // relier les événements par hôte, utilisateur et heure // expliquer chaque faux positif | Une chronologie montre ce qu’un journal seul cache | Une chronologie d’incident à partir de plusieurs sources',
    ],
    [
      'Can analyse real incidents end to end: scope established, attacker actions reconstructed, findings given to responders in time to act | Reconstruct attacker actions in an incident | find the first and last activity // scope every affected asset // update responders as you learn | Responders contain only what they know about | An analysis that defined the containment scope',
      'Sait analyser des incidents réels de bout en bout : périmètre établi, actions de l’attaquant reconstituées, constats transmis aux équipes de réponse à temps pour agir | Reconstituer les actions de l’attaquant dans un incident | trouver la première et la dernière activité // délimiter chaque actif touché // informer la réponse au fil de l’analyse | La réponse ne contient que ce qu’elle connaît | Une analyse qui a défini le périmètre de confinement',
    ],
    [
      'Can correlate at scale and find what rules miss: hunts across large data, new detections written, stealthy activity found | Hunt for activity rules miss | start from a hypothesis // query large data efficiently // turn each find into a detection | Hunting finds attackers who evade alerts | Hunts that found activity and produced new detections',
      'Sait corréler à grande échelle et trouver ce que les règles manquent : chasses sur de grands volumes, nouvelles détections écrites, activité discrète trouvée | Chasser l’activité que les règles manquent | partir d’une hypothèse // interroger efficacement de grands volumes // transformer chaque trouvaille en détection | La chasse trouve les attaquants qui échappent aux alertes | Des chasses qui ont trouvé de l’activité et produit de nouvelles détections',
    ],
    [
      'Can shape detection and correlation practice: detection rules or methods shared publicly (Sigma or similar), analysts trained, adopted by other teams | Share detection and correlation methods | publish rules in open formats // document false positives // train analysts | Shared detections protect many organisations | Rules or methods adopted by other teams',
      'Sait faire évoluer la pratique de détection et de corrélation : règles ou méthodes de détection partagées publiquement (Sigma ou équivalent), analystes formés, reprises par d’autres équipes | Partager des méthodes de détection et de corrélation | publier les règles dans des formats ouverts // documenter les faux positifs // former des analystes | Des détections partagées protègent de nombreuses organisations | Des règles ou méthodes reprises par d’autres équipes',
    ],
  ],

  'Implement cybersecurity recommendations and best practices': [
    [
      'Can apply a recommendation on a scope with a guide: one ANSSI or CIS measure applied, checked and recorded | Apply one recommendation | read the recommendation and its reason // apply it on a test first // record that it is done | Recommendations protect only once applied | A recorded measure applied and checked',
      'Sait appliquer une recommandation sur un périmètre avec un guide : une mesure ANSSI ou CIS appliquée, vérifiée et consignée | Appliquer une recommandation | lire la recommandation et sa raison // l’appliquer d’abord en test // consigner qu’elle est faite | Une recommandation ne protège qu’une fois appliquée | Une mesure consignée, appliquée et vérifiée',
    ],
    [
      'Can implement a set of recommendations for a team or system: audit findings closed, priorities followed, users informed | Close a set of recommendations | start with the highest risk // inform users before changes // check each closure | Unclosed findings come back at the next audit or incident | Findings closed with evidence',
      'Sait mettre en œuvre un ensemble de recommandations pour une équipe ou un système : constats d’audit soldés, priorités respectées, utilisateurs informés | Solder un ensemble de recommandations | commencer par le risque le plus fort // informer les utilisateurs avant les changements // vérifier chaque clôture | Un constat non soldé revient au prochain audit ou incident | Des constats soldés avec preuves',
    ],
    [
      'Can roll out best practices across the organisation: programme with owners and deadlines, adoption measured, exceptions managed | Roll out best practices organisation-wide | name an owner per practice // measure adoption // manage exceptions formally | Best practices count when the whole organisation applies them | Adoption rates measured and rising',
      'Sait déployer les bonnes pratiques dans toute l’organisation : programme avec responsables et échéances, adoption mesurée, exceptions gérées | Déployer les bonnes pratiques dans l’organisation | un responsable par pratique // mesurer l’adoption // gérer les exceptions formellement | Une bonne pratique compte quand toute l’organisation l’applique | Des taux d’adoption mesurés et en hausse',
    ],
    [
      'Can choose and adapt practices for difficult contexts: legacy, industrial or very constrained environments, practices adapted without losing their purpose, effect shown | Adapt best practices to constrained contexts | keep the purpose of each practice // adapt the means // show the risk reduction | Copying practices blindly fails in unusual contexts | Adapted practices with shown risk reduction',
      'Sait choisir et adapter les pratiques à des contextes difficiles : environnements anciens, industriels ou très contraints, pratiques adaptées sans perdre leur but, effet démontré | Adapter les bonnes pratiques aux contextes contraints | garder le but de chaque pratique // adapter les moyens // montrer la réduction du risque | Copier des pratiques à l’aveugle échoue dans les contextes atypiques | Des pratiques adaptées avec une réduction du risque démontrée',
    ],
    [
      'Can write the best practices others follow: guidance published or contributed to national or sector guides, adopted by other organisations | Write best practice guidance | base it on field results // make it actionable // update it with feedback | Good guidance spares others from learning the hard way | Guidance adopted by other organisations',
      'Sait rédiger les bonnes pratiques que d’autres suivent : recommandations publiées ou apportées à des guides nationaux ou sectoriels, adoptées par d’autres organisations | Rédiger des recommandations de bonnes pratiques | s’appuyer sur les résultats de terrain // les rendre actionnables // les mettre à jour avec les retours | Un bon guide évite aux autres d’apprendre à leurs dépens | Des recommandations adoptées par d’autres organisations',
    ],
  ],

  'Implement cybersecurity risk management frameworks, methodologies and guidelines and ensure compliance with regulations and standards':
    [
      [
        'Can take part in a risk workshop following a method such as EBIOS RM or ISO 27005: assets, feared events and scenarios noted | Take part in a risk workshop | prepare the asset list // note what participants say precisely // use the method’s scales | Risk methods give everyone the same language | Workshop notes in the method’s format',
        'Sait participer à un atelier de risques selon une méthode comme EBIOS RM ou l’ISO 27005 : biens, événements redoutés et scénarios notés | Participer à un atelier de risques | préparer la liste des biens // noter précisément ce que disent les participants // utiliser les échelles de la méthode | Les méthodes de risque donnent à tous le même langage | Des notes d’atelier au format de la méthode',
      ],
      [
        'Can run a risk assessment for a system with a method: workshops led, risks rated, treatment plan proposed, compliance requirements included | Run a risk assessment for a system | lead the workshops with the method // include legal requirements // propose a treatment plan | A method makes assessments repeatable and defensible | A risk assessment with treatment plan accepted',
        'Sait mener une appréciation des risques pour un système avec une méthode : ateliers animés, risques cotés, plan de traitement proposé, exigences de conformité incluses | Mener une appréciation des risques pour un système | animer les ateliers selon la méthode // intégrer les exigences légales // proposer un plan de traitement | Une méthode rend les appréciations reproductibles et défendables | Une appréciation des risques avec plan de traitement accepté',
      ],
      [
        'Can implement a risk framework across the organisation: method chosen, risk managers trained, register and reporting in place, compliance demonstrated | Implement a risk framework organisation-wide | choose a method that fits // train risk correspondents // tie compliance to the register | A common framework makes risks comparable across teams | A framework in use with a single register and reporting',
        'Sait mettre en place un cadre de gestion des risques dans toute l’organisation : méthode choisie, correspondants formés, registre et reporting en place, conformité démontrée | Mettre en place un cadre de risques dans l’organisation | choisir une méthode adaptée // former des correspondants risques // relier la conformité au registre | Un cadre commun rend les risques comparables entre équipes | Un cadre en usage avec un registre unique et un reporting',
      ],
      [
        'Can tailor frameworks for complex settings: several regulations and methods combined, framework fitted to group or supply chain, accepted by regulators | Tailor a risk framework to a complex setting | map methods and regulations together // keep it light enough to use // check acceptance with regulators | Complex organisations need one framework that fits all rules | A tailored framework accepted by auditors or regulators',
        'Sait adapter les cadres à des contextes complexes : plusieurs réglementations et méthodes combinées, cadre ajusté au groupe ou à la chaîne d’approvisionnement, accepté par les régulateurs | Adapter un cadre de risques à un contexte complexe | croiser méthodes et réglementations // le garder assez léger pour servir // vérifier son acceptation par les régulateurs | Une organisation complexe a besoin d’un cadre qui couvre toutes les règles | Un cadre adapté accepté par les auditeurs ou les régulateurs',
      ],
      [
        'Can shape risk methods: contributions to methods like EBIOS RM or to standards, guidance adopted by a sector, risk managers trained | Contribute to risk management methods | bring field cases to method owners // publish guidance // train risk managers | Methods improve when practitioners shape them | Contributions adopted in a method, standard or sector guide',
        'Sait faire évoluer les méthodes de risque : contributions à des méthodes comme EBIOS RM ou à des normes, guides adoptés par un secteur, gestionnaires de risques formés | Contribuer aux méthodes de gestion des risques | apporter des cas de terrain aux porteurs de méthode // publier des guides // former des gestionnaires de risques | Les méthodes progressent quand des praticiens les façonnent | Des contributions retenues dans une méthode, une norme ou un guide sectoriel',
      ],
    ],

  'Integrate cybersecurity solutions to the organisation’s infrastructure': [
    [
      'Can install a security agent or appliance in a test environment with the vendor guide: installed, connected, first data seen | Install a security solution in test | follow the vendor guide // check prerequisites first // confirm data arrives | Integration starts with a clean install | A test install sending data',
      'Sait installer un agent ou un équipement de sécurité en environnement de test avec le guide de l’éditeur : installé, connecté, premières données reçues | Installer une solution de sécurité en test | suivre le guide de l’éditeur // vérifier d’abord les prérequis // confirmer que les données arrivent | L’intégration commence par une installation propre | Une installation de test qui envoie des données',
    ],
    [
      'Can integrate a solution into production alone: deployment planned, compatibility checked, logs and alerts flowing, change managed | Integrate a solution into production | pilot on a small group first // check compatibility with critical apps // go through change management | Integrations that break business get removed | A solution live in production after a pilot',
      'Sait intégrer seul une solution en production : déploiement planifié, compatibilité vérifiée, journaux et alertes remontés, changement maîtrisé | Intégrer une solution en production | piloter d’abord sur un petit groupe // vérifier la compatibilité avec les applications critiques // passer par la gestion des changements | Une intégration qui casse le métier finit retirée | Une solution en production après un pilote',
    ],
    [
      'Can integrate solutions across the infrastructure: on-premises and cloud covered, automation for deployment, coverage measured, operations handed over | Integrate a solution across the infrastructure | automate deployment // measure coverage of assets // hand over with runbooks | Partial coverage leaves the gaps attackers use | Coverage measured close to the whole estate',
      'Sait intégrer des solutions dans toute l’infrastructure : sur site et cloud couverts, déploiement automatisé, couverture mesurée, exploitation transmise | Intégrer une solution dans toute l’infrastructure | automatiser le déploiement // mesurer la couverture des actifs // transmettre avec des procédures | Une couverture partielle laisse les trous qu’utilisent les attaquants | Une couverture mesurée proche de tout le parc',
    ],
    [
      'Can integrate in complex or fragile environments: industrial, legacy or highly available systems, integration without downtime, side effects anticipated | Integrate in fragile environments | test on a replica // plan for zero downtime // prepare rollback for each step | Fragile systems cannot afford integration errors | An integration in a critical environment with no outage',
      'Sait intégrer dans des environnements complexes ou fragiles : systèmes industriels, anciens ou à haute disponibilité, intégration sans interruption, effets de bord anticipés | Intégrer dans des environnements fragiles | tester sur une réplique // prévoir zéro interruption // préparer un retour arrière à chaque étape | Les systèmes fragiles ne supportent pas les erreurs d’intégration | Une intégration en environnement critique sans interruption',
    ],
    [
      'Can set integration practice: integration standards, automation or modules reused across teams or published, vendors improving their products from feedback | Share integration standards and automation | publish deployment modules // give vendors precise feedback // coach integrators | Reusable integration saves every team effort | Integration modules reused by other teams',
      'Sait fixer la pratique d’intégration : standards, automatisations ou modules d’intégration réutilisés par d’autres équipes ou publiés, éditeurs qui améliorent leurs produits grâce aux retours | Partager standards et automatisations d’intégration | publier des modules de déploiement // faire des retours précis aux éditeurs // accompagner les intégrateurs | Une intégration réutilisable fait gagner de l’effort à chaque équipe | Des modules d’intégration repris par d’autres équipes',
    ],
  ],

  'Lead the development of appropriate cybersecurity and privacy policies and procedures that complement the business needs and legal requirements; further ensure its acceptance, comprehension and implementation and communicate it between the involved parties':
    [
      [
        'Can draft a procedure from a template for a simple task: steps clear, roles named, reviewed by the people who do the task | Draft a procedure for a simple task | write with the people who do it // one action per step // test it with a newcomer | A procedure no one can follow is not applied | A procedure validated by the people who use it',
        'Sait rédiger une procédure à partir d’un modèle pour une tâche simple : étapes claires, rôles nommés, relue par ceux qui font la tâche | Rédiger une procédure pour une tâche simple | écrire avec ceux qui la font // une action par étape // la tester avec un nouvel arrivant | Une procédure que personne ne peut suivre n’est pas appliquée | Une procédure validée par ceux qui l’utilisent',
      ],
      [
        'Can write a policy for one domain: legal and business needs reflected, stakeholders consulted, approved and communicated | Write a policy for one domain | start from legal and business needs // consult those affected // keep it short and clear | Policies work when people accept and understand them | A policy approved and communicated',
        'Sait rédiger une politique pour un domaine : besoins légaux et métier pris en compte, parties prenantes consultées, approuvée et communiquée | Rédiger une politique pour un domaine | partir des besoins légaux et métier // consulter les personnes concernées // faire court et clair | Une politique fonctionne quand elle est acceptée et comprise | Une politique approuvée et communiquée',
      ],
      [
        'Can lead the policy framework of an organisation: policies and procedures consistent, understood and applied, compliance checked, updated with changes | Lead the policy framework | keep policies consistent with each other // check understanding and application // review on a fixed cycle | A policy set must stay coherent and alive | A policy framework with application measured',
        'Sait conduire le cadre des politiques d’une organisation : politiques et procédures cohérentes, comprises et appliquées, conformité vérifiée, mises à jour avec les changements | Conduire le cadre des politiques | garder les politiques cohérentes entre elles // vérifier compréhension et application // les revoir sur un cycle fixe | Un ensemble de politiques doit rester cohérent et vivant | Un cadre de politiques avec application mesurée',
      ],
      [
        'Can get policies accepted in difficult settings: works councils, unions, subsidiaries in other countries or resistant teams won over, policies applied | Get policies accepted in difficult settings | involve staff representatives early // adapt to local law // explain the why, not only the rule | Policies imposed without acceptance get bypassed | Policies accepted by representatives and applied across sites',
        'Sait faire accepter les politiques dans des contextes difficiles : représentants du personnel, filiales à l’étranger ou équipes réticentes convaincus, politiques appliquées | Faire accepter les politiques dans des contextes difficiles | associer tôt les représentants du personnel // adapter au droit local // expliquer le pourquoi, pas seulement la règle | Une politique imposée sans adhésion est contournée | Des politiques acceptées par les représentants et appliquées sur les sites',
      ],
      [
        'Can shape policy practice: model policies adopted by other organisations or a sector, contributions to official guidance, policy leads mentored | Share model policies | publish model policies with explanations // contribute to official guidance // mentor policy leads | Model policies help organisations without the means to start from scratch | Model policies adopted by other organisations',
        'Sait faire évoluer la pratique des politiques : politiques types reprises par d’autres organisations ou un secteur, contributions à des guides officiels, responsables de politiques accompagnés | Partager des politiques types | publier des politiques types expliquées // contribuer aux guides officiels // accompagner des responsables de politiques | Les politiques types aident les organisations sans moyens de partir de zéro | Des politiques types adoptées par d’autres organisations',
      ],
    ],

  'Manage and analyse log files': [
    [
      'Can find events in a log file with simple searches: grep or SIEM query by user, IP or time, results noted | Search a log for an event | know the log format // search by user, IP and time // note the exact lines found | Logs hold the facts of what happened | Relevant log lines found and noted',
      'Sait retrouver des événements dans un journal par des recherches simples : grep ou requête SIEM par utilisateur, IP ou heure, résultats notés | Chercher un événement dans un journal | connaître le format du journal // chercher par utilisateur, IP et heure // noter les lignes exactes trouvées | Les journaux contiennent les faits de ce qui s’est passé | Des lignes de journal pertinentes trouvées et notées',
    ],
    [
      'Can manage the logs of a system: sources configured, retention set, logs centralised and parsed, gaps detected | Set up log collection for a system | enable the useful events // centralise and parse them // alert when a source goes silent | Missing logs leave investigations blind | A system whose logs are centralised and complete',
      'Sait gérer les journaux d’un système : sources configurées, conservation fixée, journaux centralisés et analysés, trous détectés | Mettre en place la collecte des journaux d’un système | activer les événements utiles // les centraliser et les analyser // alerter quand une source se tait | Des journaux manquants rendent les enquêtes aveugles | Un système dont les journaux sont centralisés et complets',
    ],
    [
      'Can analyse logs to answer real questions: queries built for an incident, patterns found across sources, conclusions supported by log evidence | Analyse logs during an incident | ask a precise question first // query across sources // keep the queries with the findings | Precise queries give answers others can check | An incident question answered with reproducible queries',
      'Sait analyser les journaux pour répondre à de vraies questions : requêtes construites pour un incident, motifs trouvés entre sources, conclusions appuyées par les journaux | Analyser les journaux pendant un incident | poser d’abord une question précise // interroger plusieurs sources // garder les requêtes avec les constats | Des requêtes précises donnent des réponses vérifiables | Une question d’incident résolue par des requêtes reproductibles',
    ],
    [
      'Can manage logging at scale: platform sized, costs controlled, high-value sources prioritised, integrity protected, analysis fast on large volumes | Run logging at scale | prioritise high-value sources // control volume and cost // protect log integrity | Too many logs cost money; too few cost incidents | A logging platform with coverage, cost and integrity controlled',
      'Sait gérer la journalisation à grande échelle : plateforme dimensionnée, coûts maîtrisés, sources à forte valeur priorisées, intégrité protégée, analyse rapide sur de gros volumes | Piloter la journalisation à grande échelle | prioriser les sources à forte valeur // maîtriser volumes et coûts // protéger l’intégrité des journaux | Trop de journaux coûte de l’argent, trop peu coûte des incidents | Une plateforme de journalisation à couverture, coût et intégrité maîtrisés',
    ],
    [
      'Can shape logging practice: logging policies or parsers adopted by others, contributions to open schemas or tools, analysts trained in log analysis | Share logging standards and tools | contribute parsers to open projects // publish logging policies // train analysts | Common formats make logs useful to everyone | Parsers or policies adopted by other teams',
      'Sait faire évoluer la pratique de journalisation : politiques ou analyseurs de journaux repris par d’autres, contributions à des schémas ou outils ouverts, analystes formés à l’analyse de journaux | Partager standards et outils de journalisation | contribuer des analyseurs aux projets ouverts // publier des politiques de journalisation // former des analystes | Des formats communs rendent les journaux utiles à tous | Des analyseurs ou politiques repris par d’autres équipes',
    ],
  ],

  'Manage cybersecurity resources': [
    [
      'Can track the use of a small resource with a sheet: licences, hours or budget lines kept current | Track the use of a resource | update on a fixed day // flag overruns early // keep the sheet shared | Resources are managed only when tracked | A tracking sheet kept current',
      'Sait suivre l’usage d’une petite ressource avec un tableau : licences, heures ou lignes de budget tenues à jour | Suivre l’usage d’une ressource | mettre à jour un jour fixe // signaler tôt les dépassements // garder le tableau partagé | Une ressource n’est gérée que si elle est suivie | Un tableau de suivi tenu à jour',
    ],
    [
      'Can manage the resources of a team or project: budget, people and tools planned, spending tracked, needs justified | Manage a team’s security resources | plan the year’s needs // track spending monthly // justify requests with risks | Justified requests get funded | A team budget held with justified requests',
      'Sait gérer les ressources d’une équipe ou d’un projet : budget, personnes et outils planifiés, dépenses suivies, besoins justifiés | Gérer les ressources de sécurité d’une équipe | planifier les besoins de l’année // suivre les dépenses chaque mois // justifier les demandes par les risques | Une demande justifiée est financée | Un budget d’équipe tenu avec des demandes justifiées',
    ],
    [
      'Can manage the security budget and staff of an organisation: allocation by risk, providers managed, hiring and skills planned, results reported | Manage the security budget and staff | allocate by risk // manage providers on results // plan skills and hiring | Resources follow priorities only when someone decides | A budget allocated by risk and reported with results',
      'Sait gérer le budget et les effectifs de sécurité d’une organisation : répartition selon les risques, prestataires pilotés, recrutements et compétences planifiés, résultats présentés | Gérer le budget et les effectifs de sécurité | répartir selon les risques // piloter les prestataires sur résultats // planifier compétences et recrutements | Les ressources ne suivent les priorités que si quelqu’un décide | Un budget réparti par risque et présenté avec ses résultats',
    ],
    [
      'Can do more with constrained resources: costs cut without risk rising, tools consolidated, teams retained in a tight market, choices defended to finance | Optimise security resources | measure value per tool and service // consolidate overlaps // invest in keeping people | Budgets are always tight; choices must be sharp | Savings achieved with risk indicators stable',
      'Sait faire plus avec des ressources contraintes : coûts réduits sans hausse du risque, outils consolidés, équipes fidélisées dans un marché tendu, choix défendus auprès de la finance | Optimiser les ressources de sécurité | mesurer la valeur de chaque outil et service // consolider les doublons // investir pour garder les personnes | Les budgets sont toujours serrés : les choix doivent être précis | Des économies obtenues avec des indicateurs de risque stables',
    ],
    [
      'Can shape how resources are managed beyond the organisation: shared services or pooled teams set up for a group or sector, models adopted by peers | Set up shared security resources | design pooled services // agree fair cost sharing // share the model with peers | Pooling gives smaller entities access to skills | A shared service or pooled team used by several entities',
      'Sait faire évoluer la gestion des ressources au-delà de l’organisation : services mutualisés ou équipes partagées créés pour un groupe ou un secteur, modèles repris par des pairs | Mettre en place des ressources de sécurité mutualisées | concevoir des services mutualisés // convenir d’un partage équitable des coûts // partager le modèle avec des pairs | La mutualisation donne aux petites entités l’accès aux compétences | Un service mutualisé ou une équipe partagée utilisé par plusieurs entités',
    ],
  ],

  'Model threats, actors and TTPs': [
    [
      'Can fill an attack tree or kill chain template for a known scenario with help: steps, techniques and assets placed | Model a known attack scenario | follow a known template // place each step in order // link steps to assets | Models make threats concrete for defenders | A filled attack model for one scenario',
      'Sait remplir un arbre d’attaque ou un modèle de kill chain pour un scénario connu, accompagné : étapes, techniques et actifs placés | Modéliser un scénario d’attaque connu | suivre un modèle connu // placer chaque étape dans l’ordre // relier les étapes aux actifs | Les modèles rendent les menaces concrètes pour les défenseurs | Un modèle d’attaque rempli pour un scénario',
    ],
    [
      'Can model the threats relevant to a system: likely actors, their TTPs mapped to ATT&CK, detection and prevention coverage assessed | Model threats for one system | choose actors likely to target it // map their TTPs // check coverage per technique | Coverage gaps show where to invest | A threat model with a coverage map',
      'Sait modéliser les menaces pertinentes pour un système : acteurs probables, leurs TTP reliées à ATT&CK, couverture en détection et prévention évaluée | Modéliser les menaces d’un système | choisir les acteurs susceptibles de le viser // relier leurs TTP // vérifier la couverture par technique | Les trous de couverture montrent où investir | Un modèle de menace avec une carte de couverture',
    ],
    [
      'Can build the threat model of an organisation: actors prioritised, scenarios modelled, used to steer detection, tests and investment | Build an organisation’s threat model | prioritise actors by likelihood and impact // model the main scenarios // use it to steer priorities | A shared threat model aligns defence efforts | A threat model used to plan detection and tests',
      'Sait construire le modèle de menace d’une organisation : acteurs priorisés, scénarios modélisés, utilisé pour orienter détection, tests et investissements | Construire le modèle de menace d’une organisation | prioriser les acteurs par vraisemblance et impact // modéliser les scénarios principaux // s’en servir pour orienter les priorités | Un modèle de menace partagé aligne les efforts de défense | Un modèle de menace utilisé pour planifier détection et tests',
    ],
    [
      'Can model new or evolving threats: emerging actors or techniques modelled before they are documented, models validated by red teams or incidents | Model emerging threats | combine intelligence with technical analysis // test models with red teams // update after incidents | Defences built on yesterday’s threats miss tomorrow’s | Models of emerging threats confirmed by tests or incidents',
      'Sait modéliser des menaces nouvelles ou changeantes : acteurs ou techniques émergents modélisés avant d’être documentés, modèles validés par des red teams ou des incidents | Modéliser les menaces émergentes | combiner renseignement et analyse technique // éprouver les modèles avec des red teams // mettre à jour après les incidents | Une défense fondée sur les menaces d’hier rate celles de demain | Des modèles de menaces émergentes confirmés par des tests ou des incidents',
    ],
    [
      'Can advance threat modelling: frameworks, taxonomies or tools contributed to or created, used by the community | Contribute to threat modelling frameworks | generalise from many models // contribute to shared frameworks // teach the methods | Shared frameworks let defenders model faster | Contributions to frameworks or tools used by others',
      'Sait faire progresser la modélisation des menaces : référentiels, taxonomies ou outils enrichis ou créés, utilisés par la communauté | Contribuer aux référentiels de modélisation des menaces | généraliser à partir de nombreux modèles // contribuer aux référentiels partagés // enseigner les méthodes | Des référentiels partagés permettent aux défenseurs de modéliser plus vite | Des contributions à des référentiels ou outils utilisés par d’autres',
    ],
  ],

  'Monitor new advancements in cybersecurity-related technologies': [
    [
      'Can follow a short list of technical sources and share one item a week: conference talk, paper or release summarised | Share one technical advance a week | pick reliable sources // summarise in a few lines // say what it could change | A steady habit beats occasional deep dives | Weekly summaries shared with the team',
      'Sait suivre une courte liste de sources techniques et partager un sujet par semaine : conférence, article ou nouvelle version résumé | Partager une avancée technique par semaine | choisir des sources fiables // résumer en quelques lignes // dire ce que cela pourrait changer | Une habitude régulière vaut mieux que des plongées occasionnelles | Des synthèses hebdomadaires partagées avec l’équipe',
    ],
    [
      'Can test a new technology in a lab to judge it: claims checked, limits found, short evaluation written | Try a new technology in a lab | test vendor claims yourself // note limits and risks // write a short verdict | Hands-on tests cut through hype | A lab evaluation note',
      'Sait tester une nouvelle technologie en labo pour la juger : promesses vérifiées, limites trouvées, courte évaluation rédigée | Essayer une nouvelle technologie en labo | vérifier soi-même les promesses de l’éditeur // noter limites et risques // rédiger un avis court | Un test concret dissipe l’effet de mode | Une note d’évaluation en labo',
    ],
    [
      'Can run a technology watch that feeds decisions: radar of technologies with maturity and relevance, recommendations taken up in roadmaps | Run a technology radar | rate maturity and relevance // review it regularly // link it to roadmap decisions | A watch matters when it changes decisions | A technology radar used in roadmap decisions',
      'Sait tenir une veille technologique qui alimente les décisions : radar des technologies avec maturité et pertinence, recommandations reprises dans les feuilles de route | Tenir un radar technologique | coter maturité et pertinence // le revoir régulièrement // le relier aux décisions de feuille de route | Une veille compte quand elle change les décisions | Un radar technologique utilisé dans les décisions de feuille de route',
    ],
    [
      'Can spot shifts early and prepare the organisation: post-quantum, AI or new architectures assessed early, transition plans started ahead of need | Prepare for technology shifts | assess impact years ahead // start inventories and pilots early // brief leadership | Early preparation turns disruptions into planned transitions | A transition plan started before the shift became urgent',
      'Sait repérer tôt les ruptures et y préparer l’organisation : post-quantique, IA ou nouvelles architectures évalués tôt, plans de transition lancés avant le besoin | Préparer les ruptures technologiques | évaluer l’impact des années à l’avance // lancer tôt inventaires et pilotes // informer la direction | Une préparation précoce transforme les ruptures en transitions planifiées | Un plan de transition lancé avant que la rupture devienne urgente',
    ],
    [
      'Can contribute to advancements themselves: research published, talks at recognised conferences, work cited or built upon by others | Contribute to technical advances | publish research and code // present at recognised venues // collaborate with researchers | Those who contribute see further ahead | Published research or talks cited by others',
      'Sait contribuer lui-même aux avancées : travaux publiés, interventions dans des conférences reconnues, travaux cités ou repris par d’autres | Contribuer aux avancées techniques | publier travaux et code // intervenir dans des lieux reconnus // collaborer avec des chercheurs | Ceux qui contribuent voient plus loin | Des travaux publiés ou interventions cités par d’autres',
    ],
  ],

  'Perform social engineering': [
    [
      'Can take part in an authorised phishing exercise with a prepared template: emails sent to the agreed list, results collected | Run a prepared phishing exercise | check the authorisation and the list // use the approved template // collect results without naming people | Social engineering tests people, so rules matter even more | Exercise results collected within the rules',
      'Sait participer à un exercice d’hameçonnage autorisé avec un modèle préparé : courriels envoyés à la liste convenue, résultats recueillis | Mener un exercice d’hameçonnage préparé | vérifier l’autorisation et la liste // utiliser le modèle approuvé // recueillir les résultats sans nommer les personnes | L’ingénierie sociale teste des personnes : les règles comptent encore plus | Des résultats d’exercice recueillis dans les règles',
    ],
    [
      'Can design and run a phishing or phone pretext campaign alone within agreed rules: pretext researched, campaign run, results reported with lessons | Design a social engineering campaign | research a credible pretext // agree limits with the client // report lessons, not culprits | Realistic campaigns show real exposure | A campaign report with lessons and no blame',
      'Sait concevoir et mener seul une campagne d’hameçonnage ou de prétexte téléphonique dans les règles convenues : prétexte documenté, campagne menée, résultats rapportés avec enseignements | Concevoir une campagne d’ingénierie sociale | documenter un prétexte crédible // convenir des limites avec le client // rapporter des enseignements, pas des coupables | Des campagnes réalistes montrent l’exposition réelle | Un rapport de campagne avec enseignements et sans désigner de coupable',
    ],
    [
      'Can run social engineering as part of a real engagement: OSINT, phishing, phone and physical tests combined, ethics and legal limits kept, people protected | Combine social engineering techniques in an engagement | start from OSINT // stay within legal and ethical limits // protect the people tested | Attackers combine channels; tests should too | An engagement report covering several channels',
      'Sait pratiquer l’ingénierie sociale dans une mission réelle : OSINT, hameçonnage, téléphone et tests physiques combinés, limites éthiques et légales tenues, personnes protégées | Combiner les techniques d’ingénierie sociale dans une mission | partir de l’OSINT // rester dans les limites légales et éthiques // protéger les personnes testées | Les attaquants combinent les canaux : les tests aussi | Un rapport de mission couvrant plusieurs canaux',
    ],
    [
      'Can run advanced, targeted scenarios: executives or high-security sites tested, pretexts tailored, results that change processes, not just training | Run targeted social engineering scenarios | tailor pretexts to the target // plan exits for every scenario // recommend process changes | Targeted attacks beat generic awareness | Process changes made after a targeted scenario',
      'Sait mener des scénarios avancés et ciblés : dirigeants ou sites très protégés testés, prétextes sur mesure, résultats qui changent les processus, pas seulement la formation | Mener des scénarios ciblés d’ingénierie sociale | adapter le prétexte à la cible // prévoir une sortie pour chaque scénario // recommander des changements de processus | Les attaques ciblées déjouent la sensibilisation générique | Des processus modifiés après un scénario ciblé',
    ],
    [
      'Can shape social engineering practice: ethical framework or methods published, testers trained, defensive programmes built on the findings | Shape ethical social engineering practice | publish ethics and methods // train testers // turn findings into defences | The field needs clear ethics to stay legitimate | Methods or ethics guidance adopted by others',
      'Sait faire évoluer la pratique de l’ingénierie sociale : cadre éthique ou méthodes publiés, testeurs formés, programmes défensifs construits sur les constats | Faire évoluer une pratique éthique de l’ingénierie sociale | publier éthique et méthodes // former des testeurs // transformer les constats en défenses | Le domaine a besoin d’une éthique claire pour rester légitime | Des méthodes ou un guide éthique repris par d’autres',
    ],
  ],

  'Practice all technical, functional and operational aspects of cybersecurity incident handling and response':
    [
      [
        'Can follow the incident procedure for a simple case: incident logged, first actions done, escalated to the right person | Follow the incident procedure | log the incident at once // do the first actions listed // escalate as the procedure says | Early, correct steps limit damage | An incident ticket with first actions and escalation',
        'Sait suivre la procédure d’incident pour un cas simple : incident enregistré, premières actions faites, escalade vers la bonne personne | Suivre la procédure d’incident | enregistrer l’incident tout de suite // faire les premières actions prévues // escalader comme le prévoit la procédure | Des premières étapes justes limitent les dégâts | Un ticket d’incident avec premières actions et escalade',
      ],
      [
        'Can handle common incidents alone: malware, phishing or account compromise contained, eradicated and closed with a report | Handle a common incident end to end | contain before investigating deeply // remove the cause // write a short report | Most incidents are common ones handled well | Common incidents closed with reports',
        'Sait traiter seul les incidents courants : maliciel, hameçonnage ou compromission de compte confinés, éradiqués et clos avec un rapport | Traiter un incident courant de bout en bout | confiner avant d’enquêter en profondeur // supprimer la cause // rédiger un court rapport | La plupart des incidents sont courants et bien traités | Des incidents courants clos avec rapports',
      ],
      [
        'Can lead the response to a serious incident: team coordinated, containment decided with the business, communication and legal notifications handled, recovery and lessons learned | Lead the response to a serious incident | set roles and a rhythm of updates // decide containment with the business // meet notification deadlines | Serious incidents need one clear lead | A serious incident led to recovery with a lessons-learned review',
        'Sait diriger la réponse à un incident grave : équipe coordonnée, confinement décidé avec le métier, communication et notifications légales gérées, reprise et retour d’expérience | Diriger la réponse à un incident grave | fixer les rôles et un rythme de points // décider du confinement avec le métier // tenir les délais de notification | Un incident grave a besoin d’un pilote clair | Un incident grave mené jusqu’à la reprise avec retour d’expérience',
      ],
      [
        'Can handle major crises: ransomware or nation-state intrusion, crisis cell with executives, authorities and providers, business restored, decisions that held | Lead the technical side of a major crisis | work with the crisis cell and authorities // rebuild from trusted bases // keep a decision log | Crises are won by preparation and calm leadership | A major crisis handled with business restored',
        'Sait faire face aux crises majeures : rançongiciel ou intrusion étatique, cellule de crise avec direction, autorités et prestataires, activité rétablie, décisions qui ont tenu | Diriger le volet technique d’une crise majeure | travailler avec la cellule de crise et les autorités // reconstruire depuis des bases de confiance // tenir un journal des décisions | Une crise se gagne par la préparation et un pilotage calme | Une crise majeure traitée avec activité rétablie',
      ],
      [
        'Can shape incident response practice: playbooks or methods adopted by CSIRTs, lessons published, responders trained, active in CSIRT networks | Shape incident response practice | share playbooks and lessons // take part in CSIRT networks // train responders | Responders learn fastest from each other’s incidents | Playbooks or lessons adopted by other CSIRTs',
        'Sait faire évoluer la pratique de réponse aux incidents : playbooks ou méthodes repris par des CSIRT, enseignements publiés, intervenants formés, actif dans les réseaux de CSIRT | Faire évoluer la pratique de réponse aux incidents | partager playbooks et enseignements // participer aux réseaux de CSIRT // former des intervenants | Les intervenants apprennent le plus vite des incidents des autres | Des playbooks ou enseignements repris par d’autres CSIRT',
      ],
    ],

  'Propose and manage risk-sharing options': [
    [
      'Can list the risk-sharing options for a risk with help: insurance, contract clause or outsourcing named, with what each covers | List risk-sharing options for a risk | name each option // say what it covers and what it does not // ask legal or finance | Sharing a risk never removes it entirely | A list of options with coverage noted',
      'Sait lister les options de partage d’un risque, accompagné : assurance, clause contractuelle ou externalisation nommées, avec ce que chacune couvre | Lister les options de partage d’un risque | nommer chaque option // dire ce qu’elle couvre et ne couvre pas // consulter le juridique ou la finance | Partager un risque ne le supprime jamais entièrement | Une liste d’options avec leur couverture',
    ],
    [
      'Can propose a sharing option for a risk: costs compared, contract or insurance clauses checked, recommendation made to the owner | Propose a risk-sharing option | compare cost with residual risk // read the exclusions // recommend one option | Exclusions decide what is really covered | A recommendation accepted by the risk owner',
      'Sait proposer une option de partage pour un risque : coûts comparés, clauses de contrat ou d’assurance vérifiées, recommandation faite au propriétaire | Proposer une option de partage d’un risque | comparer le coût au risque résiduel // lire les exclusions // recommander une option | Les exclusions décident de ce qui est vraiment couvert | Une recommandation acceptée par le propriétaire du risque',
    ],
    [
      'Can manage risk sharing for the organisation: cyber insurance programme, security clauses in supplier contracts, shared risks monitored over time | Manage cyber insurance and contract risk sharing | prepare insurance questionnaires honestly // put security clauses in contracts // monitor providers | Shared risks come back if partners fail | An insurance programme and supplier clauses in place and monitored',
      'Sait gérer le partage des risques pour l’organisation : programme d’assurance cyber, clauses de sécurité dans les contrats fournisseurs, risques partagés suivis dans la durée | Gérer l’assurance cyber et le partage contractuel des risques | remplir honnêtement les questionnaires d’assurance // intégrer des clauses de sécurité aux contrats // suivre les prestataires | Un risque partagé revient si le partenaire défaille | Un programme d’assurance et des clauses fournisseurs en place et suivis',
    ],
    [
      'Can negotiate risk sharing in complex cases: large contracts or insurance placements negotiated, claims handled after an incident, terms that held | Negotiate risk sharing in complex deals | quantify the risk in money // negotiate exclusions and limits // prepare for a claim before it happens | Terms are tested only when a loss occurs | Negotiated terms that held during a claim or dispute',
      'Sait négocier le partage des risques dans des cas complexes : grands contrats ou placements d’assurance négociés, sinistres gérés après incident, clauses qui ont tenu | Négocier le partage des risques dans des affaires complexes | chiffrer le risque en argent // négocier exclusions et plafonds // préparer un sinistre avant qu’il arrive | Les clauses ne sont éprouvées qu’en cas de perte | Des clauses négociées qui ont tenu lors d’un sinistre ou d’un litige',
    ],
    [
      'Can shape how cyber risk is shared in a market: contributions to insurance models, contract standards or sector schemes, advice sought by insurers or regulators | Shape cyber risk-sharing practice | share loss data responsibly // contribute to contract standards // advise insurers and regulators | Better risk sharing makes cyber risk insurable | Contributions adopted by insurers, standards or sector schemes',
      'Sait faire évoluer la façon dont un marché partage le risque cyber : contributions aux modèles d’assurance, standards contractuels ou dispositifs sectoriels, conseil sollicité par assureurs ou régulateurs | Faire évoluer la pratique du partage du risque cyber | partager les données de sinistres de façon responsable // contribuer aux standards contractuels // conseiller assureurs et régulateurs | Un meilleur partage du risque rend le risque cyber assurable | Des contributions reprises par des assureurs, des standards ou des dispositifs sectoriels',
    ],
  ],

  'Propose cybersecurity architectures based on stakeholder’s needs and budget': [
    [
      'Can match a small project to a known architecture pattern with a template: needs and budget noted, pattern suggested, reviewed by an architect | Match a project to a known pattern | note needs and budget first // pick from known patterns // ask an architect to review | Starting from patterns avoids reinventing mistakes | A filled needs sheet with a pattern suggested',
      'Sait rapprocher un petit projet d’un modèle d’architecture connu avec un gabarit : besoins et budget notés, modèle suggéré, relu par un architecte | Rapprocher un projet d’un modèle connu | noter d’abord besoins et budget // choisir parmi des modèles connus // faire relire par un architecte | Partir de modèles évite de réinventer des erreurs | Une fiche de besoins remplie avec un modèle suggéré',
    ],
    [
      'Can propose an architecture for a common need: two options with costs and risks, recommendation that fits the budget | Propose architecture options within a budget | give at least two options // cost each one // state residual risks | Stakeholders decide better between clear options | A proposal with options chosen by the stakeholder',
      'Sait proposer une architecture pour un besoin courant : deux options avec coûts et risques, recommandation qui tient dans le budget | Proposer des options d’architecture dans un budget | donner au moins deux options // chiffrer chacune // dire les risques résiduels | Les parties prenantes décident mieux entre des options claires | Une proposition dont une option a été retenue',
    ],
    [
      'Can propose architectures for business programmes: many stakeholders’ needs balanced, total cost over years estimated, proposal approved and built | Propose architectures for a programme | balance stakeholders’ needs openly // estimate total cost of ownership // keep the proposal buildable | Architectures must survive the budget and the years | An architecture approved and built within budget',
      'Sait proposer des architectures pour des programmes métier : besoins de nombreuses parties prenantes équilibrés, coût total sur plusieurs années estimé, proposition approuvée et réalisée | Proposer des architectures pour un programme | équilibrer ouvertement les besoins // estimer le coût total de possession // garder la proposition réalisable | Une architecture doit survivre au budget et aux années | Une architecture approuvée et réalisée dans le budget',
    ],
    [
      'Can propose architectures under hard constraints: tight budgets, conflicting stakeholders or critical systems, creative options that meet the need | Design under hard constraints | find what really matters to each stakeholder // look for creative, cheaper options // prove the option meets the need | Constraints test an architect’s judgement | An architecture delivered under hard constraints',
      'Sait proposer des architectures sous fortes contraintes : budgets serrés, parties prenantes en conflit ou systèmes critiques, options créatives qui répondent au besoin | Concevoir sous fortes contraintes | trouver ce qui compte vraiment pour chaque partie prenante // chercher des options créatives et moins chères // prouver que l’option répond au besoin | Les contraintes éprouvent le jugement de l’architecte | Une architecture livrée sous fortes contraintes',
    ],
    [
      'Can shape architecture proposal practice: costing models, reference options or decision records adopted across the organisation or the sector | Share architecture costing and decision practice | publish reference options with costs // keep decision records // coach architects | Shared practice makes proposals comparable and faster | Costing models or reference options adopted by others',
      'Sait faire évoluer la pratique de proposition d’architecture : modèles de chiffrage, options de référence ou registres de décisions adoptés dans l’organisation ou le secteur | Partager pratiques de chiffrage et de décision d’architecture | publier des options de référence chiffrées // tenir des registres de décisions // accompagner des architectes | Une pratique partagée rend les propositions comparables et plus rapides | Des modèles de chiffrage ou options de référence adoptés par d’autres',
    ],
  ],

  'Provide training towards cybersecurity and data protection professional certifications': [
    [
      'Can help learners revise one domain of a certification with prepared material: questions answered, practice test run | Run a revision session on one domain | follow the official syllabus // use practice questions // note topics learners struggle with | Certifications test a defined syllabus | A revision session with practice results',
      'Sait aider des apprenants à réviser un domaine d’une certification avec des supports préparés : questions traitées, examen blanc lancé | Animer une séance de révision sur un domaine | suivre le programme officiel // utiliser des questions d’entraînement // noter les sujets qui posent problème | Une certification teste un programme défini | Une séance de révision avec résultats d’entraînement',
    ],
    [
      'Can deliver a full certification preparation course: all domains covered, practice exams, learners’ weak areas coached | Deliver a certification preparation course | cover every domain of the syllabus // run timed practice exams // coach individual weak areas | Pass rates show the course works | A course with learners’ pass rates',
      'Sait animer une préparation complète à une certification : tous les domaines couverts, examens blancs, points faibles des apprenants travaillés | Animer une préparation à une certification | couvrir chaque domaine du programme // organiser des examens blancs chronométrés // travailler les points faibles individuels | Les taux de réussite montrent que la préparation fonctionne | Une préparation avec les taux de réussite des apprenants',
    ],
    [
      'Can build and run certification programmes: courses for several certifications, accredited trainer status, pass rates above average, content kept current | Build a certification preparation programme | follow syllabus updates // track pass rates // gather feedback after exams | Syllabi change; outdated courses fail learners | Accredited courses with pass rates above average',
      'Sait construire et animer des programmes de certification : préparations à plusieurs certifications, statut de formateur accrédité, taux de réussite au-dessus de la moyenne, contenus à jour | Construire un programme de préparation aux certifications | suivre les évolutions des programmes // suivre les taux de réussite // recueillir les retours après examen | Les programmes évoluent : une préparation dépassée fait échouer | Des préparations accréditées avec des taux de réussite au-dessus de la moyenne',
    ],
    [
      'Can prepare learners for demanding certifications: hands-on expert exams or mixed audiences prepared, learners who struggled brought to success | Prepare learners for demanding exams | build hands-on labs // diagnose each learner’s gaps // keep motivation over long preparations | Hard exams need practice and persistence, not only content | Learners passing demanding certifications',
      'Sait préparer à des certifications exigeantes : examens pratiques de niveau expert ou publics mêlés préparés, apprenants en difficulté menés à la réussite | Préparer à des examens exigeants | bâtir des labos pratiques // diagnostiquer les manques de chaque apprenant // entretenir la motivation sur de longues préparations | Les examens durs demandent pratique et persévérance, pas seulement du contenu | Des apprenants qui réussissent des certifications exigeantes',
    ],
    [
      'Can shape certifications themselves: exam questions or syllabi written for certification bodies, trainers trained, certification schemes improved | Contribute to certification schemes | write exam items to the body’s rules // align syllabi with job reality // train other trainers | Certifications are worth what their design is worth | Contributions to syllabi or exams of certification bodies',
      'Sait faire évoluer les certifications elles-mêmes : questions d’examen ou programmes rédigés pour des organismes certificateurs, formateurs formés, dispositifs de certification améliorés | Contribuer aux dispositifs de certification | rédiger des questions selon les règles de l’organisme // aligner les programmes sur la réalité du métier // former d’autres formateurs | Une certification vaut ce que vaut sa conception | Des contributions aux programmes ou examens d’organismes certificateurs',
    ],
  ],

  'Review and enhance security documents, reports, SLAs and ensure the security objectives': [
    [
      'Can proofread a security document against a checklist: references, dates, owners and consistency checked, remarks listed | Proofread a security document | use the review checklist // check references and dates // list remarks clearly | Errors in documents undermine trust and audits | A remark list for a document',
      'Sait relire un document de sécurité avec une liste de contrôle : références, dates, responsables et cohérence vérifiés, remarques listées | Relire un document de sécurité | utiliser la liste de relecture // vérifier références et dates // lister clairement les remarques | Les erreurs dans les documents minent la confiance et les audits | Une liste de remarques sur un document',
    ],
    [
      'Can review an SLA or a report for security: objectives measurable, gaps with requirements found, improvements proposed and accepted | Review an SLA or report for security | check objectives are measurable // compare with requirements // propose precise wording | Vague objectives cannot be enforced | Accepted changes to an SLA or report',
      'Sait revoir un engagement de service ou un rapport sous l’angle sécurité : objectifs mesurables, écarts avec les exigences trouvés, améliorations proposées et acceptées | Revoir un engagement de service ou un rapport sous l’angle sécurité | vérifier que les objectifs sont mesurables // comparer aux exigences // proposer une rédaction précise | Un objectif flou ne peut être exigé | Des modifications acceptées d’un engagement ou d’un rapport',
    ],
    [
      'Can ensure security objectives are met through documents and SLAs: providers’ reports checked against SLAs, penalties or actions triggered, documents improved | Hold providers to security objectives | check reports against SLAs monthly // trigger actions on misses // improve SLAs at renewal | Unchecked SLAs drift | Provider reviews with actions on missed objectives',
      'Sait garantir l’atteinte des objectifs de sécurité par les documents et engagements : rapports des prestataires vérifiés au regard des engagements, pénalités ou actions déclenchées, documents améliorés | Tenir les prestataires à leurs objectifs de sécurité | vérifier les rapports chaque mois // déclencher des actions en cas d’écart // améliorer les engagements au renouvellement | Des engagements non vérifiés dérivent | Des revues de prestataires avec actions sur les objectifs manqués',
    ],
    [
      'Can improve documentation and SLAs across complex supply chains: objectives aligned across many providers, reporting automated, disputes resolved | Align security objectives across providers | harmonise SLAs across providers // automate reporting // resolve disputes with facts | Complex chains need one coherent set of objectives | Harmonised SLAs and automated reporting across providers',
      'Sait améliorer documents et engagements sur des chaînes de prestataires complexes : objectifs alignés entre de nombreux prestataires, reporting automatisé, litiges résolus | Aligner les objectifs de sécurité entre prestataires | harmoniser les engagements entre prestataires // automatiser le reporting // résoudre les litiges par les faits | Une chaîne complexe a besoin d’un ensemble d’objectifs cohérent | Des engagements harmonisés et un reporting automatisé entre prestataires',
    ],
    [
      'Can set standards for security documents and SLAs: templates or clauses adopted by other organisations or a sector, reviewers trained | Define standard security clauses and templates | build from tested contracts // share templates // train reviewers | Standard clauses save time and close gaps | Templates or clauses adopted by other organisations',
      'Sait fixer les standards des documents et engagements de sécurité : modèles ou clauses repris par d’autres organisations ou un secteur, relecteurs formés | Définir des clauses et modèles de sécurité types | partir de contrats éprouvés // partager les modèles // former des relecteurs | Des clauses types font gagner du temps et ferment les trous | Des modèles ou clauses adoptés par d’autres organisations',
    ],
  ],

  'Review codes assess their security': [
    [
      'Can run a static analysis tool on a small codebase and sort its results with help: true and false positives separated, notes kept | Run a static analyser and sort results | run it on the right branch // check each result in the code // mark false positives with a reason | Tools find candidates; people confirm them | A sorted result list with reasons',
      'Sait lancer un outil d’analyse statique sur une petite base de code et trier ses résultats, accompagné : vrais et faux positifs séparés, notes tenues | Lancer un analyseur statique et trier les résultats | le lancer sur la bonne branche // vérifier chaque résultat dans le code // marquer les faux positifs avec une raison | Les outils trouvent des candidats, les personnes confirment | Une liste de résultats triée avec raisons',
    ],
    [
      'Can review code alone for common flaws: input handling, authentication, secrets and dependencies checked, findings with fixes proposed | Review code for common flaws | follow the data from input to output // check authentication and secrets // propose a fix for each finding | Fixes proposed with findings get applied faster | Review comments with fixes accepted by developers',
      'Sait relire seul du code pour les défauts courants : traitement des entrées, authentification, secrets et dépendances vérifiés, constats avec correctifs proposés | Relire du code pour les défauts courants | suivre la donnée de l’entrée à la sortie // vérifier authentification et secrets // proposer un correctif par constat | Un correctif proposé avec le constat est appliqué plus vite | Des commentaires de relecture avec correctifs acceptés par les développeurs',
    ],
    [
      'Can assess the security of a real application’s code: architecture understood, risky areas prioritised, manual and tool review combined, report developers act on | Assess an application’s code security | understand the architecture first // focus on risky areas // combine manual and tool review | Time is limited: focus where attackers would look | A code review report acted on by developers',
      'Sait évaluer la sécurité du code d’une application réelle : architecture comprise, zones à risque priorisées, relecture manuelle et outillée combinées, rapport sur lequel les développeurs agissent | Évaluer la sécurité du code d’une application | comprendre d’abord l’architecture // se concentrer sur les zones à risque // combiner relecture manuelle et outils | Le temps est compté : regarder là où regarderait l’attaquant | Un rapport de relecture suivi d’actions par les développeurs',
    ],
    [
      'Can review complex code and find subtle flaws: cryptographic misuse, race conditions or logic flaws found in large or low-level code | Find subtle flaws in complex code | read for logic, not only patterns // build tests to confirm // explain the flaw clearly | Subtle flaws escape tools and cause the worst breaches | Subtle flaws confirmed and fixed',
      'Sait relire du code complexe et trouver des défauts subtils : mauvais usage de la cryptographie, situations de concurrence ou défauts de logique trouvés dans du code volumineux ou bas niveau | Trouver des défauts subtils dans du code complexe | lire la logique, pas seulement les motifs // écrire des tests pour confirmer // expliquer clairement le défaut | Les défauts subtils échappent aux outils et causent les pires intrusions | Des défauts subtils confirmés et corrigés',
    ],
    [
      'Can shape secure code review: review guides, rules for analysis tools or training adopted widely, reviewers coached | Improve secure code review practice | write rules for tools from real findings // publish review guides // coach reviewers | Good review practice prevents flaws at scale | Rules or guides adopted by other teams',
      'Sait faire évoluer la relecture de code sécurisée : guides de relecture, règles pour les outils d’analyse ou formations largement adoptés, relecteurs accompagnés | Améliorer la pratique de relecture de code sécurisée | écrire des règles d’outils à partir de vrais constats // publier des guides de relecture // accompagner des relecteurs | Une bonne pratique de relecture prévient les défauts à grande échelle | Des règles ou guides adoptés par d’autres équipes',
    ],
  ],

  'Select appropriate specifications, procedures and controls': [
    [
      'Can pick controls for a simple case from a catalogue with help: controls listed with the risk each one covers | Pick controls from a catalogue | start from the risk // use a known catalogue // say which risk each control covers | Controls must answer a risk, not a habit | A short list of controls with risks covered',
      'Sait choisir des mesures pour un cas simple dans un catalogue, accompagné : mesures listées avec le risque que chacune couvre | Choisir des mesures dans un catalogue | partir du risque // utiliser un catalogue connu // dire quel risque chaque mesure couvre | Une mesure doit répondre à un risque, pas à une habitude | Une courte liste de mesures avec les risques couverts',
    ],
    [
      'Can select controls and procedures for a system: options compared on cost and effect, choice justified, procedures written | Select controls for a system | compare options on cost and effect // justify each choice // write the matching procedure | Justified choices survive audits and budget reviews | A justified control set for a system',
      'Sait sélectionner mesures et procédures pour un système : options comparées sur le coût et l’effet, choix justifié, procédures rédigées | Sélectionner les mesures d’un système | comparer les options sur le coût et l’effet // justifier chaque choix // rédiger la procédure correspondante | Un choix justifié survit aux audits et aux revues budgétaires | Un jeu de mesures justifié pour un système',
    ],
    [
      'Can select the control baseline of an organisation: catalogue tailored to risks and rules, specifications set for projects, kept current | Tailor a control baseline for the organisation | tailor a recognised catalogue // set specifications for projects // review it yearly | A tailored baseline avoids both gaps and overkill | A control baseline used by projects',
      'Sait sélectionner le socle de mesures d’une organisation : catalogue adapté aux risques et aux règles, spécifications fixées pour les projets, tenu à jour | Adapter un socle de mesures pour l’organisation | adapter un catalogue reconnu // fixer les spécifications pour les projets // le revoir chaque année | Un socle adapté évite à la fois les trous et l’excès | Un socle de mesures utilisé par les projets',
    ],
    [
      'Can select controls in complex or novel cases: new technologies or conflicting requirements, controls chosen where no catalogue fits, effect verified | Choose controls where no catalogue fits | reason from the threat and the system // test the control’s effect // document the reasoning | New technologies outrun catalogues | Controls for a novel case verified by tests',
      'Sait sélectionner des mesures dans des cas complexes ou inédits : technologies nouvelles ou exigences contradictoires, mesures choisies là où aucun catalogue ne convient, effet vérifié | Choisir des mesures là où aucun catalogue ne convient | raisonner à partir de la menace et du système // tester l’effet de la mesure // documenter le raisonnement | Les technologies nouvelles devancent les catalogues | Des mesures pour un cas inédit vérifiées par des tests',
    ],
    [
      'Can shape control catalogues: contributions to catalogues or specifications used by a sector or standard bodies, selection methods taught | Contribute to control catalogues | propose controls from field experience // contribute to standard bodies // teach selection methods | Better catalogues help everyone choose well | Contributions adopted in catalogues or specifications',
      'Sait faire évoluer les catalogues de mesures : contributions à des catalogues ou spécifications utilisés par un secteur ou des normalisateurs, méthodes de sélection enseignées | Contribuer aux catalogues de mesures | proposer des mesures issues du terrain // contribuer aux travaux de normalisation // enseigner les méthodes de sélection | De meilleurs catalogues aident chacun à bien choisir | Des contributions retenues dans des catalogues ou spécifications',
    ],
  ],

  'Understand legal framework modifications implications to the organisation’s cybersecurity and data protection strategy and policies':
    [
      [
        'Can spot that a law or rule has changed and pass it on, with help: change summarised, source and date noted | Flag a change in the legal framework | follow official sources // summarise what changed // pass it to the right person | Changes missed today become non-compliance tomorrow | Changes flagged with sources',
        'Sait repérer qu’une loi ou une règle a changé et le transmettre, accompagné : changement résumé, source et date notées | Signaler un changement du cadre juridique | suivre les sources officielles // résumer ce qui change // transmettre à la bonne personne | Un changement manqué aujourd’hui devient une non-conformité demain | Des changements signalés avec leurs sources',
      ],
      [
        'Can assess what a legal change means for policies: affected policies listed, required changes drafted, deadlines noted | Assess a legal change’s effect on policies | list affected policies // draft the required changes // note the deadlines | Policies must follow the law they implement | An impact note with draft policy changes',
        'Sait évaluer ce qu’un changement juridique implique pour les politiques : politiques touchées listées, modifications nécessaires rédigées, échéances notées | Évaluer l’effet d’un changement juridique sur les politiques | lister les politiques touchées // rédiger les modifications nécessaires // noter les échéances | Les politiques doivent suivre le droit qu’elles mettent en œuvre | Une note d’impact avec projets de modification des politiques',
      ],
      [
        'Can lead the adaptation to a new regime: NIS 2, DORA, AI Act or similar analysed, programme set up, strategy and policies adapted on time | Lead the adaptation to a new legal regime | analyse the text early // set up a programme with owners // meet the application date | New regimes take years to implement | A programme that met the application date',
        'Sait conduire l’adaptation à un nouveau régime : NIS 2, DORA, AI Act ou équivalent analysé, programme lancé, stratégie et politiques adaptées à temps | Conduire l’adaptation à un nouveau régime juridique | analyser le texte tôt // lancer un programme avec des responsables // tenir la date d’application | Un nouveau régime prend des années à mettre en œuvre | Un programme qui a tenu la date d’application',
      ],
      [
        'Can anticipate legal change: drafts followed before adoption, strategy prepared, interpretation of unclear texts argued with authorities | Anticipate legal changes | follow drafts and consultations // prepare before adoption // argue interpretations with authorities | Preparation before adoption spreads the cost | Measures ready when a text came into force',
        'Sait anticiper les évolutions juridiques : projets suivis avant adoption, stratégie préparée, interprétation des textes flous argumentée avec les autorités | Anticiper les évolutions juridiques | suivre projets et consultations // se préparer avant l’adoption // argumenter les interprétations avec les autorités | Se préparer avant l’adoption étale le coût | Des mesures prêtes à l’entrée en vigueur d’un texte',
      ],
      [
        'Can shape how legal change is understood: analyses published, sought by peers, authorities or professional bodies, interpretations widely followed | Share analyses of legal change | publish practical analyses // engage with authorities // speak in professional networks | Shared analyses help a sector adapt together | Analyses cited or followed by peers or authorities',
        'Sait orienter la compréhension des évolutions juridiques : analyses publiées, sollicité par des pairs, des autorités ou des organisations professionnelles, interprétations largement suivies | Partager des analyses des évolutions juridiques | publier des analyses pratiques // dialoguer avec les autorités // intervenir dans les réseaux professionnels | Des analyses partagées aident un secteur à s’adapter ensemble | Des analyses citées ou suivies par des pairs ou des autorités',
      ],
    ],

  'Use and apply CTI platforms and tools': [
    [
      'Can search and read data in a CTI platform such as MISP or OpenCTI: indicator looked up, related events and context read | Look up an indicator in a CTI platform | search the exact value // read the context and source // note the confidence | Platforms hold context that raw indicators lack | An indicator lookup with context noted',
      'Sait chercher et lire des données dans une plateforme de CTI comme MISP ou OpenCTI : indicateur recherché, événements liés et contexte lus | Rechercher un indicateur dans une plateforme de CTI | chercher la valeur exacte // lire le contexte et la source // noter la confiance | Les plateformes contiennent le contexte qui manque aux indicateurs bruts | Une recherche d’indicateur avec contexte noté',
    ],
    [
      'Can feed and use a CTI platform alone: events created with tags and confidence, feeds managed, data exported to detection tools | Create and share intelligence in a platform | tag events consistently // set confidence and sharing level // export to detection tools | Well-structured data is usable by tools and peers | Events created and used by detection tools',
      'Sait alimenter et exploiter seul une plateforme de CTI : événements créés avec étiquettes et confiance, flux gérés, données exportées vers les outils de détection | Créer et partager du renseignement dans une plateforme | étiqueter les événements de façon cohérente // fixer confiance et niveau de partage // exporter vers les outils de détection | Des données bien structurées servent aux outils et aux pairs | Des événements créés et utilisés par les outils de détection',
    ],
    [
      'Can run the CTI platform of a team: data model, taxonomies and sharing rules set, integrations with SIEM and SOAR, quality maintained | Run a team’s CTI platform | set taxonomies and sharing rules // integrate with SIEM and SOAR // clean old data regularly | A messy platform is not used | A platform with integrations and data quality maintained',
      'Sait administrer la plateforme de CTI d’une équipe : modèle de données, taxonomies et règles de partage fixés, intégrations avec SIEM et SOAR, qualité entretenue | Administrer la plateforme de CTI d’une équipe | fixer taxonomies et règles de partage // intégrer au SIEM et au SOAR // nettoyer régulièrement les données anciennes | Une plateforme en désordre n’est pas utilisée | Une plateforme avec intégrations et qualité des données entretenues',
    ],
    [
      'Can get the most out of CTI tools at scale: several platforms federated, sharing communities connected, tooling extended to fit analysts’ needs | Federate CTI platforms and communities | connect trusted communities // extend tools for analysts’ needs // measure use and value | Intelligence is worth more when it flows between trusted parties | Federated platforms exchanging intelligence with partners',
      'Sait tirer le meilleur des outils de CTI à grande échelle : plusieurs plateformes fédérées, communautés de partage connectées, outils étendus selon les besoins des analystes | Fédérer plateformes et communautés de CTI | connecter des communautés de confiance // étendre les outils aux besoins des analystes // mesurer usage et valeur | Le renseignement vaut plus quand il circule entre parties de confiance | Des plateformes fédérées qui échangent du renseignement avec des partenaires',
    ],
    [
      'Can shape CTI tooling: contributions to open platforms or standards (STIX, TAXII, MISP), modules others use, practitioners trained | Contribute to CTI platforms and standards | contribute code or taxonomies // follow open standards // train practitioners | Open tools and standards help every defender | Contributions merged in open CTI platforms or standards',
      'Sait faire évoluer l’outillage de CTI : contributions aux plateformes ou standards ouverts (STIX, TAXII, MISP), modules utilisés par d’autres, praticiens formés | Contribuer aux plateformes et standards de CTI | contribuer du code ou des taxonomies // suivre les standards ouverts // former des praticiens | Outils et standards ouverts aident tous les défenseurs | Des contributions intégrées à des plateformes ou standards ouverts de CTI',
    ],
  ],

  'Use penetration testing tools effectively': [
    [
      'Can run a common tool such as Nmap or Burp Suite on a lab target following a guide: scan run, results read, open services noted | Run a scan on a lab target | check the target is in scope // start with safe options // save the output | Tools are only as good as the reading of their results | Saved scan results with services noted',
      'Sait lancer un outil courant comme Nmap ou Burp Suite sur une cible de labo en suivant un guide : scan lancé, résultats lus, services ouverts notés | Lancer un scan sur une cible de labo | vérifier que la cible est dans le périmètre // commencer par des options sans risque // sauvegarder la sortie | Un outil ne vaut que par la lecture de ses résultats | Des résultats de scan sauvegardés avec services notés',
    ],
    [
      'Can choose and tune tools for a test alone: right tool per phase, options tuned to avoid disruption, false positives checked by hand | Choose and tune tools for a test | pick the tool for each phase // tune speed and options for the target // verify findings by hand | Untuned tools disrupt clients and report noise | A test run with tuned tools and verified findings',
      'Sait choisir et régler seul les outils d’un test : bon outil par phase, options réglées pour ne pas perturber, faux positifs vérifiés à la main | Choisir et régler les outils d’un test | choisir l’outil de chaque phase // régler vitesse et options selon la cible // vérifier les constats à la main | Un outil mal réglé perturbe le client et produit du bruit | Un test mené avec des outils réglés et des constats vérifiés',
    ],
    [
      'Can use tools efficiently on real engagements: toolchain combined and automated, evidence captured as you go, coverage achieved within the time box | Run an efficient toolchain on engagements | automate repetitive phases // capture evidence as you go // check coverage against scope | Efficiency leaves time for manual depth | An engagement with full coverage in the time box',
      'Sait utiliser efficacement les outils en mission réelle : chaîne d’outils combinée et automatisée, preuves capturées au fil de l’eau, couverture atteinte dans le temps imparti | Mener une chaîne d’outils efficace en mission | automatiser les phases répétitives // capturer les preuves au fil de l’eau // vérifier la couverture au regard du périmètre | L’efficacité laisse du temps pour la profondeur manuelle | Une mission avec couverture complète dans le temps imparti',
    ],
    [
      'Can extend tools when they fall short: plugins, scripts or custom tools written for unusual targets, tools evading defences in red team work | Extend tools for unusual targets | know the tool’s internals // write plugins or scripts // test custom tools safely | Standard tools miss non-standard targets | Custom tooling that found what standard tools missed',
      'Sait étendre les outils quand ils ne suffisent pas : extensions, scripts ou outils sur mesure écrits pour des cibles inhabituelles, outils qui contournent les défenses en red team | Étendre les outils pour des cibles inhabituelles | connaître le fonctionnement interne de l’outil // écrire extensions ou scripts // tester sans risque les outils sur mesure | Les outils standards ratent les cibles non standards | Un outillage sur mesure qui a trouvé ce que les outils standards manquaient',
    ],
    [
      'Can build tools the profession uses: open-source pentest tools or major contributions maintained, used by many testers | Build pentest tools for the community | solve a real gap // document and maintain it // handle disclosure of misuse risks | Good tools raise the level of every tester | A tool or contribution widely used by testers',
      'Sait créer des outils utilisés par le métier : outils de test d’intrusion open source ou contributions majeures maintenus, utilisés par de nombreux testeurs | Créer des outils de test d’intrusion pour la communauté | combler un vrai manque // documenter et maintenir // gérer les risques de détournement | De bons outils élèvent le niveau de chaque testeur | Un outil ou une contribution largement utilisé par les testeurs',
    ],
  ],

  'Utilise existing cybersecurity-related training resources': [
    [
      'Can find a ready resource for a topic and use it in a session: MOOC, lab or ANSSI guide chosen from a list, used as planned | Use a ready resource in a session | check the resource yourself first // fit it to the time available // cite the source | Good resources already exist for most topics | A session built on an existing resource',
      'Sait trouver une ressource prête pour un sujet et l’utiliser en séance : MOOC, labo ou guide ANSSI choisi dans une liste, utilisé comme prévu | Utiliser une ressource prête en séance | tester d’abord la ressource soi-même // l’ajuster au temps disponible // citer la source | De bonnes ressources existent déjà pour la plupart des sujets | Une séance construite sur une ressource existante',
    ],
    [
      'Can select and adapt resources for a course: several resources compared on quality and fit, licences checked, adapted to the audience | Select and adapt existing resources | compare quality and fit // check licences // adapt to the audience | Reusing well saves design time for what is missing | A course built from adapted resources',
      'Sait sélectionner et adapter des ressources pour une formation : plusieurs ressources comparées sur la qualité et l’adéquation, licences vérifiées, adaptées au public | Sélectionner et adapter des ressources existantes | comparer qualité et adéquation // vérifier les licences // adapter au public | Bien réutiliser libère du temps de conception pour ce qui manque | Une formation construite à partir de ressources adaptées',
    ],
    [
      'Can build programmes mostly from existing resources: catalogue of vetted resources kept, learning paths assembled, gaps identified for new content | Curate a catalogue of training resources | vet each resource // map resources to objectives // flag gaps for new content | Curation is faster and often better than creation | A curated catalogue used to build learning paths',
      'Sait construire des parcours surtout à partir de ressources existantes : catalogue de ressources vérifiées tenu, parcours assemblés, manques identifiés pour de nouveaux contenus | Tenir un catalogue de ressources de formation | vérifier chaque ressource // relier les ressources aux objectifs // signaler les manques pour de nouveaux contenus | Sélectionner est plus rapide et souvent meilleur que créer | Un catalogue de ressources utilisé pour construire des parcours',
    ],
    [
      'Can combine resources for demanding or large audiences: national platforms, ranges and partner content integrated, quality checked, results tracked | Integrate external platforms and partner content | agree access and costs with partners // check quality and fit // track learners’ results | Large audiences need many sources working together | A programme integrating several external platforms with results tracked',
      'Sait combiner des ressources pour des publics exigeants ou nombreux : plateformes nationales, cyber ranges et contenus partenaires intégrés, qualité vérifiée, résultats suivis | Intégrer des plateformes externes et des contenus partenaires | convenir des accès et coûts avec les partenaires // vérifier qualité et adéquation // suivre les résultats des apprenants | Un large public a besoin de nombreuses sources qui fonctionnent ensemble | Un programme intégrant plusieurs plateformes externes avec résultats suivis',
    ],
    [
      'Can shape the shared pool of resources: open resources reviewed, improved or published, catalogues used by other trainers or institutions | Improve shared training resources | contribute fixes to open resources // publish curated catalogues // share reviews with trainers | A better shared pool helps every trainer | Contributions to open resources or catalogues used by others',
      'Sait enrichir le fonds commun de ressources : ressources ouvertes relues, améliorées ou publiées, catalogues utilisés par d’autres formateurs ou établissements | Améliorer les ressources de formation partagées | contribuer des corrections aux ressources ouvertes // publier des catalogues sélectionnés // partager ses avis avec les formateurs | Un meilleur fonds commun aide chaque formateur | Des contributions à des ressources ouvertes ou des catalogues utilisés par d’autres',
    ],
  ],

  'Work on operating systems, servers, clouds and relevant infrastructures': [
    [
      'Can do basic tasks on a Linux or Windows system with a guide: users, services and files managed, logs found | Perform basic system administration | use the documented commands // check the result of each command // note what you changed | Every security task runs on systems you must handle | Tasks done with a change note',
      'Sait réaliser les tâches de base sur un système Linux ou Windows avec un guide : utilisateurs, services et fichiers gérés, journaux trouvés | Réaliser l’administration système de base | utiliser les commandes documentées // vérifier le résultat de chaque commande // noter ce qui a été modifié | Chaque tâche de sécurité s’exerce sur des systèmes à manipuler | Des tâches réalisées avec une note de changement',
    ],
    [
      'Can work alone on servers and cloud resources: investigate a server, collect data, isolate a machine or a cloud instance without breaking services | Act on servers and cloud during an incident | know the commands for each platform // collect before changing // isolate without destroying evidence | Responders must act on systems safely and quickly | Systems isolated and data collected during an incident',
      'Sait intervenir seul sur des serveurs et ressources cloud : investiguer un serveur, collecter des données, isoler une machine ou une instance cloud sans casser les services | Intervenir sur serveurs et cloud pendant un incident | connaître les commandes de chaque plateforme // collecter avant de modifier // isoler sans détruire les preuves | Les intervenants doivent agir sur les systèmes vite et sans risque | Des systèmes isolés et des données collectées pendant un incident',
    ],
    [
      'Can work across mixed infrastructures: on-premises, cloud and containers handled, access and logging understood on each, response actions scripted | Work across mixed infrastructures | know identity and logging on each platform // script common actions // test actions on non-production first | Attackers move across platforms; responders must too | Scripted response actions used on several platforms',
      'Sait travailler sur des infrastructures mixtes : sur site, cloud et conteneurs maîtrisés, accès et journalisation compris sur chacun, actions de réponse scriptées | Travailler sur des infrastructures mixtes | connaître identité et journalisation de chaque plateforme // scripter les actions courantes // tester d’abord hors production | Les attaquants passent d’une plateforme à l’autre, les intervenants aussi | Des actions de réponse scriptées utilisées sur plusieurs plateformes',
    ],
    [
      'Can handle complex or unusual infrastructures: large cloud estates, Kubernetes, industrial or legacy systems, deep investigation and recovery on them | Investigate and recover complex infrastructures | understand platform internals // plan recovery with platform teams // document unusual procedures | Complex infrastructures hide attackers and slow recovery | Investigations and recoveries completed on complex platforms',
      'Sait intervenir sur des infrastructures complexes ou inhabituelles : grands parcs cloud, Kubernetes, systèmes industriels ou anciens, investigation et reprise approfondies | Investiguer et rétablir des infrastructures complexes | comprendre le fonctionnement interne des plateformes // planifier la reprise avec les équipes plateforme // documenter les procédures inhabituelles | Les infrastructures complexes cachent les attaquants et ralentissent la reprise | Des investigations et reprises menées sur des plateformes complexes',
    ],
    [
      'Can shape how responders work on infrastructures: response tooling or procedures for platforms published, cloud providers or vendors improving from feedback, responders trained | Share infrastructure response tooling | publish platform procedures and scripts // feed gaps back to providers // train responders | Shared tooling speeds every response | Tooling or procedures adopted by other responders',
      'Sait faire évoluer la façon dont les intervenants travaillent sur les infrastructures : outils ou procédures de réponse par plateforme publiés, fournisseurs cloud ou éditeurs qui progressent grâce aux retours, intervenants formés | Partager des outils de réponse sur les infrastructures | publier procédures et scripts par plateforme // remonter les manques aux fournisseurs // former des intervenants | Des outils partagés accélèrent chaque réponse | Des outils ou procédures repris par d’autres intervenants',
    ],
  ],
};
