import type { GuideRow } from '.';

/** ECSF know-how items 23 to 44, same format as knowHow1. */
export const KNOW_HOW_2: Record<string, GuideRow[]> = {
  'Coordinate the integration of security solutions': [
    [
      'Can list what a new security tool needs from other teams with a checklist: network flows, accounts, logs and owners noted | List the dependencies of a tool to integrate | ask each team what it must provide // note flows and accounts // keep the list shared | Integrations fail on forgotten dependencies | A dependency checklist shared with the teams',
      'Sait lister ce qu’un nouvel outil de sécurité demande aux autres équipes avec une liste de contrôle : flux réseau, comptes, journaux et responsables notés | Lister les dépendances d’un outil à intégrer | demander à chaque équipe ce qu’elle doit fournir // noter flux et comptes // garder la liste partagée | Les intégrations échouent sur des dépendances oubliées | Une liste de dépendances partagée avec les équipes',
    ],
    [
      'Can coordinate the rollout of one solution across two or three teams: plan agreed, tasks tracked, go-live without surprise | Coordinate a rollout across teams | one shared plan with dates // a weekly check of blockers // a go-live checklist | Each team sees only its part; someone must see the whole | A rollout delivered on the agreed date',
      'Sait coordonner le déploiement d’une solution entre deux ou trois équipes : plan convenu, tâches suivies, mise en service sans surprise | Coordonner un déploiement entre équipes | un plan partagé avec dates // un point hebdomadaire sur les blocages // une liste de mise en service | Chaque équipe ne voit que sa part : quelqu’un doit voir l’ensemble | Un déploiement livré à la date convenue',
    ],
    [
      'Can integrate several solutions into one working whole: SIEM, EDR and identity tools exchanging data, gaps and overlaps resolved, operations handed over | Integrate several solutions together | design how data flows between tools // test the chain end to end // hand over with runbooks | Tools that do not talk leave blind spots | An integrated chain run by operations with runbooks',
      'Sait intégrer plusieurs solutions en un ensemble cohérent : SIEM, EDR et outils d’identité qui échangent leurs données, trous et doublons résolus, exploitation transmise | Intégrer plusieurs solutions entre elles | concevoir les flux de données entre outils // tester la chaîne de bout en bout // transmettre avec des procédures d’exploitation | Des outils qui ne se parlent pas laissent des angles morts | Une chaîne intégrée exploitée avec ses procédures',
    ],
    [
      'Can coordinate large or multi-vendor integration programmes: contracts, vendors and internal teams aligned, risks managed, programme delivered on budget | Run a multi-vendor integration programme | set clear interfaces between vendors // manage risks weekly // keep sponsors informed | Large programmes fail at the seams between parties | A programme delivered within budget with its risks closed',
      'Sait coordonner de grands programmes d’intégration multi-fournisseurs : contrats, fournisseurs et équipes internes alignés, risques gérés, programme livré dans le budget | Piloter un programme d’intégration multi-fournisseurs | fixer des interfaces claires entre fournisseurs // gérer les risques chaque semaine // tenir les commanditaires informés | Les grands programmes échouent aux jointures entre acteurs | Un programme livré dans le budget avec ses risques soldés',
    ],
    [
      'Can set how integrations are done: integration patterns and reference architecture reused across programmes, integrators trained | Define integration patterns for security solutions | capture patterns from past projects // publish a reference architecture // coach integration leads | Reusable patterns make each integration faster and safer | Patterns reused in several programmes',
      'Sait fixer la façon d’intégrer : modèles d’intégration et architecture de référence réutilisés d’un programme à l’autre, intégrateurs formés | Définir des modèles d’intégration des solutions de sécurité | tirer les modèles des projets passés // publier une architecture de référence // accompagner les responsables d’intégration | Des modèles réutilisables rendent chaque intégration plus rapide et plus sûre | Des modèles repris dans plusieurs programmes',
    ],
  ],

  'Decompose and analyse systems to develop security and privacy requirements and identify effective solutions':
    [
      [
        'Can break a simple application into parts with a template: components, data flows and trust boundaries drawn | Draw the components and flows of a system | start from what the user does // draw every data flow // mark trust boundaries | Requirements come from seeing how a system is built | A data flow diagram reviewed by a peer',
        'Sait découper une application simple en éléments avec un modèle : composants, flux de données et frontières de confiance dessinés | Dessiner les composants et les flux d’un système | partir de ce que fait l’utilisateur // dessiner chaque flux de données // marquer les frontières de confiance | Les exigences naissent de la vue de la construction d’un système | Un diagramme de flux relu par un pair',
      ],
      [
        'Can derive requirements from that breakdown: threats per flow with STRIDE or LINDDUN, a requirement and a candidate measure for each | Derive requirements from a system breakdown | go flow by flow // cover security and privacy threats // propose one measure per threat | A systematic pass misses fewer threats | A threat list with requirements and measures',
        'Sait déduire des exigences de ce découpage : menaces par flux avec STRIDE ou LINDDUN, une exigence et une mesure candidate pour chacune | Déduire des exigences du découpage d’un système | procéder flux par flux // couvrir menaces de sécurité et de vie privée // proposer une mesure par menace | Un passage systématique oublie moins de menaces | Une liste de menaces avec exigences et mesures',
      ],
      [
        'Can analyse a real system end to end and choose effective solutions: options compared on cost and risk reduction, choice justified to the project | Choose solutions from a system analysis | compare at least two options // weigh cost against risk reduced // justify the choice in writing | The best solution fits the system, not the catalogue | A justified solution choice adopted by the project',
        'Sait analyser un système réel de bout en bout et choisir des solutions efficaces : options comparées sur le coût et la réduction du risque, choix justifié auprès du projet | Choisir des solutions à partir de l’analyse d’un système | comparer au moins deux options // peser le coût contre le risque réduit // justifier le choix par écrit | La meilleure solution colle au système, pas au catalogue | Un choix de solution justifié et adopté par le projet',
      ],
      [
        'Can analyse complex or novel systems: distributed, AI or industrial systems decomposed, non-obvious threats found, solutions that hold in practice | Analyse a complex or novel system | involve the people who know each part // look for emergent risks between parts // validate solutions with tests | Complex systems fail in ways no single part shows | Non-obvious threats found and addressed before release',
        'Sait analyser des systèmes complexes ou nouveaux : systèmes distribués, d’IA ou industriels décomposés, menaces non évidentes trouvées, solutions qui tiennent en pratique | Analyser un système complexe ou nouveau | associer ceux qui connaissent chaque partie // chercher les risques qui naissent entre les parties // valider les solutions par des tests | Les systèmes complexes cèdent là où aucune partie seule ne le montre | Des menaces non évidentes trouvées et traitées avant mise en service',
      ],
      [
        'Can advance analysis methods: threat modelling method, library or tool adopted by other teams, research published | Improve system analysis methods | build libraries of threats and solutions // test methods on real projects // publish and teach them | Better methods let more people find more threats | A method or library used by other teams',
        'Sait faire progresser les méthodes d’analyse : méthode, bibliothèque ou outil de modélisation des menaces adopté par d’autres équipes, travaux publiés | Améliorer les méthodes d’analyse des systèmes | constituer des bibliothèques de menaces et de solutions // éprouver les méthodes sur des projets réels // les publier et les enseigner | De meilleures méthodes permettent à plus de gens de trouver plus de menaces | Une méthode ou une bibliothèque utilisée par d’autres équipes',
      ],
    ],

  'Decompose and analyse systems to identify weaknesses and ineffective controls': [
    [
      'Can check a small system against a list of common weaknesses with help: default passwords, open ports, missing patches found | Check a system against common weaknesses | use a known list such as the OWASP Top 10 // check each item with evidence // ask when unsure | Most breaches use well-known weaknesses | A checklist with findings and evidence',
      'Sait vérifier un petit système face à une liste de faiblesses courantes, accompagné : mots de passe par défaut, ports ouverts, correctifs manquants repérés | Vérifier un système face aux faiblesses courantes | utiliser une liste connue comme l’OWASP Top 10 // vérifier chaque point avec une preuve // demander en cas de doute | La plupart des intrusions exploitent des faiblesses connues | Une liste de contrôle avec constats et preuves',
    ],
    [
      'Can take a system apart and test whether its controls work: authentication, access rights and logging tested, ineffective controls shown | Test whether a system’s controls work | test the control, not its description // try to bypass it // show the failure with evidence | A control that can be bypassed protects nothing | Findings showing controls that do not work',
      'Sait démonter un système et tester si ses mesures fonctionnent : authentification, droits d’accès et journalisation testés, mesures inefficaces démontrées | Tester si les mesures d’un système fonctionnent | tester la mesure, pas sa description // essayer de la contourner // montrer l’échec avec une preuve | Une mesure contournable ne protège rien | Des constats montrant des mesures qui ne fonctionnent pas',
    ],
    [
      'Can find chained weaknesses in real systems: several minor issues combined into a real path, root causes named, fixes that close the path | Find weakness chains in a system | look for combinations, not single flaws // name the root cause // check the fix closes the chain | Attackers chain small issues into big ones | A root-cause finding with a verified fix',
      'Sait trouver des faiblesses enchaînées dans des systèmes réels : plusieurs défauts mineurs combinés en un vrai chemin d’attaque, causes racines nommées, correctifs qui ferment le chemin | Trouver des enchaînements de faiblesses | chercher les combinaisons, pas les défauts isolés // nommer la cause racine // vérifier que le correctif ferme le chemin | Les attaquants enchaînent de petits défauts en un grand | Un constat de cause racine avec un correctif vérifié',
    ],
    [
      'Can find weaknesses others miss: design flaws, logic errors or new classes of weakness in complex systems, confirmed and fixed | Find design-level weaknesses | question the design assumptions // build tests for the unexpected // confirm with a proof of concept | Design flaws survive every scanner | A design flaw found and fixed that tools had missed',
      'Sait trouver des faiblesses que d’autres manquent : défauts de conception, erreurs de logique ou nouvelles classes de faiblesse dans des systèmes complexes, confirmés et corrigés | Trouver des faiblesses de conception | interroger les hypothèses de conception // bâtir des tests pour l’inattendu // confirmer par une preuve de concept | Les défauts de conception échappent à tous les scanners | Un défaut de conception trouvé et corrigé que les outils avaient manqué',
    ],
    [
      'Can advance weakness research: new weakness classes or analysis techniques published, CVEs or CWE entries credited, methods taught | Publish research on weaknesses | disclose responsibly // generalise from cases to classes // share techniques | Naming a new class of weakness protects many systems | Credited CVEs, CWE entries or published techniques',
      'Sait faire avancer la recherche sur les faiblesses : nouvelles classes de faiblesses ou techniques d’analyse publiées, CVE ou entrées CWE créditées, méthodes enseignées | Publier des travaux sur les faiblesses | divulguer de façon responsable // généraliser des cas aux classes // partager les techniques | Nommer une nouvelle classe de faiblesse protège de nombreux systèmes | Des CVE créditées, des entrées CWE ou des techniques publiées',
    ],
  ],

  'Define and apply maturity models for cybersecurity management': [
    [
      'Can rate one domain with an existing maturity model and its guide: level chosen for each practice, evidence noted | Rate one domain with a maturity model | read the level definitions first // rate from evidence // note why each level was chosen | A maturity rating is only useful if justified | A rated domain with evidence',
      'Sait évaluer un domaine avec un modèle de maturité existant et son guide : niveau choisi pour chaque pratique, preuves notées | Évaluer un domaine avec un modèle de maturité | lire d’abord la définition des niveaux // évaluer sur preuves // noter pourquoi chaque niveau a été retenu | Une note de maturité n’est utile que justifiée | Un domaine évalué avec ses preuves',
    ],
    [
      'Can assess the maturity of a department across all domains: interviews and evidence, a profile per domain, targets proposed | Assess a department’s maturity | interview several people per domain // cross-check with documents // propose a realistic target | Maturity shows where effort pays off | A maturity profile with targets',
      'Sait évaluer la maturité d’un service sur tous les domaines : entretiens et preuves, un profil par domaine, cibles proposées | Évaluer la maturité d’un service | interroger plusieurs personnes par domaine // recouper avec les documents // proposer une cible réaliste | La maturité montre où l’effort paie | Un profil de maturité avec cibles',
    ],
    [
      'Can run maturity management for the organisation: model chosen or adapted, yearly assessment, improvement plan tied to the targets | Use a maturity model to steer improvement | adapt the model to the organisation // assess the same way each year // tie actions to target levels | A repeated measure shows real progress | Two yearly assessments with progress on targets',
      'Sait piloter la maturité de l’organisation : modèle choisi ou adapté, évaluation annuelle, plan d’amélioration rattaché aux cibles | Piloter l’amélioration par un modèle de maturité | adapter le modèle à l’organisation // évaluer de la même façon chaque année // rattacher les actions aux niveaux cibles | Une mesure répétée montre un vrai progrès | Deux évaluations annuelles avec progrès sur les cibles',
    ],
    [
      'Can define a maturity model where none fits: levels and criteria built for a group or a sector, calibrated across entities, used to allocate budget | Build a maturity model for a group | define observable criteria per level // calibrate with several entities // link levels to investment | A shared model makes entities comparable | A model used across entities to decide budgets',
      'Sait définir un modèle de maturité là où aucun ne convient : niveaux et critères construits pour un groupe ou un secteur, calibrés entre entités, utilisés pour répartir le budget | Construire un modèle de maturité pour un groupe | définir des critères observables par niveau // calibrer avec plusieurs entités // relier les niveaux aux investissements | Un modèle partagé rend les entités comparables | Un modèle utilisé entre entités pour décider des budgets',
    ],
    [
      'Can shape maturity models used widely: model published or adopted by a sector body, benchmarks shared, assessors trained | Publish a maturity model others adopt | build on real assessments // keep levels observable // train assessors | Widely used models raise the level of a sector | A model adopted by a sector body or many organisations',
      'Sait faire évoluer des modèles de maturité largement utilisés : modèle publié ou adopté par un organisme sectoriel, comparaisons partagées, évaluateurs formés | Publier un modèle de maturité que d’autres adoptent | s’appuyer sur des évaluations réelles // garder des niveaux observables // former les évaluateurs | Des modèles largement utilisés élèvent le niveau d’un secteur | Un modèle adopté par un organisme sectoriel ou de nombreuses organisations',
    ],
  ],

  'Design systems and architectures based on security and privacy by design and by defaults cybersecurity principles':
    [
      [
        'Can check a simple design against secure design principles with a checklist: least privilege, defence in depth, secure defaults, data minimisation | Check a design against secure principles | go principle by principle // point to where the design meets it // note gaps | Principles turn into design choices only when checked | A principle checklist filled for a design',
        'Sait vérifier une conception simple face aux principes de conception sécurisée avec une liste : moindre privilège, défense en profondeur, réglages sûrs par défaut, minimisation des données | Vérifier une conception face aux principes sécurisés | principe par principe // montrer où la conception le respecte // noter les écarts | Les principes ne deviennent des choix de conception qu’une fois vérifiés | Une liste de principes remplie pour une conception',
      ],
      [
        'Can design a small system secure and private by default: least privilege, encryption, minimal data and safe defaults built in from the start | Design a small system secure by default | collect only needed data // make the safe option the default // encrypt by default | Defaults are what most users keep | A design reviewed with no default left insecure',
        'Sait concevoir un petit système sûr et respectueux de la vie privée par défaut : moindre privilège, chiffrement, données minimales et réglages sûrs intégrés dès le départ | Concevoir un petit système sûr par défaut | ne collecter que les données utiles // faire de l’option sûre le réglage par défaut // chiffrer par défaut | Les réglages par défaut sont ceux que la plupart gardent | Une conception relue sans réglage par défaut non sûr',
      ],
      [
        'Can design a business system architecture by design: zero trust, segmentation and privacy measures fitted to risks, reviewed and built as designed | Design a system architecture secure by design | start from the threat model // segment by sensitivity // check the build matches the design | Retrofitting security costs far more than designing it | An architecture built as designed and passing review',
        'Sait concevoir l’architecture d’un système métier selon ces principes : zero trust, segmentation et mesures de protection des données ajustées aux risques, revue et construite comme conçue | Concevoir une architecture sûre dès la conception | partir du modèle de menace // segmenter selon la sensibilité // vérifier que la réalisation suit la conception | Ajouter la sécurité après coup coûte bien plus que la concevoir | Une architecture réalisée comme conçue et validée en revue',
      ],
      [
        'Can design secure architectures for complex or critical systems: large platforms or critical infrastructure, trade-offs with performance and cost balanced, design holding under attack | Design architectures for critical systems | plan for compromise of any part // balance security with performance // validate with attack simulation | Critical systems must stay safe even when a part fails | A critical architecture that held in an attack simulation',
        'Sait concevoir des architectures sûres pour des systèmes complexes ou critiques : grandes plateformes ou infrastructures critiques, arbitrages avec performance et coût, conception qui tient face aux attaques | Concevoir des architectures de systèmes critiques | prévoir la compromission de n’importe quelle partie // équilibrer sécurité et performance // valider par une simulation d’attaque | Un système critique doit rester sûr même quand une partie cède | Une architecture critique qui a tenu lors d’une simulation d’attaque',
      ],
      [
        'Can set secure design practice: reference architectures, patterns or principles adopted across the organisation or the sector, architects coached | Define secure design patterns others use | turn lessons into patterns // publish reference architectures // coach architects | Patterns spread good design faster than reviews | Reference architectures adopted by other teams or organisations',
        'Sait fixer la pratique de conception sécurisée : architectures de référence, modèles ou principes adoptés dans l’organisation ou le secteur, architectes accompagnés | Définir des modèles de conception sécurisée | transformer les enseignements en modèles // publier des architectures de référence // accompagner les architectes | Les modèles diffusent la bonne conception plus vite que les revues | Des architectures de référence adoptées par d’autres équipes ou organisations',
      ],
    ],

  'Design, apply, monitor and review Information Security Management System (ISMS) either directly or by leading its outsourcing':
    [
      [
        'Can run one ISMS process with a procedure: document review, risk register update or internal audit preparation done on time | Run one ISMS process | follow the procedure // keep records // meet the deadline | An ISMS lives through its routine processes | Records of a process run on time',
        'Sait faire tourner un processus du SMSI avec une procédure : revue documentaire, mise à jour du registre des risques ou préparation d’audit interne faite à temps | Faire tourner un processus du SMSI | suivre la procédure // conserver les enregistrements // tenir l’échéance | Un SMSI vit par ses processus de routine | Les enregistrements d’un processus réalisé à temps',
      ],
      [
        'Can run several ISMS processes for a scope: risk assessment, statement of applicability, indicators and corrective actions kept current | Run the ISMS processes of a scope | keep the risk assessment current // track corrective actions to closure // report indicators | An ISMS that is not maintained fails its next audit | A scope with current records and closed actions',
        'Sait faire tourner plusieurs processus du SMSI sur un périmètre : appréciation des risques, déclaration d’applicabilité, indicateurs et actions correctives tenus à jour | Faire tourner les processus SMSI d’un périmètre | tenir l’appréciation des risques à jour // suivre les actions correctives jusqu’à clôture // remonter les indicateurs | Un SMSI non entretenu échoue à l’audit suivant | Un périmètre avec enregistrements à jour et actions soldées',
      ],
      [
        'Can design and run a whole ISMS: scope, policies, processes and management review in place, certification held, or an outsourced ISMS steered with clear SLAs | Design and run an ISMS | set a scope you can manage // run management reviews // steer providers with SLAs | The ISMS is how security is managed, not a binder | An ISMS certified or audited without major finding',
        'Sait concevoir et faire tourner un SMSI complet : périmètre, politiques, processus et revue de direction en place, certification maintenue, ou SMSI externalisé piloté avec des engagements de service clairs | Concevoir et piloter un SMSI | fixer un périmètre maîtrisable // tenir les revues de direction // piloter les prestataires par des engagements | Le SMSI est la façon de gérer la sécurité, pas un classeur | Un SMSI certifié ou audité sans écart majeur',
      ],
      [
        'Can make an ISMS drive real improvement across a complex organisation: several sites or subsidiaries, ISMS integrated with other management systems, measurable effect on incidents | Make the ISMS improve security measurably | integrate with quality and risk systems // use indicators that show outcomes // act on management review decisions | Certification is not the goal: fewer incidents are | Indicators showing fewer incidents or faster handling',
        'Sait faire d’un SMSI un vrai moteur d’amélioration dans une organisation complexe : plusieurs sites ou filiales, SMSI intégré aux autres systèmes de management, effet mesurable sur les incidents | Faire améliorer la sécurité par le SMSI de façon mesurable | intégrer aux systèmes qualité et risques // utiliser des indicateurs de résultat // appliquer les décisions de revue de direction | La certification n’est pas le but : moins d’incidents l’est | Des indicateurs montrant moins d’incidents ou un traitement plus rapide',
      ],
      [
        'Can shape ISMS practice: ISMS model or tooling adopted by other organisations, lead auditor or standards contributor, ISMS managers mentored | Shape ISMS practice beyond the organisation | share models and templates // contribute to standards // mentor ISMS managers | Good ISMS practice spreads through people and models | ISMS models adopted elsewhere or contributions to standards',
        'Sait faire évoluer la pratique des SMSI : modèle ou outillage de SMSI repris par d’autres organisations, auditeur principal ou contributeur aux normes, responsables de SMSI accompagnés | Faire évoluer la pratique des SMSI au-delà de l’organisation | partager modèles et gabarits // contribuer aux normes // accompagner des responsables de SMSI | Une bonne pratique de SMSI se diffuse par les personnes et les modèles | Des modèles de SMSI repris ailleurs ou des contributions aux normes',
      ],
    ],

  'Design, develop and deliver learning programmes to cover cybersecurity needs': [
    [
      'Can deliver a prepared module to a small group: session run as planned, exercises guided, questions noted | Deliver a prepared learning module | rehearse once beforehand // keep to the timing // note questions you could not answer | Delivering well starts with mastering a ready module | A session delivered with attendee feedback',
      'Sait animer un module préparé devant un petit groupe : séance déroulée comme prévu, exercices guidés, questions notées | Animer un module de formation préparé | répéter une fois avant // tenir le minutage // noter les questions restées sans réponse | Bien animer commence par maîtriser un module prêt | Une séance animée avec les retours des participants',
    ],
    [
      'Can design and deliver a short course alone: objectives written, activities matched to them, assessment included, feedback used | Design a short course | write objectives learners can show // one activity per objective // assess each objective | Objectives keep a course focused on what learners must do | A course delivered with assessment results',
      'Sait concevoir et animer seul une formation courte : objectifs rédigés, activités alignées, évaluation prévue, retours exploités | Concevoir une formation courte | écrire des objectifs que l’apprenant peut démontrer // une activité par objectif // évaluer chaque objectif | Les objectifs gardent la formation centrée sur ce que l’apprenant doit faire | Une formation animée avec ses résultats d’évaluation',
    ],
    [
      'Can build a full programme from needs: several modules, blended formats, practice on real tasks, results tracked and the programme updated | Build a learning programme from needs | start from job tasks // mix formats for practice // update from results | Programmes matter when they change how people work | A programme with results that led to updates',
      'Sait construire un parcours complet à partir des besoins : plusieurs modules, formats mixtes, pratique sur des tâches réelles, résultats suivis et parcours mis à jour | Construire un parcours à partir des besoins | partir des tâches du métier // mêler les formats pour la pratique // mettre à jour selon les résultats | Un parcours compte quand il change la façon de travailler | Un parcours dont les résultats ont mené à des mises à jour',
    ],
    [
      'Can design programmes for varied or demanding audiences: executives, technical experts and newcomers each served, transfer to the job measured | Design programmes for different audiences | adapt depth and format to each audience // involve managers in transfer // measure change on the job | Learning that does not reach the job is wasted | Measured on-the-job change after a programme',
      'Sait concevoir des parcours pour des publics variés ou exigeants : dirigeants, experts techniques et nouveaux arrivants servis chacun, transfert au poste mesuré | Concevoir des parcours pour des publics différents | adapter profondeur et format à chaque public // associer les managers au transfert // mesurer le changement au poste | Un apprentissage qui n’atteint pas le poste est perdu | Un changement mesuré au poste après un parcours',
    ],
    [
      'Can shape cybersecurity education: curricula adopted by schools or companies, trainers trained, contributions to national or sector programmes | Shape cybersecurity curricula beyond the organisation | build on frameworks like ECSF // train other trainers // share materials openly | Good curricula multiply through other trainers | Curricula or materials adopted by other institutions',
      'Sait faire évoluer l’enseignement de la cybersécurité : programmes repris par des écoles ou entreprises, formateurs formés, contributions à des programmes nationaux ou sectoriels | Faire évoluer les programmes de cybersécurité au-delà de l’organisation | s’appuyer sur des référentiels comme l’ECSF // former d’autres formateurs // partager les supports ouvertement | Les bons programmes se démultiplient par d’autres formateurs | Des programmes ou supports adoptés par d’autres établissements',
    ],
  ],

  'Develop and communicate, detailed and reasoned investigation reports': [
    [
      'Can write the facts of an investigation step in a template: what was examined, with which tool, what was found, with timestamps | Record an investigation step | note time, tool and version // describe what you saw, not what you think // attach hashes | Reports are built from precise notes | Notes another investigator can follow',
      'Sait rédiger dans un modèle les faits d’une étape d’enquête : ce qui a été examiné, avec quel outil, ce qui a été trouvé, horodaté | Consigner une étape d’enquête | noter heure, outil et version // décrire ce qu’on a vu, pas ce qu’on pense // joindre les empreintes | Un rapport se construit à partir de notes précises | Des notes qu’un autre enquêteur peut suivre',
    ],
    [
      'Can write a full report on a common case: method, findings and conclusions separated, each conclusion tied to evidence, readable by a non-specialist | Write an investigation report | separate findings from opinions // tie each conclusion to an exhibit // explain terms for the reader | A report must convince someone who was not there | A report accepted by a reviewer and the requester',
      'Sait rédiger un rapport complet sur une affaire courante : méthode, constats et conclusions séparés, chaque conclusion reliée à une preuve, lisible par un non-spécialiste | Rédiger un rapport d’enquête | séparer constats et opinions // relier chaque conclusion à une pièce // expliquer les termes au lecteur | Un rapport doit convaincre quelqu’un qui n’était pas là | Un rapport accepté par un relecteur et le demandeur',
    ],
    [
      'Can report on complex cases and present them: alternative explanations discussed, limits stated, findings presented to management, lawyers or police | Report and present complex findings | discuss alternative explanations // state the limits of the analysis // adapt the presentation to the audience | Stating limits makes conclusions more credible | A report presented and accepted by legal or management',
      'Sait rendre compte d’affaires complexes et les présenter : explications alternatives discutées, limites indiquées, constats présentés à la direction, aux avocats ou aux enquêteurs | Rapporter et présenter des constats complexes | discuter les explications alternatives // dire les limites de l’analyse // adapter la présentation au public | Dire les limites rend les conclusions plus crédibles | Un rapport présenté et accepté par le juridique ou la direction',
    ],
    [
      'Can defend reports under challenge: expert testimony given, cross-examination withstood, report accepted by a court or a regulator | Defend an investigation report under challenge | anticipate the opposing arguments // keep to what the evidence shows // stay calm and precise | Reports are tested hardest when stakes are high | Testimony or a report upheld in court or before a regulator',
      'Sait défendre ses rapports face à la contradiction : témoignage d’expert rendu, contre-interrogatoire tenu, rapport retenu par un tribunal ou un régulateur | Défendre un rapport d’enquête face à la contradiction | anticiper les arguments adverses // s’en tenir à ce que montrent les preuves // rester calme et précis | Les rapports sont le plus éprouvés quand les enjeux sont forts | Un témoignage ou un rapport retenu par un tribunal ou un régulateur',
    ],
    [
      'Can set reporting standards for investigations: templates and review processes adopted by other labs, investigators trained in reporting, guidance co-written | Define investigation reporting standards | build templates from tested reports // set peer review rules // train investigators | Consistent reports build trust in investigations | Standards adopted by other investigation teams',
      'Sait fixer les standards de rapport d’enquête : modèles et processus de relecture repris par d’autres laboratoires, enquêteurs formés à la rédaction, guides co-écrits | Définir les standards de rapport d’enquête | bâtir les modèles à partir de rapports éprouvés // fixer des règles de relecture par les pairs // former les enquêteurs | Des rapports cohérents fondent la confiance dans les enquêtes | Des standards adoptés par d’autres équipes d’enquête',
    ],
  ],

  'Develop code, scripts and programmes': [
    [
      'Can write a short script from an example to automate a simple task: input read, loop, output written, tested on sample data | Write a short automation script | start from a working example // test on sample data // add a comment on what it does | Small scripts remove repetitive errors | A script that runs on sample data',
      'Sait écrire un court script à partir d’un exemple pour automatiser une tâche simple : entrée lue, boucle, sortie écrite, testé sur des données d’essai | Écrire un court script d’automatisation | partir d’un exemple qui marche // tester sur des données d’essai // commenter ce qu’il fait | Les petits scripts suppriment les erreurs répétitives | Un script qui tourne sur des données d’essai',
    ],
    [
      'Can write a tool used by the team: inputs validated, errors handled, tests written, code reviewed and versioned | Write a tool others use | validate inputs // handle errors clearly // write tests and use version control | Tools others rely on must not fail silently | A versioned tool with tests used by colleagues',
      'Sait écrire un outil utilisé par l’équipe : entrées validées, erreurs gérées, tests écrits, code relu et versionné | Écrire un outil utilisé par d’autres | valider les entrées // traiter les erreurs clairement // écrire des tests et versionner | Un outil dont d’autres dépendent ne doit pas échouer en silence | Un outil versionné avec tests utilisé par des collègues',
    ],
    [
      'Can build and maintain programmes in production: secure coding applied, dependencies managed, CI with tests and analysis, documented for others | Build maintainable secure software | apply secure coding rules // manage and update dependencies // automate tests and analysis | Code in production lives for years and attracts attackers | A maintained programme with CI and secure coding checks',
      'Sait construire et maintenir des programmes en production : codage sécurisé appliqué, dépendances gérées, intégration continue avec tests et analyse, documentés pour les autres | Construire un logiciel sûr et maintenable | appliquer les règles de codage sécurisé // gérer et mettre à jour les dépendances // automatiser tests et analyse | Un code en production vit des années et attire les attaquants | Un programme maintenu avec intégration continue et contrôles de codage sécurisé',
    ],
    [
      'Can develop complex or low-level software: performance-critical, concurrent or low-level code, design choices reviewed by peers, robust under fuzzing | Develop complex or low-level software | design before coding // fuzz and profile // have peers review the design | Complex code hides bugs that become vulnerabilities | Complex software that held under fuzzing and review',
      'Sait développer des logiciels complexes ou bas niveau : code critique en performance, concurrent ou bas niveau, choix de conception relus par les pairs, robuste face au fuzzing | Développer un logiciel complexe ou bas niveau | concevoir avant de coder // fuzzer et profiler // faire relire la conception par des pairs | Le code complexe cache des bogues qui deviennent des vulnérabilités | Un logiciel complexe qui a tenu face au fuzzing et à la relecture',
    ],
    [
      'Can build software the community relies on: open-source security tools or libraries maintained, contributions reviewed, practices others copy | Maintain software others depend on | review contributions carefully // publish releases securely // document for users | Widely used tools carry the trust of many users | An open-source project used and contributed to by others',
      'Sait construire des logiciels sur lesquels la communauté s’appuie : outils ou bibliothèques de sécurité open source maintenus, contributions relues, pratiques reprises par d’autres | Maintenir un logiciel dont d’autres dépendent | relire soigneusement les contributions // publier les versions de façon sûre // documenter pour les utilisateurs | Les outils largement utilisés portent la confiance de nombreux utilisateurs | Un projet open source utilisé et enrichi par d’autres',
    ],
  ],

  'Develop cybersecurity exercises including simulations using cyber range environments': [
    [
      'Can run a prepared exercise on a cyber range: environment started, participants guided, results collected | Run a prepared range exercise | check the environment before the session // follow the facilitator guide // collect results at the end | Smooth delivery lets participants focus on learning | An exercise run with results collected',
      'Sait faire tourner un exercice préparé sur un cyber range : environnement démarré, participants guidés, résultats recueillis | Faire tourner un exercice préparé sur cyber range | vérifier l’environnement avant la séance // suivre le guide d’animation // recueillir les résultats à la fin | Un déroulé fluide laisse les participants se concentrer sur l’apprentissage | Un exercice déroulé avec résultats recueillis',
    ],
    [
      'Can build a single-skill exercise: objective, vulnerable setup, hints and a check of success, tested by a colleague | Build a single-skill exercise | one objective per exercise // test it yourself and with a colleague // write hints in steps | An exercise that breaks or is unclear teaches nothing | An exercise tested by a colleague and used in a session',
      'Sait construire un exercice centré sur une compétence : objectif, environnement vulnérable, indices et vérification de réussite, testé par un collègue | Construire un exercice sur une compétence | un objectif par exercice // le tester soi-même et avec un collègue // écrire des indices progressifs | Un exercice qui casse ou reste flou n’apprend rien | Un exercice testé par un collègue et utilisé en séance',
    ],
    [
      'Can design a full scenario on a range: realistic company, attack storyline, injects, roles for blue and red teams, debrief linked to objectives | Design a full range scenario | base the story on real attacks // plan injects and timing // prepare a debrief tied to objectives | Realistic scenarios build reflexes for real incidents | A scenario run with a debrief and lessons recorded',
      'Sait concevoir un scénario complet sur un cyber range : entreprise réaliste, déroulé d’attaque, stimuli, rôles pour équipes bleue et rouge, débriefing relié aux objectifs | Concevoir un scénario complet sur cyber range | fonder l’histoire sur des attaques réelles // prévoir stimuli et minutage // préparer un débriefing relié aux objectifs | Des scénarios réalistes construisent les réflexes pour les vrais incidents | Un scénario joué avec débriefing et enseignements consignés',
    ],
    [
      'Can run large or multi-team simulations: crisis exercise with technical and executive tracks, many participants, effects measured on real procedures | Run a large multi-team simulation | align technical and crisis tracks // observe with clear criteria // turn findings into procedure changes | Large exercises show how an organisation really reacts | Procedure changes made after a large exercise',
      'Sait mener des simulations d’ampleur ou multi-équipes : exercice de crise avec volets technique et direction, nombreux participants, effets mesurés sur les procédures réelles | Mener une simulation d’ampleur multi-équipes | aligner volets technique et crise // observer avec des critères clairs // transformer les constats en changements de procédures | Les grands exercices montrent comment une organisation réagit vraiment | Des procédures modifiées après un grand exercice',
    ],
    [
      'Can shape exercise practice: scenarios or range content used by other organisations, national or international exercises co-designed, designers trained | Share exercise designs with others | publish reusable scenarios // co-design exercises with partners // train exercise designers | Shared exercises let more teams train on realistic cases | Scenarios used by other organisations or in large exercises',
      'Sait faire évoluer la pratique des exercices : scénarios ou contenus de cyber range repris par d’autres organisations, exercices nationaux ou internationaux co-conçus, concepteurs formés | Partager des conceptions d’exercices | publier des scénarios réutilisables // co-concevoir des exercices avec des partenaires // former des concepteurs d’exercices | Des exercices partagés permettent à plus d’équipes de s’entraîner sur des cas réalistes | Des scénarios repris par d’autres organisations ou dans de grands exercices',
    ],
  ],

  'Develop evaluation programs for the awareness, training and education activities': [
    [
      'Can collect feedback after a session with a prepared form and summarise it: scores, comments, three points to improve | Collect and summarise session feedback | collect it before people leave // read every comment // pick three improvements | Feedback is wasted if no one reads it | A feedback summary with three improvements',
      'Sait recueillir les retours après une séance avec un formulaire préparé et les synthétiser : notes, commentaires, trois points d’amélioration | Recueillir et synthétiser les retours de séance | recueillir avant le départ des participants // lire chaque commentaire // retenir trois améliorations | Des retours que personne ne lit sont perdus | Une synthèse des retours avec trois améliorations',
    ],
    [
      'Can design the evaluation of a course: quizzes or practical tests per objective, before and after measures, results reported | Evaluate learning against objectives | test each objective // measure before and after // report results to the designer | Satisfaction does not prove learning | A report of learning results per objective',
      'Sait concevoir l’évaluation d’une formation : quiz ou épreuves pratiques par objectif, mesures avant et après, résultats remontés | Évaluer l’apprentissage selon les objectifs | tester chaque objectif // mesurer avant et après // remonter les résultats au concepteur | La satisfaction ne prouve pas l’apprentissage | Un rapport des résultats d’apprentissage par objectif',
    ],
    [
      'Can run an evaluation programme across activities: reaction, learning, behaviour and results measured (Kirkpatrick levels), indicators used to decide | Run an evaluation programme | measure several levels, not only satisfaction // agree indicators with managers // use results to decide | Evaluation justifies and improves training budgets | Training decisions taken from evaluation results',
      'Sait piloter un programme d’évaluation sur l’ensemble des actions : réaction, apprentissage, comportement et résultats mesurés (niveaux de Kirkpatrick), indicateurs utilisés pour décider | Piloter un programme d’évaluation | mesurer plusieurs niveaux, pas seulement la satisfaction // convenir des indicateurs avec les managers // décider à partir des résultats | L’évaluation justifie et améliore les budgets de formation | Des décisions de formation prises à partir des résultats d’évaluation',
    ],
    [
      'Can show the effect of training on security outcomes: phishing click rates, incident handling time or audit findings linked to programmes, cause separated from noise | Link training to security outcomes | pick outcomes training can change // compare with a baseline or control group // report honestly | Showing real effect secures support for education | An analysis linking a programme to an outcome change',
      'Sait montrer l’effet des formations sur les résultats de sécurité : taux de clics sur l’hameçonnage, délais de traitement d’incident ou constats d’audit reliés aux parcours, effet distingué du bruit | Relier la formation aux résultats de sécurité | choisir des résultats que la formation peut changer // comparer à une référence ou à un groupe témoin // rendre compte honnêtement | Montrer un effet réel assure le soutien à la formation | Une analyse reliant un parcours à une évolution des résultats',
    ],
    [
      'Can shape how education is evaluated: evaluation framework or instruments adopted by others, research or guidance published | Share evaluation methods with others | validate instruments on real cohorts // publish methods and limits // help others apply them | Common evaluation methods let programmes be compared | Evaluation methods adopted by other organisations',
      'Sait faire évoluer la façon d’évaluer la formation : cadre ou instruments d’évaluation repris par d’autres, travaux ou guides publiés | Partager des méthodes d’évaluation | valider les instruments sur de vraies promotions // publier méthodes et limites // aider les autres à les appliquer | Des méthodes communes permettent de comparer les parcours | Des méthodes d’évaluation adoptées par d’autres organisations',
    ],
  ],

  'Develop, champion and lead the execution of a cybersecurity strategy': [
    [
      'Can explain the security strategy to their team and link their tasks to it: goals quoted, tasks mapped | Explain the strategy to a team | use the strategy’s own words // show how each task contributes // collect questions | People execute a strategy they understand | Team tasks mapped to strategy goals',
      'Sait expliquer la stratégie de sécurité à son équipe et y rattacher ses tâches : objectifs cités, tâches rattachées | Expliquer la stratégie à une équipe | reprendre les mots de la stratégie // montrer la contribution de chaque tâche // recueillir les questions | On exécute une stratégie qu’on comprend | Des tâches d’équipe rattachées aux objectifs de la stratégie',
    ],
    [
      'Can lead the execution of one strategic workstream: plan, milestones, budget tracked, progress reported to leadership | Lead one strategic workstream | break goals into milestones // track budget and risks // report progress honestly | Strategies succeed one workstream at a time | A workstream delivered with progress reports',
      'Sait conduire l’exécution d’un chantier de la stratégie : plan, jalons, budget suivis, avancement remonté à la direction | Conduire un chantier stratégique | découper les objectifs en jalons // suivre budget et risques // rendre compte honnêtement de l’avancement | Une stratégie réussit chantier par chantier | Un chantier livré avec ses rapports d’avancement',
    ],
    [
      'Can write and lead the security strategy of an organisation: aligned with business goals, approved by the board, executed with measured results | Write and lead a security strategy | start from business goals and risks // secure board approval and budget // measure results yearly | A strategy without sponsorship stays a document | A board-approved strategy with yearly results',
      'Sait rédiger et conduire la stratégie de sécurité d’une organisation : alignée sur les objectifs métier, approuvée par la direction générale, exécutée avec des résultats mesurés | Rédiger et conduire une stratégie de sécurité | partir des objectifs métier et des risques // obtenir l’approbation et le budget de la direction // mesurer les résultats chaque année | Une stratégie sans soutien reste un document | Une stratégie approuvée avec ses résultats annuels',
    ],
    [
      'Can champion strategy through major change: transformation, merger or crisis, strategy adapted and kept funded, leaders across the business won over | Champion the strategy through major change | build allies across the business // adapt without losing the goal // keep funding through change | Strategies are tested when the organisation changes | A strategy kept and funded through a merger, crisis or transformation',
      'Sait porter la stratégie à travers un changement majeur : transformation, fusion ou crise, stratégie adaptée et financée, dirigeants des métiers convaincus | Porter la stratégie à travers un changement majeur | se faire des alliés dans les métiers // adapter sans perdre le cap // maintenir le financement pendant le changement | Une stratégie est éprouvée quand l’organisation change | Une stratégie maintenue et financée à travers une fusion, une crise ou une transformation',
    ],
    [
      'Can lead cybersecurity strategy beyond one organisation: group, sector or national strategy shaped, peers advised, future leaders developed | Lead strategy at sector or national level | bring field experience to policy // build coalitions // develop future leaders | Strategy at scale protects many organisations at once | Contributions to group, sector or national strategy',
      'Sait conduire une stratégie de cybersécurité au-delà d’une organisation : stratégie de groupe, sectorielle ou nationale façonnée, pairs conseillés, futurs dirigeants formés | Conduire une stratégie à l’échelle d’un secteur ou d’un pays | apporter l’expérience de terrain aux politiques // bâtir des coalitions // former les futurs dirigeants | Une stratégie à grande échelle protège de nombreuses organisations à la fois | Des contributions à une stratégie de groupe, sectorielle ou nationale',
    ],
  ],

  'Draw cybersecurity architectural and functional specifications': [
    [
      'Can complete parts of a specification template for one component: function, interfaces and security requirements filled | Fill a specification template for a component | describe what it does, not how // list interfaces // copy the applicable requirements | Builders follow the specification, so it must be clear | A component section reviewed by the architect',
      'Sait compléter des parties d’un modèle de spécification pour un composant : fonction, interfaces et exigences de sécurité renseignées | Remplir un modèle de spécification pour un composant | décrire ce qu’il fait, pas comment // lister les interfaces // reprendre les exigences applicables | Ceux qui construisent suivent la spécification : elle doit être claire | Une section de composant relue par l’architecte',
    ],
    [
      'Can write the specification of a small solution: architecture diagram, functions, flows, security functions and acceptance criteria | Write a small solution’s specification | one diagram per view // testable acceptance criteria // name assumptions | Ambiguous specifications produce insecure builds | A specification used to build and accept a solution',
      'Sait rédiger la spécification d’une petite solution : schéma d’architecture, fonctions, flux, fonctions de sécurité et critères d’acceptation | Rédiger la spécification d’une petite solution | un schéma par vue // des critères d’acceptation testables // nommer les hypothèses | Une spécification ambiguë produit une réalisation non sûre | Une spécification utilisée pour construire et réceptionner une solution',
    ],
    [
      'Can specify a business system’s security architecture: views for different readers, traceability to requirements, used by builders and testers | Specify a system’s security architecture | write views for each audience // trace to requirements // keep it updated during build | Specifications guide many teams over a long time | A specification followed by build and test teams',
      'Sait spécifier l’architecture de sécurité d’un système métier : vues pour différents lecteurs, traçabilité vers les exigences, utilisée par ceux qui construisent et testent | Spécifier l’architecture de sécurité d’un système | écrire des vues pour chaque public // tracer vers les exigences // la tenir à jour pendant la réalisation | Une spécification guide de nombreuses équipes longtemps | Une spécification suivie par les équipes de réalisation et de test',
    ],
    [
      'Can specify complex or multi-party architectures: specifications for tenders or several vendors, interfaces precise enough to avoid disputes | Specify architectures for tenders or several vendors | define interfaces precisely // make security requirements contractual // review vendor answers against it | Vague specifications cause disputes and gaps | A tender specification that vendors delivered against without dispute',
      'Sait spécifier des architectures complexes ou multi-acteurs : spécifications pour appels d’offres ou plusieurs fournisseurs, interfaces assez précises pour éviter les litiges | Spécifier des architectures pour appels d’offres ou plusieurs fournisseurs | définir précisément les interfaces // rendre contractuelles les exigences de sécurité // évaluer les réponses des fournisseurs à partir d’elle | Une spécification floue crée litiges et trous | Une spécification d’appel d’offres réalisée par les fournisseurs sans litige',
    ],
    [
      'Can set specification practice: templates, notations or reference specifications adopted across the organisation or the sector, architects trained | Define specification standards | build templates from good specifications // choose clear notations // train architects | Shared specification practice makes architectures comparable | Templates or reference specifications adopted by others',
      'Sait fixer la pratique de spécification : modèles, notations ou spécifications de référence adoptés dans l’organisation ou le secteur, architectes formés | Définir des standards de spécification | bâtir les modèles à partir de bonnes spécifications // choisir des notations claires // former les architectes | Une pratique partagée rend les architectures comparables | Des modèles ou spécifications de référence adoptés par d’autres',
    ],
  ],

  'Enable business assets owners, executives and other stakeholders to make risk-informed decisions to manage and mitigate risks':
    [
      [
        'Can present one risk to its owner with a prepared sheet: scenario, impact, likelihood and options in plain words | Present one risk to its owner | describe a concrete scenario // use business impact, not jargon // list the options | Owners decide only on risks they understand | A risk sheet discussed with its owner',
        'Sait présenter un risque à son propriétaire avec une fiche préparée : scénario, impact, vraisemblance et options en mots simples | Présenter un risque à son propriétaire | décrire un scénario concret // parler impact métier, pas jargon // lister les options | Un propriétaire ne décide que sur les risques qu’il comprend | Une fiche de risque discutée avec son propriétaire',
      ],
      [
        'Can lead a risk decision with an owner: options costed, recommendation made, decision and acceptance recorded | Lead a risk treatment decision | cost each option // make a clear recommendation // record the decision and who took it | Unrecorded decisions are forgotten or denied | A signed risk decision',
        'Sait mener une décision de traitement d’un risque avec son propriétaire : options chiffrées, recommandation formulée, décision et acceptation consignées | Mener une décision de traitement d’un risque | chiffrer chaque option // formuler une recommandation claire // consigner la décision et qui l’a prise | Une décision non consignée est oubliée ou niée | Une décision de risque signée',
      ],
      [
        'Can bring risk into executive decisions: risk appetite agreed, top risks reported in business terms, decisions taken and followed up | Report risks to executives for decisions | agree a risk appetite // report few risks in business terms // follow up decisions | Executives fund what they see as business risk | Executive decisions taken on reported risks',
        'Sait faire entrer le risque dans les décisions de direction : appétence au risque convenue, principaux risques présentés en termes métier, décisions prises et suivies | Présenter les risques à la direction pour décision | convenir d’une appétence au risque // présenter peu de risques, en termes métier // suivre les décisions | La direction finance ce qu’elle voit comme un risque métier | Des décisions de direction prises sur les risques présentés',
      ],
      [
        'Can support decisions under deep uncertainty: risk quantified in money (FAIR or similar), scenarios for the board, decisions that held in hindsight | Quantify risk for board decisions | quantify ranges, not single numbers // test assumptions with experts // compare options in money | Boards compare cyber with other risks in money | A board decision supported by quantified scenarios',
        'Sait éclairer les décisions dans une forte incertitude : risque chiffré en argent (FAIR ou équivalent), scénarios pour le conseil, décisions qui se sont avérées justes | Quantifier le risque pour les décisions du conseil | chiffrer des fourchettes, pas un seul nombre // éprouver les hypothèses avec des experts // comparer les options en argent | Le conseil compare le cyber aux autres risques en argent | Une décision du conseil appuyée sur des scénarios chiffrés',
      ],
      [
        'Can shape how leaders decide on cyber risk: methods or board guidance adopted by other organisations, leaders coached, invited by boards or authorities | Shape cyber risk decision practice | publish practical methods // coach executives and boards // share outcomes of decisions | Better decisions at the top protect whole organisations | Methods or guidance adopted by other boards or organisations',
        'Sait faire évoluer la façon dont les dirigeants décident sur le risque cyber : méthodes ou guides pour conseils d’administration repris par d’autres organisations, dirigeants accompagnés, sollicité par des conseils ou des autorités | Faire évoluer la pratique de décision sur le risque cyber | publier des méthodes pratiques // accompagner dirigeants et conseils // partager les suites des décisions | De meilleures décisions au sommet protègent des organisations entières | Des méthodes ou guides repris par d’autres conseils ou organisations',
      ],
    ],

  'Establish a cybersecurity plan': [
    [
      'Can list the actions of a plan for their scope with a template: action, owner, date and status filled | Fill a plan template for a scope | one action per line // a named owner // a realistic date | A plan is only useful when someone owns each line | A filled plan template for a scope',
      'Sait lister les actions d’un plan pour son périmètre avec un modèle : action, responsable, date et état renseignés | Remplir un modèle de plan pour un périmètre | une action par ligne // un responsable nommé // une date réaliste | Un plan n’est utile que si chaque ligne a un responsable | Un modèle de plan rempli pour un périmètre',
    ],
    [
      'Can build the cybersecurity plan of a department: actions derived from risks and audits, priorities set, resources estimated | Build a department’s cybersecurity plan | derive actions from risks and findings // set priorities // estimate effort and cost | Plans built from risks spend effort where it matters | A department plan approved by its manager',
      'Sait bâtir le plan de cybersécurité d’un service : actions issues des risques et des audits, priorités fixées, ressources estimées | Bâtir le plan de cybersécurité d’un service | déduire les actions des risques et des constats // fixer les priorités // estimer effort et coût | Un plan fondé sur les risques porte l’effort là où il compte | Un plan de service approuvé par son responsable',
    ],
    [
      'Can establish a multi-year plan for the organisation: aligned with strategy, budgeted, milestones and indicators, reviewed yearly | Establish a multi-year cybersecurity plan | align with strategy // budget each year // set milestones and indicators | Multi-year plans let budgets and hires follow | A multi-year plan approved and reviewed yearly',
      'Sait établir un plan pluriannuel pour l’organisation : aligné sur la stratégie, budgété, jalons et indicateurs, revu chaque année | Établir un plan pluriannuel de cybersécurité | aligner sur la stratégie // budgéter chaque année // fixer jalons et indicateurs | Un plan pluriannuel permet aux budgets et recrutements de suivre | Un plan pluriannuel approuvé et revu chaque année',
    ],
    [
      'Can plan for complex organisations: group-wide plan across entities, dependencies managed, plan delivered despite changes in context | Plan across several entities | align entity plans with group goals // manage dependencies between them // re-plan when context changes | Group plans fail when entities pull apart | A group plan delivered across entities',
      'Sait planifier pour des organisations complexes : plan de groupe entre entités, dépendances gérées, plan tenu malgré les changements de contexte | Planifier entre plusieurs entités | aligner les plans des entités sur les objectifs du groupe // gérer les dépendances entre elles // replanifier quand le contexte change | Les plans de groupe échouent quand les entités divergent | Un plan de groupe tenu entre entités',
    ],
    [
      'Can shape planning practice: planning method or templates adopted by peers or a sector, other leaders coached in planning | Share planning methods with peers | share templates and lessons // coach other leaders // show results of plans | Good planning practice spreads through peers | Planning methods adopted by other organisations',
      'Sait faire évoluer la pratique de planification : méthode ou modèles de plan repris par des pairs ou un secteur, autres responsables accompagnés | Partager des méthodes de planification | partager modèles et enseignements // accompagner d’autres responsables // montrer les résultats des plans | Une bonne pratique de planification se diffuse par les pairs | Des méthodes de planification adoptées par d’autres organisations',
    ],
  ],

  'Follow and practice auditing frameworks, standards and methodologies': [
    [
      'Can follow an audit programme step by step as a junior auditor: tests done as written, working papers filled to the standard | Follow an audit programme | do each test as written // fill working papers fully // raise doubts to the lead | Audits rely on each step being done properly | Working papers reviewed without major correction',
      'Sait suivre pas à pas un programme d’audit comme auditeur junior : tests réalisés comme écrits, feuilles de travail remplies selon la norme | Suivre un programme d’audit | réaliser chaque test comme écrit // remplir complètement les feuilles de travail // remonter les doutes au responsable | Un audit repose sur chaque étape bien faite | Des feuilles de travail relues sans correction majeure',
    ],
    [
      'Can audit an area alone following ISO 19011 or the relevant framework: plan, interviews, tests, findings written to the standard | Audit one area following a framework | prepare from the framework // stay objective in interviews // write findings with criteria, condition and cause | A recognised method makes findings credible | Findings accepted by the auditee and the lead',
      'Sait auditer seul un domaine selon l’ISO 19011 ou le référentiel applicable : plan, entretiens, tests, constats rédigés selon la norme | Auditer un domaine selon un référentiel | préparer à partir du référentiel // rester objectif en entretien // rédiger les constats avec critère, constat et cause | Une méthode reconnue rend les constats crédibles | Des constats acceptés par l’audité et le responsable',
    ],
    [
      'Can lead an audit to a recognised standard: audit plan, team, closing meeting and report, as certified lead auditor or equivalent | Lead an audit engagement | plan with the auditee // lead the team and the closing meeting // issue the report on time | The lead auditor answers for the whole audit | An audit led to completion with report accepted',
      'Sait conduire un audit selon une norme reconnue : plan d’audit, équipe, réunion de clôture et rapport, comme auditeur principal certifié ou équivalent | Conduire une mission d’audit | planifier avec l’audité // diriger l’équipe et la réunion de clôture // remettre le rapport à temps | L’auditeur principal répond de tout l’audit | Un audit mené à terme avec rapport accepté',
    ],
    [
      'Can audit in complex or contested settings: multi-site or multi-framework audits, disagreements with auditees handled, opinions that hold | Lead complex or contested audits | combine frameworks without gaps // handle disagreement with facts // keep independence | Contested findings test an auditor’s method | Contested findings upheld after review',
      'Sait auditer dans des contextes complexes ou contestés : audits multi-sites ou multi-référentiels, désaccords avec les audités traités, opinions qui tiennent | Conduire des audits complexes ou contestés | combiner les référentiels sans trou // traiter le désaccord par les faits // garder son indépendance | Les constats contestés éprouvent la méthode de l’auditeur | Des constats contestés maintenus après revue',
    ],
    [
      'Can shape audit practice: audit methods or programmes adopted by firms or bodies, auditors trained and certified, contributions to audit standards | Shape audit methods and standards | contribute to standards // train and coach auditors // share methods | Audit practice improves through those who teach it | Methods adopted by audit bodies or auditors trained',
      'Sait faire évoluer la pratique d’audit : méthodes ou programmes d’audit adoptés par des cabinets ou organismes, auditeurs formés et certifiés, contributions aux normes d’audit | Faire évoluer les méthodes et normes d’audit | contribuer aux normes // former et accompagner des auditeurs // partager les méthodes | La pratique d’audit progresse par ceux qui l’enseignent | Des méthodes adoptées par des organismes d’audit ou des auditeurs formés',
    ],
  ],

  'Identify and exploit vulnerabilities': [
    [
      'Can exploit a known flaw on a lab machine by following a guide: version checked, public exploit run, access obtained | Run a public exploit against a lab target | check the targeted version // read the exploit before running it // stay within scope | It links a vulnerable version to the access it gives | Flag captured and commands written down',
      'Sait exploiter une faille connue sur une machine de labo en suivant un guide : version vérifiée, exploit public lancé, accès obtenu | Lancer un exploit public contre une cible de labo | vérifier la version visée // lire l’exploit avant de le lancer // rester dans le périmètre | Relier une version vulnérable à l’accès qu’elle donne | Flag capturé et commandes notées',
    ],
    [
      'Can find and exploit common vulnerabilities alone in an authorised test: injection or misconfiguration found, exploited safely, impact shown | Find and exploit a common vulnerability | confirm before exploiting // prefer safe proofs of impact // record each step | Showing impact turns a finding into a fix | A reproducible finding with proof of impact',
      'Sait trouver et exploiter seul des vulnérabilités courantes dans un test autorisé : injection ou mauvaise configuration trouvée, exploitée sans dommage, impact démontré | Trouver et exploiter une vulnérabilité courante | confirmer avant d’exploiter // préférer des preuves d’impact sans risque // consigner chaque étape | Montrer l’impact transforme un constat en correctif | Un constat reproductible avec preuve d’impact',
    ],
    [
      'Can exploit real environments end to end: chained vulnerabilities, privilege escalation and lateral movement, production kept safe, risk explained to the client | Chain vulnerabilities in a real environment | map the path to the objective // avoid unstable exploits in production // explain the business risk | Real attackers chain flaws to reach what matters | An attack path report with business impact',
      'Sait exploiter des environnements réels de bout en bout : vulnérabilités enchaînées, élévation de privilèges et déplacement latéral, production préservée, risque expliqué au client | Enchaîner des vulnérabilités dans un environnement réel | cartographier le chemin vers l’objectif // éviter les exploits instables en production // expliquer le risque métier | Les vrais attaquants enchaînent les failles pour atteindre ce qui compte | Un rapport de chemin d’attaque avec impact métier',
    ],
    [
      'Can find and exploit unknown vulnerabilities: zero-days found in hardened targets, custom exploits written, disclosed responsibly | Find and exploit a new vulnerability | study the target deeply // write a reliable custom exploit // disclose responsibly | New vulnerabilities are the ones defences do not cover | A new vulnerability found, exploited and disclosed',
      'Sait trouver et exploiter des vulnérabilités inconnues : failles inédites trouvées sur des cibles durcies, exploits sur mesure écrits, divulgués de façon responsable | Trouver et exploiter une vulnérabilité nouvelle | étudier la cible en profondeur // écrire un exploit sur mesure fiable // divulguer de façon responsable | Les vulnérabilités nouvelles sont celles que les défenses ne couvrent pas | Une vulnérabilité nouvelle trouvée, exploitée et divulguée',
    ],
    [
      'Can advance exploitation research: new exploitation techniques published, mitigations bypassed and reported to vendors, others trained in the techniques | Publish new exploitation techniques | generalise techniques beyond one bug // work with vendors on fixes // teach others | New techniques push defences forward | Published techniques that led to vendor mitigations',
      'Sait faire avancer la recherche en exploitation : nouvelles techniques d’exploitation publiées, protections contournées et signalées aux éditeurs, autres formés aux techniques | Publier de nouvelles techniques d’exploitation | généraliser au-delà d’un bogue // travailler avec les éditeurs sur les correctifs // enseigner aux autres | Les techniques nouvelles font progresser les défenses | Des techniques publiées qui ont conduit à des protections chez les éditeurs',
    ],
  ],

  'Identify and select appropriate pedagogical approaches for the intended audience': [
    [
      'Can describe an audience with a template and pick a format from a short list: audience, prior knowledge and constraints noted, lecture, demo or exercise chosen | Choose a format for an audience | ask what they already know // note time and place constraints // choose from a short list | The same content fails with the wrong format | A filled audience sheet with a chosen format',
      'Sait décrire un public avec un modèle et choisir un format dans une liste courte : public, acquis et contraintes notés, exposé, démonstration ou exercice choisi | Choisir un format pour un public | demander ce qu’ils savent déjà // noter les contraintes de temps et de lieu // choisir dans une liste courte | Le même contenu échoue avec le mauvais format | Une fiche public remplie avec un format choisi',
    ],
    [
      'Can match activities to objectives and learners: hands-on practice for skills, cases for judgement, spaced recall for knowledge, choices justified | Match activities to objectives and learners | skills need practice, not slides // use cases for judgement // space recall over time | Active methods build skills that last | A session plan with each activity justified',
      'Sait associer les activités aux objectifs et aux apprenants : pratique pour les savoir-faire, études de cas pour le jugement, rappels espacés pour les connaissances, choix justifiés | Associer activités, objectifs et apprenants | un savoir-faire se pratique, il ne se lit pas // des cas pour le jugement // espacer les rappels dans le temps | Les méthodes actives construisent des compétences durables | Un déroulé de séance où chaque activité est justifiée',
    ],
    [
      'Can design the pedagogy of a programme for real audiences: adults at work, mixed levels, remote or on site, approach adjusted from results | Design the pedagogy of a programme | analyse learners and their jobs // mix methods for mixed levels // adjust from results | Adults learn when it serves their job | A programme whose approach was adjusted from results',
      'Sait concevoir la pédagogie d’un parcours pour des publics réels : adultes en poste, niveaux mêlés, à distance ou en présentiel, approche ajustée selon les résultats | Concevoir la pédagogie d’un parcours | analyser les apprenants et leurs métiers // mêler les méthodes pour des niveaux variés // ajuster selon les résultats | Les adultes apprennent quand cela sert leur travail | Un parcours dont l’approche a été ajustée selon les résultats',
    ],
    [
      'Can handle demanding audiences and settings: executives, neurodiverse learners or experts, approaches adapted on the spot, learning shown | Adapt pedagogy to demanding audiences | prepare several paths through the content // read the room and adapt // check learning, not only satisfaction | The hardest audiences show a trainer’s range | Learning results with demanding audiences',
      'Sait servir des publics et contextes exigeants : dirigeants, apprenants neuroatypiques ou experts, approches adaptées sur le moment, apprentissage démontré | Adapter la pédagogie à des publics exigeants | préparer plusieurs chemins dans le contenu // lire la salle et s’adapter // vérifier l’apprentissage, pas seulement la satisfaction | Les publics les plus durs révèlent l’étendue d’un formateur | Des résultats d’apprentissage avec des publics exigeants',
    ],
    [
      'Can shape pedagogical practice in cybersecurity: approaches published or taught to trainers, adopted by schools or companies | Teach pedagogy to other trainers | build on learning research // share approaches with evidence // coach trainers | Better pedagogy multiplies through trainers | Approaches adopted by other trainers or institutions',
      'Sait faire évoluer la pratique pédagogique en cybersécurité : approches publiées ou enseignées aux formateurs, adoptées par des écoles ou des entreprises | Enseigner la pédagogie à d’autres formateurs | s’appuyer sur la recherche sur l’apprentissage // partager des approches éprouvées // accompagner des formateurs | Une meilleure pédagogie se démultiplie par les formateurs | Des approches adoptées par d’autres formateurs ou établissements',
    ],
  ],

  'Identify and solve cybersecurity-related issues': [
    [
      'Can solve a known issue with a runbook: symptom matched, steps followed, result checked, ticket updated | Solve an issue with a runbook | match the symptom carefully // follow every step // check the issue is gone | Runbooks turn past experience into fast fixes | A ticket closed with the runbook steps',
      'Sait résoudre un problème connu avec une procédure : symptôme reconnu, étapes suivies, résultat vérifié, ticket mis à jour | Résoudre un problème avec une procédure | reconnaître précisément le symptôme // suivre chaque étape // vérifier que le problème a disparu | Les procédures transforment l’expérience passée en correctifs rapides | Un ticket clos avec les étapes de la procédure',
    ],
    [
      'Can troubleshoot common issues alone: hypothesis tested, logs read, cause found, fix applied and documented | Troubleshoot a common issue | form a hypothesis and test it // change one thing at a time // document cause and fix | Method beats guessing | A documented root cause and fix',
      'Sait dépanner seul les problèmes courants : hypothèse testée, journaux lus, cause trouvée, correctif appliqué et documenté | Dépanner un problème courant | formuler une hypothèse et la tester // changer une chose à la fois // documenter cause et correctif | La méthode bat le tâtonnement | Une cause racine et un correctif documentés',
    ],
    [
      'Can solve real issues across systems: problems spanning network, systems and applications diagnosed, root cause fixed so they do not return | Solve cross-system issues at the root | follow the problem across layers // fix the root cause, not the symptom // check it does not return | Symptom fixes come back | Recurring issues that stopped recurring',
      'Sait résoudre des problèmes réels entre systèmes : problèmes touchant réseau, systèmes et applications diagnostiqués, cause racine corrigée pour qu’ils ne reviennent pas | Résoudre les problèmes transverses à la racine | suivre le problème à travers les couches // corriger la cause, pas le symptôme // vérifier qu’il ne revient pas | Les correctifs de symptôme reviennent | Des problèmes récurrents qui ont cessé de revenir',
    ],
    [
      'Can solve issues no one else could: rare, intermittent or novel problems cracked, others called in for advice, solutions turned into runbooks | Crack rare or novel problems | collect data before theories // test unusual hypotheses // write runbooks for others | Hard problems teach the most when shared | Hard cases solved and turned into runbooks',
      'Sait résoudre les problèmes que personne d’autre ne résolvait : problèmes rares, intermittents ou inédits élucidés, sollicité pour conseil, solutions transformées en procédures | Élucider des problèmes rares ou inédits | recueillir des données avant les théories // tester des hypothèses inhabituelles // écrire des procédures pour les autres | Les problèmes durs apprennent le plus quand ils sont partagés | Des cas difficiles résolus et transformés en procédures',
    ],
    [
      'Can improve how issues are solved: problem management practice, tools or knowledge base adopted widely, solutions shared with vendors or the community | Improve problem solving practice | build a knowledge base // feed issues back to vendors // coach troubleshooters | Shared solutions save everyone time | A practice or knowledge base used widely',
      'Sait améliorer la façon de résoudre les problèmes : pratique de gestion des problèmes, outils ou base de connaissances largement adoptés, solutions partagées avec les éditeurs ou la communauté | Améliorer la pratique de résolution de problèmes | constituer une base de connaissances // remonter les problèmes aux éditeurs // accompagner ceux qui dépannent | Des solutions partagées font gagner du temps à tous | Une pratique ou une base de connaissances largement utilisée',
    ],
  ],

  'Identify needs in cybersecurity awareness, training and education': [
    [
      'Can run a prepared needs survey with a team and summarise answers: topics asked for, gaps noted | Run a needs survey with a team | explain why you ask // keep it short // summarise without changing answers | Training starts from real needs | A survey summary for one team',
      'Sait mener une enquête de besoins préparée auprès d’une équipe et synthétiser les réponses : sujets demandés, manques notés | Mener une enquête de besoins auprès d’une équipe | expliquer pourquoi on demande // faire court // synthétiser sans déformer | La formation part des besoins réels | Une synthèse d’enquête pour une équipe',
    ],
    [
      'Can identify needs from several sources: incidents, audits, phishing tests and interviews combined, needs ranked by risk | Identify needs from several sources | combine incidents, audits and interviews // separate training needs from other fixes // rank by risk | Not every problem is a training problem | A ranked list of needs with sources',
      'Sait identifier les besoins à partir de plusieurs sources : incidents, audits, tests d’hameçonnage et entretiens combinés, besoins classés par risque | Identifier les besoins à partir de plusieurs sources | combiner incidents, audits et entretiens // séparer besoins de formation et autres correctifs // classer par risque | Tout problème n’est pas un problème de formation | Une liste de besoins classée avec ses sources',
    ],
    [
      'Can run a needs analysis for the organisation: skills mapped by role against a framework like ECSF, gaps quantified, plan proposed | Map skills by role against a framework | use a recognised framework // assess roles, not only people // turn gaps into a plan | A framework makes gaps visible and comparable | A role-based gap analysis turned into a plan',
      'Sait mener l’analyse des besoins de l’organisation : compétences cartographiées par rôle selon un référentiel comme l’ECSF, écarts chiffrés, plan proposé | Cartographier les compétences par rôle selon un référentiel | utiliser un référentiel reconnu // évaluer les rôles, pas seulement les personnes // transformer les écarts en plan | Un référentiel rend les écarts visibles et comparables | Une analyse d’écarts par rôle transformée en plan',
    ],
    [
      'Can anticipate future needs: skills needed for new technologies or rules foreseen, workforce plan shaped with HR and management | Anticipate future skill needs | link strategy to future roles // work with HR on plans // review needs yearly | Skills take years to build | A workforce plan shaped by anticipated needs',
      'Sait anticiper les besoins futurs : compétences nécessaires aux nouvelles technologies ou règles anticipées, plan de compétences construit avec les RH et la direction | Anticiper les besoins de compétences futurs | relier la stratégie aux rôles futurs // travailler les plans avec les RH // revoir les besoins chaque année | Les compétences mettent des années à se construire | Un plan de compétences orienté par les besoins anticipés',
    ],
    [
      'Can shape needs analysis at sector or national level: skills surveys led, frameworks or reports used by authorities or schools | Lead skills needs analysis at scale | design surveys others can repeat // publish findings // work with authorities and schools | Sector-wide analysis guides schools and policy | Reports or frameworks used by authorities or schools',
      'Sait orienter l’analyse des besoins à l’échelle d’un secteur ou d’un pays : enquêtes de compétences menées, référentiels ou rapports utilisés par des autorités ou des écoles | Conduire l’analyse des besoins de compétences à grande échelle | concevoir des enquêtes reproductibles // publier les résultats // travailler avec autorités et écoles | Une analyse sectorielle guide écoles et politiques | Des rapports ou référentiels utilisés par des autorités ou des écoles',
    ],
  ],

  'Identify non-cyber events with implications on cyber-related activities': [
    [
      'Can notice a news event and ask if it affects security, with help: election, conflict, merger or new law flagged to the team | Flag a non-cyber event to the team | read general news, not only cyber // ask who might target us because of it // pass it on quickly | Attacks often follow world events | Events flagged to the team with a short note',
      'Sait repérer un événement d’actualité et se demander s’il touche la sécurité, accompagné : élection, conflit, fusion ou nouvelle loi signalés à l’équipe | Signaler un événement non cyber à l’équipe | lire l’actualité générale, pas seulement cyber // se demander qui pourrait nous viser à cause de lui // transmettre vite | Les attaques suivent souvent les événements du monde | Des événements signalés à l’équipe avec une courte note',
    ],
    [
      'Can assess what a non-cyber event changes for the organisation: likely threats, exposed assets and a recommendation within days | Assess a non-cyber event’s cyber impact | identify who gains from attacking now // list exposed assets // recommend measures | Early measures blunt opportunistic attacks | An impact note with measures taken',
      'Sait évaluer ce qu’un événement non cyber change pour l’organisation : menaces probables, actifs exposés et recommandation en quelques jours | Évaluer l’impact cyber d’un événement non cyber | identifier qui gagne à attaquer maintenant // lister les actifs exposés // recommander des mesures | Des mesures précoces émoussent les attaques opportunistes | Une note d’impact avec mesures prises',
    ],
    [
      'Can run a watch on geopolitical and business events: indicators tracked, regular briefings, posture adjusted ahead of events | Run a geopolitical and business watch | track a few regions and sectors // brief on a regular rhythm // tie each brief to actions | Steady watch lets teams prepare instead of react | Regular briefings that led to posture changes',
      'Sait tenir une veille géopolitique et économique : indicateurs suivis, points réguliers, posture ajustée avant les événements | Tenir une veille géopolitique et économique | suivre quelques régions et secteurs // informer à un rythme régulier // relier chaque point à des actions | Une veille régulière permet de se préparer plutôt que réagir | Des points réguliers qui ont conduit à des changements de posture',
    ],
    [
      'Can anticipate cyber effects of complex events: conflicts, sanctions or supply crises analysed, scenarios for leadership, assessments that proved right | Analyse complex events for leadership | build scenarios with likelihoods // combine geopolitical and technical sources // revisit assessments afterwards | Leaders need foresight, not only alerts | Assessments that proved right and guided decisions',
      'Sait anticiper les effets cyber d’événements complexes : conflits, sanctions ou crises d’approvisionnement analysés, scénarios pour la direction, évaluations qui se sont vérifiées | Analyser des événements complexes pour la direction | bâtir des scénarios avec vraisemblance // combiner sources géopolitiques et techniques // revoir les évaluations après coup | La direction a besoin d’anticipation, pas seulement d’alertes | Des évaluations vérifiées qui ont guidé des décisions',
    ],
    [
      'Can shape how the community reads world events for cyber: analyses published, sought by media or authorities, analysts trained in the method | Share geopolitical cyber analysis | publish analyses with sources // explain the method // train other analysts | Shared analysis helps many defenders prepare | Analyses cited by peers, media or authorities',
      'Sait orienter la façon dont la communauté lit les événements du monde sous l’angle cyber : analyses publiées, sollicité par les médias ou les autorités, analystes formés à la méthode | Partager des analyses géopolitiques cyber | publier des analyses sourcées // expliquer la méthode // former d’autres analystes | Une analyse partagée aide de nombreux défenseurs à se préparer | Des analyses citées par des pairs, des médias ou des autorités',
    ],
  ],

  'Identify threat actors TTPs and campaigns': [
    [
      'Can map behaviour from a report to MITRE ATT&CK with help: techniques listed with their IDs and the sentence they come from | Map a report to ATT&CK techniques | quote the sentence for each technique // use the exact ID // ask when two techniques fit | A shared vocabulary makes threats comparable | A report mapped to ATT&CK with quotes',
      'Sait relier les comportements d’un rapport à MITRE ATT&CK, accompagné : techniques listées avec leur identifiant et la phrase d’origine | Relier un rapport aux techniques ATT&CK | citer la phrase pour chaque technique // utiliser l’identifiant exact // demander quand deux techniques conviennent | Un vocabulaire commun rend les menaces comparables | Un rapport relié à ATT&CK avec citations',
    ],
    [
      'Can profile a threat actor from several sources: TTPs, targets, tools and timeline gathered, confidence stated, relevance to the organisation assessed | Profile a threat actor | gather several sources // state confidence for each claim // say why it matters to us | Defences should match the actors likely to come | An actor profile used by the defence team',
      'Sait dresser le profil d’un acteur de la menace à partir de plusieurs sources : TTP, cibles, outils et chronologie rassemblés, confiance indiquée, pertinence pour l’organisation évaluée | Dresser le profil d’un acteur de la menace | croiser plusieurs sources // indiquer la confiance pour chaque affirmation // dire pourquoi il nous concerne | Les défenses doivent correspondre aux acteurs susceptibles de venir | Un profil d’acteur utilisé par l’équipe de défense',
    ],
    [
      'Can identify campaigns from internal data: activity clustered, linked to known actors or a new cluster defined, detections and hunts derived | Identify a campaign in internal data | cluster activity by shared traits // compare with known actors // turn findings into detections | Seeing the campaign, not just the alert, stops the attacker | A campaign identified with detections derived',
      'Sait identifier des campagnes à partir des données internes : activité regroupée, reliée à des acteurs connus ou nouveau groupe défini, détections et chasses déduites | Identifier une campagne dans les données internes | regrouper l’activité par traits communs // comparer aux acteurs connus // transformer les constats en détections | Voir la campagne, pas seulement l’alerte, arrête l’attaquant | Une campagne identifiée avec des détections déduites',
    ],
    [
      'Can track sophisticated actors over time: evolving TTPs followed, false flags spotted, attributions that held, intelligence shared with partners | Track sophisticated actors over time | keep a living profile // test attribution against false flags // share with trusted partners | Advanced actors change tools but keep habits | Assessments on an actor that held over time',
      'Sait suivre dans la durée des acteurs sophistiqués : TTP changeantes suivies, faux drapeaux repérés, attributions qui ont tenu, renseignement partagé avec des partenaires | Suivre des acteurs sophistiqués dans la durée | tenir un profil vivant // éprouver l’attribution face aux faux drapeaux // partager avec des partenaires de confiance | Les acteurs avancés changent d’outils mais gardent leurs habitudes | Des évaluations sur un acteur qui ont tenu dans le temps',
    ],
    [
      'Can shape how the community knows threat actors: research published, contributions to ATT&CK or shared knowledge bases, analysts trained | Publish threat actor research | publish with evidence and confidence // contribute to shared knowledge bases // mentor analysts | Shared knowledge of actors protects many targets | Published research or contributions to ATT&CK',
      'Sait faire progresser la connaissance des acteurs de la menace par la communauté : travaux publiés, contributions à ATT&CK ou à des bases partagées, analystes formés | Publier des travaux sur les acteurs de la menace | publier avec preuves et niveau de confiance // contribuer aux bases de connaissance partagées // accompagner des analystes | Une connaissance partagée des acteurs protège de nombreuses cibles | Des travaux publiés ou des contributions à ATT&CK',
    ],
  ],
};
