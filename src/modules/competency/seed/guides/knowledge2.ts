import type { GuideRow } from '.';

/** ECSF knowledge items 22 to 43, same format as knowledge1. */
export const KNOWLEDGE_2: Record<string, GuideRow[]> = {
  'Cybersecurity related laws, regulations and legislations': [
    [
      'Can name the main texts and what they require: GDPR, NIS 2, DORA, Cyber Resilience Act and national law summarised | Summarise the main cyber laws | say who each applies to // name the key obligations // note the dates | You cannot comply with laws you do not know | A one-page summary of the main texts',
      'Sait nommer les principaux textes et ce qu’ils exigent : RGPD, NIS 2, DORA, Cyber Resilience Act et droit national résumés | Résumer les principaux textes cyber | dire à qui chacun s’applique // nommer les obligations clés // noter les dates | On ne se conforme pas à des lois qu’on ignore | Une synthèse d’une page des principaux textes',
    ],
    [
      'Can tell which obligations apply to a case at work: incident notification, data breach or supplier rules identified with deadlines | Identify obligations for a case | find the texts that apply // note deadlines such as 24 or 72 hours // ask legal when unsure | Deadlines in incidents are legal, not optional | Obligations listed for a real case',
      'Sait dire quelles obligations s’appliquent à un cas au travail : notification d’incident, violation de données ou règles fournisseurs identifiées avec leurs délais | Identifier les obligations d’un cas | trouver les textes applicables // noter les délais comme 24 ou 72 heures // demander au juridique en cas de doute | Les délais en incident sont légaux, pas facultatifs | Des obligations listées pour un cas réel',
    ],
    [
      'Can use legal knowledge in real decisions: projects, contracts and incidents handled within the law, advice given with legal counsel | Bring legal requirements into decisions | check obligations early in projects // put them in contracts // work with counsel | Legal mistakes cost fines and trust | Decisions documented with their legal basis',
      'Sait mobiliser ses connaissances juridiques dans les décisions réelles : projets, contrats et incidents traités dans le respect du droit, conseils donnés avec les juristes | Intégrer les exigences juridiques aux décisions | vérifier les obligations tôt dans les projets // les inscrire dans les contrats // travailler avec les juristes | Les erreurs juridiques coûtent amendes et confiance | Des décisions documentées avec leur fondement juridique',
    ],
    [
      'Can reason about law in hard cases: overlapping texts, cross-border situations and unclear provisions interpreted with counsel | Interpret laws in hard cases | compare overlapping texts // consider each country involved // record the reasoning | Real cases mix regimes and grey zones | Interpretations accepted by counsel or regulators',
      'Sait raisonner sur le droit dans les cas difficiles : textes qui se recoupent, situations transfrontalières et dispositions floues interprétés avec les juristes | Interpréter le droit dans les cas difficiles | comparer les textes qui se recoupent // considérer chaque pays concerné // consigner le raisonnement | Les cas réels mêlent les régimes et les zones grises | Des interprétations acceptées par les juristes ou les régulateurs',
    ],
    [
      'Can add to legal knowledge in cybersecurity: analyses published, consultations answered, peers trained | Share legal analyses | publish practical analyses // answer consultations // train peers | Shared analyses help a sector apply the law | Analyses cited by peers or authorities',
      'Sait enrichir la connaissance juridique en cybersécurité : analyses publiées, consultations traitées, pairs formés | Partager des analyses juridiques | publier des analyses pratiques // répondre aux consultations // former des pairs | Des analyses partagées aident un secteur à appliquer le droit | Des analyses citées par des pairs ou des autorités',
    ],
  ],

  'Cybersecurity risks': [
    [
      'Can explain what a cyber risk is: asset, threat, vulnerability, impact and likelihood linked in an example | Explain a cyber risk with an example | name asset, threat and vulnerability // describe the impact // estimate likelihood | Risk thinking starts with these five words | A risk explained with an example',
      'Sait expliquer ce qu’est un risque cyber : bien, menace, vulnérabilité, impact et vraisemblance reliés dans un exemple | Expliquer un risque cyber avec un exemple | nommer bien, menace et vulnérabilité // décrire l’impact // estimer la vraisemblance | Penser en risque commence par ces cinq mots | Un risque expliqué avec un exemple',
    ],
    [
      'Can describe the risks of a system or project at work: main scenarios listed and rated with the organisation’s scale | Describe the risks of a system | write concrete scenarios // rate with the common scale // check with the owner | Shared scales make risks comparable | A risk list for a system checked by its owner',
      'Sait décrire les risques d’un système ou d’un projet au travail : scénarios principaux listés et cotés selon l’échelle de l’organisation | Décrire les risques d’un système | écrire des scénarios concrets // coter avec l’échelle commune // vérifier avec le propriétaire | Des échelles partagées rendent les risques comparables | Une liste de risques d’un système vérifiée par son propriétaire',
    ],
    [
      'Can use risk knowledge in real decisions: risks explained to owners in business terms, treatments chosen on cost and effect | Explain risks in business terms | translate impact into business effects // compare treatments // let owners decide | Owners decide on risks they understand | Risk decisions taken by owners',
      'Sait mobiliser sa connaissance des risques dans les décisions réelles : risques expliqués aux propriétaires en termes métier, traitements choisis sur le coût et l’effet | Expliquer les risques en termes métier | traduire l’impact en effets métier // comparer les traitements // laisser décider les propriétaires | Les propriétaires décident sur les risques qu’ils comprennent | Des décisions de risque prises par les propriétaires',
    ],
    [
      'Can reason about complex risks: systemic, supply chain or aggregated risks understood, quantified where useful | Analyse systemic and supply chain risks | look at dependencies // consider aggregation // quantify where it helps | Large losses come from risks that connect | Analyses of systemic risks used by leaders',
      'Sait raisonner sur des risques complexes : risques systémiques, de chaîne d’approvisionnement ou cumulés compris, chiffrés quand c’est utile | Analyser les risques systémiques et de chaîne d’approvisionnement | regarder les dépendances // considérer le cumul // chiffrer quand cela aide | Les grandes pertes viennent de risques qui s’enchaînent | Des analyses de risques systémiques utilisées par la direction',
    ],
    [
      'Can add to knowledge of cyber risks: studies, loss data or risk scenarios published and reused | Publish cyber risk knowledge | share scenarios and data responsibly // publish studies // teach risk thinking | Better shared knowledge improves every decision | Studies or scenarios reused by others',
      'Sait enrichir la connaissance des risques cyber : études, données de sinistres ou scénarios de risque publiés et réutilisés | Publier des connaissances sur les risques cyber | partager scénarios et données de façon responsable // publier des études // enseigner la pensée en risque | Une meilleure connaissance partagée améliore chaque décision | Des études ou scénarios réutilisés par d’autres',
    ],
  ],

  'Cybersecurity standards, methodologies and frameworks': [
    [
      'Can name the main standards and frameworks and what each is for: ISO 27001/27002, NIST CSF, CIS Controls, EBIOS RM | Explain the main standards and frameworks | say what each covers // say who uses it // give one example | Knowing the map avoids reinventing it | A short guide to standards and frameworks',
      'Sait nommer les principales normes et référentiels et leur usage : ISO 27001/27002, NIST CSF, contrôles CIS, EBIOS RM | Expliquer les principales normes et référentiels | dire ce que couvre chacun // dire qui l’utilise // donner un exemple | Connaître la carte évite de la réinventer | Un court guide des normes et référentiels',
    ],
    [
      'Can find in a standard what applies to a task: the right clause or control found and applied | Find the clause that applies to a task | use the structure of the standard // quote the clause // apply it as written | Standards guide daily work when people can find their way in them | Tasks done with the clause quoted',
      'Sait trouver dans une norme ce qui s’applique à une tâche : bonne clause ou mesure trouvée et appliquée | Trouver la clause applicable à une tâche | s’appuyer sur la structure de la norme // citer la clause // l’appliquer telle qu’écrite | Les normes guident le travail quand on sait s’y retrouver | Des tâches réalisées avec la clause citée',
    ],
    [
      'Can use standards in real work: the right framework chosen for a need, applied with judgement, explained to others | Choose and apply the right framework | match the framework to the need // apply it with judgement // explain choices | Frameworks help when chosen for the need | Frameworks applied and understood by teams',
      'Sait mobiliser les normes dans le travail réel : bon référentiel choisi pour un besoin, appliqué avec discernement, expliqué aux autres | Choisir et appliquer le bon référentiel | rapprocher référentiel et besoin // l’appliquer avec discernement // expliquer les choix | Les référentiels aident quand ils sont choisis selon le besoin | Des référentiels appliqués et compris par les équipes',
    ],
    [
      'Can master standards: several frameworks mapped, interpreted in grey zones, organisations advised on which to adopt | Map and interpret several frameworks | build crosswalks // interpret grey zones // advise on adoption | Organisations face many frameworks at once | Crosswalks or advice used by organisations',
      'Sait maîtriser les normes : plusieurs référentiels mis en correspondance, interprétés dans les zones grises, organisations conseillées sur ceux à adopter | Relier et interpréter plusieurs référentiels | construire des correspondances // interpréter les zones grises // conseiller sur l’adoption | Les organisations font face à de nombreux référentiels à la fois | Des correspondances ou conseils utilisés par des organisations',
    ],
    [
      'Can shape standards: member of standards committees, contributions adopted, implementers trained | Contribute to standards | join a committee // bring field cases // train implementers | Standards are better when practitioners write them | Contributions adopted in published standards',
      'Sait faire évoluer les normes : membre de comités de normalisation, contributions retenues, praticiens formés | Contribuer aux normes | rejoindre un comité // apporter des cas de terrain // former des praticiens | Les normes sont meilleures quand des praticiens les écrivent | Des contributions retenues dans des normes publiées',
    ],
  ],

  'Cybersecurity trends': [
    [
      'Can name current trends from reliable sources: ENISA Threat Landscape or CERT-FR reports summarised in a few points | Summarise current trends | use reliable annual reports // pick a few key points // note the date | Trends set the context for every decision | A short summary of current trends',
      'Sait nommer les tendances actuelles à partir de sources fiables : panorama de la menace ENISA ou rapports CERT-FR résumés en quelques points | Résumer les tendances actuelles | s’appuyer sur des rapports annuels fiables // retenir quelques points clés // noter la date | Les tendances fixent le contexte de chaque décision | Une courte synthèse des tendances actuelles',
    ],
    [
      'Can relate a trend to the organisation: what it changes for its systems, people or projects | Relate a trend to the organisation | name what it changes here // estimate how soon // suggest a first step | A trend matters through its effect here | A note linking a trend to the organisation',
      'Sait relier une tendance à l’organisation : ce qu’elle change pour ses systèmes, ses personnes ou ses projets | Relier une tendance à l’organisation | nommer ce qu’elle change ici // estimer l’échéance // suggérer un premier pas | Une tendance compte par son effet ici | Une note reliant une tendance à l’organisation',
    ],
    [
      'Can use trend knowledge in real planning: roadmaps, budgets and skills plans adjusted to trends | Adjust plans to trends | review trends yearly // adjust roadmaps and skills // explain why | Plans that ignore trends age fast | Plans adjusted with trends explained',
      'Sait mobiliser la connaissance des tendances dans la planification réelle : feuilles de route, budgets et plans de compétences ajustés aux tendances | Ajuster les plans aux tendances | revoir les tendances chaque année // ajuster feuilles de route et compétences // expliquer pourquoi | Des plans qui ignorent les tendances vieillissent vite | Des plans ajustés avec les tendances expliquées',
    ],
    [
      'Can separate lasting trends from hype: claims tested, weak signals spotted, leaders advised with nuance | Tell lasting trends from hype | test claims against data // look for weak signals // advise with nuance | Chasing hype wastes budgets | Advice that proved right over time',
      'Sait distinguer les tendances durables des effets de mode : affirmations éprouvées, signaux faibles repérés, direction conseillée avec nuance | Distinguer tendances durables et effets de mode | confronter les affirmations aux données // repérer les signaux faibles // conseiller avec nuance | Courir après les modes gaspille les budgets | Des conseils qui se sont vérifiés dans le temps',
    ],
    [
      'Can add to knowledge of trends: outlooks published or presented, used by peers or authorities | Publish trend outlooks | publish with sources // revisit past forecasts // speak to peers | Shared outlooks help a sector prepare | Outlooks cited by peers or authorities',
      'Sait enrichir la connaissance des tendances : projections publiées ou présentées, utilisées par des pairs ou des autorités | Publier des projections de tendances | publier avec sources // revoir les prévisions passées // intervenir auprès des pairs | Des projections partagées aident un secteur à se préparer | Des projections citées par des pairs ou des autorités',
    ],
  ],

  'Cybersecurity-related certifications': [
    [
      'Can name the main professional certifications and what each shows: CISSP, OSCP, GIAC, CISM, ISO Lead Implementer and others | Compare professional certifications | note what each proves // note prerequisites // say which suits which role | Certifications signal skills to employers | A comparison of certifications by role',
      'Sait nommer les principales certifications professionnelles et ce que chacune atteste : CISSP, OSCP, GIAC, CISM, ISO Lead Implementer et autres | Comparer les certifications professionnelles | noter ce que chacune prouve // noter les prérequis // dire laquelle convient à quel rôle | Les certifications signalent les compétences aux employeurs | Une comparaison des certifications par rôle',
    ],
    [
      'Can advise a colleague on a certification: the right one chosen for their role and level, preparation plan suggested | Advise on a certification choice | match to role and level // check cost and renewal // suggest preparation | The wrong certification wastes time and money | Advice followed by a colleague',
      'Sait conseiller un collègue sur une certification : la bonne choisie pour son rôle et son niveau, plan de préparation suggéré | Conseiller sur le choix d’une certification | rapprocher rôle et niveau // vérifier coût et renouvellement // suggérer une préparation | La mauvaise certification fait perdre temps et argent | Un conseil suivi par un collègue',
    ],
    [
      'Can use certification knowledge in real work: hiring criteria or training plans built with sensible certifications | Use certifications in hiring and training | require them only where they matter // value experience too // plan certifications in training | Over-relying on certificates excludes good people | Job descriptions or training plans with sensible certifications',
      'Sait mobiliser la connaissance des certifications dans le travail réel : critères de recrutement ou plans de formation construits avec des certifications pertinentes | Utiliser les certifications pour recruter et former | ne les exiger que là où elles comptent // valoriser aussi l’expérience // planifier les certifications dans la formation | Trop se fier aux certificats écarte de bons profils | Des fiches de poste ou plans de formation avec des certifications pertinentes',
    ],
    [
      'Can master the certification landscape: schemes compared on value and rigour, organisations advised on recognition | Assess certification schemes | compare rigour and recognition // follow changes in schemes // advise organisations | Not all certifications are equal | Advice used by organisations on recognition',
      'Sait maîtriser le paysage des certifications : dispositifs comparés sur leur valeur et leur rigueur, organisations conseillées sur la reconnaissance | Évaluer les dispositifs de certification | comparer rigueur et reconnaissance // suivre l’évolution des dispositifs // conseiller les organisations | Toutes les certifications ne se valent pas | Des conseils utilisés par des organisations sur la reconnaissance',
    ],
    [
      'Can shape certifications: exam items, syllabi or schemes contributed to | Contribute to certification schemes | write items to the rules // align with job reality // review schemes | Certifications are worth what their design is worth | Contributions to certification bodies',
      'Sait faire évoluer les certifications : questions d’examen, programmes ou dispositifs enrichis | Contribuer aux dispositifs de certification | rédiger des questions selon les règles // aligner sur la réalité du métier // relire les dispositifs | Une certification vaut ce que vaut sa conception | Des contributions à des organismes certificateurs',
    ],
  ],

  'Cybersecurity-related requirements analysis': [
    [
      'Can explain what a security requirement is and tell a good one from a vague one: testable, linked to a need | Tell good requirements from vague ones | check it is testable // check it states a need // rewrite one vague requirement | Vague requirements produce insecure systems | A vague requirement rewritten',
      'Sait expliquer ce qu’est une exigence de sécurité et distinguer une bonne d’une floue : testable, reliée à un besoin | Distinguer bonnes et mauvaises exigences | vérifier qu’elle est testable // vérifier qu’elle exprime un besoin // réécrire une exigence floue | Des exigences floues produisent des systèmes non sûrs | Une exigence floue réécrite',
    ],
    [
      'Can read a requirements document and spot missing security needs: authentication, logging, data protection, availability | Spot missing security requirements | check common categories // compare with risks // list what is missing | Missing requirements are discovered too late | A list of missing requirements',
      'Sait lire un document d’exigences et repérer les besoins de sécurité manquants : authentification, journalisation, protection des données, disponibilité | Repérer les exigences de sécurité manquantes | vérifier les catégories courantes // comparer aux risques // lister ce qui manque | Les exigences manquantes sont découvertes trop tard | Une liste d’exigences manquantes',
    ],
    [
      'Can use requirements knowledge in real projects: requirements derived from risks and law, traced to design and tests | Derive and trace requirements | derive from risks and law // make them testable // trace to tests | Traceability shows every need is met | Requirements traced to tests in a project',
      'Sait mobiliser la connaissance des exigences dans les projets réels : exigences déduites des risques et du droit, tracées jusqu’à la conception et aux tests | Déduire et tracer les exigences | déduire des risques et du droit // les rendre testables // les tracer jusqu’aux tests | La traçabilité montre que chaque besoin est couvert | Des exigences tracées jusqu’aux tests dans un projet',
    ],
    [
      'Can master requirements analysis: conflicting requirements arbitrated, methods adapted to agile or large programmes | Arbitrate requirements in complex programmes | make trade-offs explicit // adapt to agile or large programmes // get sponsors to decide | Hidden trade-offs return as incidents | Arbitrations documented and accepted',
      'Sait maîtriser l’analyse des exigences : exigences contradictoires arbitrées, méthodes adaptées à l’agile ou aux grands programmes | Arbitrer les exigences dans des programmes complexes | rendre les arbitrages explicites // s’adapter à l’agile ou aux grands programmes // faire décider les commanditaires | Un arbitrage caché revient sous forme d’incident | Des arbitrages documentés et acceptés',
    ],
    [
      'Can add to requirements knowledge: catalogues or methods published, used across projects or organisations | Publish requirement catalogues or methods | build from many projects // publish // train analysts | Reusable requirements spare each project from starting over | Catalogues or methods used by others',
      'Sait enrichir la connaissance des exigences : catalogues ou méthodes publiés, utilisés dans plusieurs projets ou organisations | Publier des catalogues ou méthodes d’exigences | partir de nombreux projets // publier // former des analystes | Des exigences réutilisables évitent à chaque projet de repartir de zéro | Des catalogues ou méthodes utilisés par d’autres',
    ],
  ],

  'Cybersecurity-related research, development and innovation (RDI)': [
    [
      'Can explain how research and innovation work in cybersecurity: labs, funding programmes, publication and disclosure named | Explain how cyber research works | name labs and programmes // describe publication // describe disclosure | Knowing the ecosystem helps find partners | A short map of the research ecosystem',
      'Sait expliquer le fonctionnement de la recherche et de l’innovation en cybersécurité : laboratoires, programmes de financement, publication et divulgation nommés | Expliquer le fonctionnement de la recherche cyber | nommer laboratoires et programmes // décrire la publication // décrire la divulgation | Connaître l’écosystème aide à trouver des partenaires | Une courte carte de l’écosystème de recherche',
    ],
    [
      'Can read research and judge what it brings to the job: method, results and limits understood, relevance stated | Read a research paper critically | read method and limits // check results support claims // say what it changes for us | Not every paper changes practice | A critical summary of a paper',
      'Sait lire des travaux de recherche et juger ce qu’ils apportent au métier : méthode, résultats et limites compris, pertinence indiquée | Lire un article de recherche avec un regard critique | lire méthode et limites // vérifier que les résultats soutiennent les affirmations // dire ce que cela change pour nous | Tout article ne change pas la pratique | Une synthèse critique d’un article',
    ],
    [
      'Can use RDI knowledge in real work: research turned into a pilot, partners or funding found for a project | Turn research into a pilot | pick promising results // plan a small pilot // find partners or funding | Innovation reaches practice through pilots | A pilot or funded project started',
      'Sait mobiliser la connaissance de la RDI dans le travail réel : travaux transformés en pilote, partenaires ou financements trouvés pour un projet | Transformer des travaux de recherche en pilote | choisir des résultats prometteurs // planifier un petit pilote // trouver partenaires ou financements | L’innovation atteint la pratique par les pilotes | Un pilote ou projet financé lancé',
    ],
    [
      'Can lead RDI projects: consortia, research questions and results managed, results exploited | Lead an RDI project | frame research questions // manage partners // plan exploitation of results | Research without exploitation stays on paper | RDI projects delivered with results used',
      'Sait conduire des projets de RDI : consortiums, questions de recherche et résultats pilotés, résultats exploités | Conduire un projet de RDI | formuler les questions de recherche // piloter les partenaires // prévoir l’exploitation des résultats | Une recherche sans exploitation reste sur le papier | Des projets de RDI livrés avec des résultats exploités',
    ],
    [
      'Can shape cybersecurity RDI: research agendas set, programmes advised, researchers mentored | Shape research agendas | advise programmes // set priorities with peers // mentor researchers | Agendas direct where effort goes | Influence on research programmes or agendas',
      'Sait orienter la RDI en cybersécurité : programmes de recherche définis, financeurs conseillés, chercheurs accompagnés | Orienter les programmes de recherche | conseiller les programmes // fixer les priorités avec les pairs // accompagner des chercheurs | Les programmes orientent l’effort | Une influence sur des programmes ou priorités de recherche',
    ],
  ],

  'Cybersecurity-related technologies': [
    [
      'Can describe the main security technologies and where they sit: identity, endpoint, network, cloud, data protection | Describe security technologies by area | place each in an area // say what it does // name one example | Knowing the landscape helps follow discussions | A map of technologies by area',
      'Sait décrire les principales technologies de sécurité et leur place : identité, poste de travail, réseau, cloud, protection des données | Décrire les technologies de sécurité par domaine | placer chacune dans un domaine // dire ce qu’elle fait // donner un exemple | Connaître le paysage aide à suivre les échanges | Une carte des technologies par domaine',
    ],
    [
      'Can understand a technology used at work well enough to operate and explain it: function, limits and logs known | Understand a technology in use | read its documentation // know its limits // know where it logs | Operating a tool well needs to know its limits | A technology explained to a colleague',
      'Sait comprendre une technologie utilisée au travail assez pour l’exploiter et l’expliquer : fonctionnement, limites et journaux connus | Comprendre une technologie en service | lire sa documentation // connaître ses limites // savoir où elle journalise | Bien exploiter un outil demande d’en connaître les limites | Une technologie expliquée à un collègue',
    ],
    [
      'Can use technology knowledge in real choices: technologies compared for a need, integration and operation costs weighed | Compare technologies for a need | compare on fit and cost // consider integration // consider operation | Technology choices last for years | A technology choice justified and adopted',
      'Sait mobiliser la connaissance des technologies dans des choix réels : technologies comparées pour un besoin, coûts d’intégration et d’exploitation pesés | Comparer des technologies pour un besoin | comparer adéquation et coût // considérer l’intégration // considérer l’exploitation | Les choix technologiques engagent pour des années | Un choix technologique justifié et adopté',
    ],
    [
      'Can master emerging technologies: AI, confidential computing or post-quantum crypto understood, effects on security anticipated | Assess emerging technologies | understand how they work // anticipate security effects // pilot where useful | New technologies bring new risks and defences | Assessments of emerging technologies used in plans',
      'Sait maîtriser les technologies émergentes : IA, informatique confidentielle ou cryptographie post-quantique comprises, effets sur la sécurité anticipés | Évaluer les technologies émergentes | comprendre leur fonctionnement // anticiper leurs effets sur la sécurité // piloter là où c’est utile | Les nouvelles technologies apportent de nouveaux risques et de nouvelles défenses | Des évaluations de technologies émergentes reprises dans les plans',
    ],
    [
      'Can add to knowledge of technologies: evaluations, research or open-source tools published | Publish technology knowledge | publish evaluations // contribute to open tools // speak at conferences | Shared knowledge helps the community choose | Publications or tools used by others',
      'Sait enrichir la connaissance des technologies : évaluations, travaux ou outils open source publiés | Publier des connaissances sur les technologies | publier des évaluations // contribuer à des outils ouverts // intervenir en conférence | Un savoir partagé aide la communauté à choisir | Des publications ou outils utilisés par d’autres',
    ],
  ],

  'Digital forensics analysis procedures': [
    [
      'Can describe the steps of a forensic analysis: identification, acquisition, analysis and reporting, with what each needs | Describe the forensic process | name each step // say what each needs // say what can go wrong | Following the process keeps evidence usable | A description of the process',
      'Sait décrire les étapes d’une analyse forensique : identification, acquisition, analyse et rapport, avec ce que chacune demande | Décrire le processus forensique | nommer chaque étape // dire ce que chacune demande // dire ce qui peut mal tourner | Suivre le processus garde les preuves exploitables | Une description du processus',
    ],
    [
      'Can follow analysis procedures on a common case: timeline, artefacts and hash checks done as written | Follow an analysis procedure | follow the steps // check hashes // record every action | Procedures make results reproducible | An analysis done by the procedure',
      'Sait suivre les procédures d’analyse sur un cas courant : chronologie, artefacts et vérifications d’empreintes réalisés comme écrit | Suivre une procédure d’analyse | suivre les étapes // vérifier les empreintes // consigner chaque action | Les procédures rendent les résultats reproductibles | Une analyse réalisée selon la procédure',
    ],
    [
      'Can use procedure knowledge in real cases: the right procedure chosen per evidence type, deviations justified | Choose procedures per evidence type | match procedure to evidence // justify any deviation // document it | Each evidence type has its own traps | Cases with justified procedures',
      'Sait mobiliser la connaissance des procédures dans des affaires réelles : bonne procédure choisie selon le type de preuve, écarts justifiés | Choisir les procédures selon le type de preuve | adapter la procédure à la preuve // justifier tout écart // le documenter | Chaque type de preuve a ses pièges | Des affaires avec des procédures justifiées',
    ],
    [
      'Can master procedures for difficult evidence: cloud, mobile, encrypted or volatile sources handled, procedures written for new cases | Write procedures for new evidence types | test on known samples // document limits // review with peers | New technologies need new procedures | Procedures written and validated for new evidence',
      'Sait maîtriser les procédures pour des preuves difficiles : sources cloud, mobiles, chiffrées ou volatiles traitées, procédures écrites pour des cas nouveaux | Rédiger des procédures pour de nouveaux types de preuve | éprouver sur des échantillons connus // documenter les limites // relire avec des pairs | Les nouvelles technologies demandent de nouvelles procédures | Des procédures écrites et validées pour de nouvelles preuves',
    ],
    [
      'Can add to forensic procedures: procedures published or adopted by labs, investigators trained | Publish forensic procedures | validate them // publish // train investigators | Shared procedures make forensic results comparable | Procedures adopted by other labs',
      'Sait enrichir les procédures forensiques : procédures publiées ou adoptées par des laboratoires, enquêteurs formés | Publier des procédures forensiques | les valider // publier // former des enquêteurs | Des procédures partagées rendent les résultats forensiques comparables | Des procédures adoptées par d’autres laboratoires',
    ],
  ],

  'Digital forensics recommendations and best practices': [
    [
      'Can name the main forensic best practices: write protection, hashing, chain of custody and order of volatility explained | Explain forensic best practices | say what each protects // give an example of failure // keep it short | Evidence lost to bad practice cannot be recovered | A short guide to best practices',
      'Sait nommer les principales bonnes pratiques forensiques : protection en écriture, empreintes, chaîne de traçabilité et ordre de volatilité expliqués | Expliquer les bonnes pratiques forensiques | dire ce que protège chacune // donner un exemple d’échec // faire court | Une preuve perdue par une mauvaise pratique ne se récupère pas | Un court guide des bonnes pratiques',
    ],
    [
      'Can apply best practices on a common case and explain them to responders: first responders guided to preserve evidence | Guide first responders to preserve evidence | tell them what not to touch // explain why // give a checklist | First responders often destroy evidence unknowingly | First responders guided with a checklist',
      'Sait appliquer les bonnes pratiques sur un cas courant et les expliquer aux intervenants : premiers intervenants guidés pour préserver les preuves | Guider les premiers intervenants pour préserver les preuves | leur dire quoi ne pas toucher // expliquer pourquoi // donner une liste de contrôle | Les premiers intervenants détruisent souvent des preuves sans le savoir | Des premiers intervenants guidés avec une liste de contrôle',
    ],
    [
      'Can use best practices in real cases: practices adapted to the case, trade-offs explained in the report | Adapt best practices to a case | keep the purpose of each practice // explain trade-offs // record them in the report | Real cases force trade-offs that must be explained | Reports with trade-offs explained',
      'Sait mobiliser les bonnes pratiques dans des affaires réelles : pratiques adaptées au cas, arbitrages expliqués dans le rapport | Adapter les bonnes pratiques à un cas | garder le but de chaque pratique // expliquer les arbitrages // les consigner dans le rapport | Les cas réels imposent des arbitrages à expliquer | Des rapports avec arbitrages expliqués',
    ],
    [
      'Can master best practices: guidance from several sources reconciled, practices updated for new technologies | Update practices for new technologies | follow new guidance // test new practices // brief the team | Practices must follow technology | Updated practices adopted by the team',
      'Sait maîtriser les bonnes pratiques : recommandations de plusieurs sources conciliées, pratiques mises à jour pour les nouvelles technologies | Mettre à jour les pratiques pour les nouvelles technologies | suivre les nouvelles recommandations // éprouver les nouvelles pratiques // informer l’équipe | Les pratiques doivent suivre la technologie | Des pratiques mises à jour adoptées par l’équipe',
    ],
    [
      'Can add to forensic best practices: guidance written or contributed, adopted by labs or authorities | Contribute to forensic guidance | base it on cases // contribute to official guidance // train practitioners | Good guidance improves evidence everywhere | Guidance adopted by labs or authorities',
      'Sait enrichir les bonnes pratiques forensiques : recommandations rédigées ou apportées, adoptées par des laboratoires ou des autorités | Contribuer aux recommandations forensiques | partir de cas // contribuer aux guides officiels // former des praticiens | De bonnes recommandations améliorent les preuves partout | Des recommandations adoptées par des laboratoires ou des autorités',
    ],
  ],

  'Digital forensics standards, methodologies and frameworks': [
    [
      'Can name the main forensic standards and what each covers: ISO/IEC 27037, 27041, 27042, 27043 and lab accreditation (ISO 17025) | Explain forensic standards | say what each covers // say who uses it // keep it short | Standards make forensic work defensible | A short guide to forensic standards',
      'Sait nommer les principales normes forensiques et ce que couvre chacune : ISO/IEC 27037, 27041, 27042, 27043 et accréditation des laboratoires (ISO 17025) | Expliquer les normes forensiques | dire ce que couvre chacune // dire qui l’utilise // faire court | Les normes rendent le travail forensique défendable | Un court guide des normes forensiques',
    ],
    [
      'Can follow a standard in daily work: acquisition or analysis done as ISO/IEC 27037 or 27042 describe | Work to a forensic standard | follow the standard’s steps // keep required records // cite it in the report | Citing the standard shows the method is recognised | Reports citing the standard followed',
      'Sait suivre une norme au quotidien : acquisition ou analyse réalisée comme le décrivent l’ISO/IEC 27037 ou 27042 | Travailler selon une norme forensique | suivre les étapes de la norme // tenir les enregistrements exigés // la citer dans le rapport | Citer la norme montre que la méthode est reconnue | Des rapports citant la norme suivie',
    ],
    [
      'Can use standards in real lab work: methods validated, lab procedures aligned with accreditation requirements | Align lab methods with standards | validate methods // align procedures with accreditation // keep evidence of validation | Courts trust validated methods | Methods validated and documented',
      'Sait mobiliser les normes dans le travail réel du laboratoire : méthodes validées, procédures alignées sur les exigences d’accréditation | Aligner les méthodes du laboratoire sur les normes | valider les méthodes // aligner les procédures sur l’accréditation // garder les preuves de validation | Les tribunaux font confiance aux méthodes validées | Des méthodes validées et documentées',
    ],
    [
      'Can master forensic standards: lab brought to accreditation, standards interpreted for new technologies | Lead a lab to accreditation | map processes to the standard // validate methods // pass the assessment | Accreditation proves a lab’s quality | A lab accredited or audited without major finding',
      'Sait maîtriser les normes forensiques : laboratoire mené à l’accréditation, normes interprétées pour les nouvelles technologies | Mener un laboratoire à l’accréditation | relier les processus à la norme // valider les méthodes // réussir l’évaluation | L’accréditation prouve la qualité d’un laboratoire | Un laboratoire accrédité ou audité sans écart majeur',
    ],
    [
      'Can shape forensic standards: contributions to ISO or national bodies, assessor for lab accreditation | Contribute to forensic standards | join working groups // assess labs // teach the standards | Standards improve with practitioners’ input | Contributions to standards or accreditation work',
      'Sait faire évoluer les normes forensiques : contributions à l’ISO ou aux organismes nationaux, évaluateur pour l’accréditation de laboratoires | Contribuer aux normes forensiques | rejoindre des groupes de travail // évaluer des laboratoires // enseigner les normes | Les normes progressent avec l’apport des praticiens | Des contributions aux normes ou à l’accréditation',
    ],
  ],

  'Ethical cybersecurity organisation requirements': [
    [
      'Can explain the ethical rules of the job: authorisation, confidentiality, proportionality and professional codes named | Explain the ethics of security work | name the main rules // give an example of a breach // name the codes | Security skills can harm without ethics | A short explanation of the rules',
      'Sait expliquer les règles éthiques du métier : autorisation, confidentialité, proportionnalité et codes professionnels nommés | Expliquer l’éthique du travail de sécurité | nommer les règles principales // donner un exemple de manquement // nommer les codes | Les compétences de sécurité peuvent nuire sans éthique | Une courte explication des règles',
    ],
    [
      'Can apply ethical rules in daily work: work within authorisation, data seen kept confidential, doubts raised | Apply ethics in daily work | check authorisation before acting // keep what you see confidential // raise doubts | Trust is lost in a single breach | Work done without ethical breach and doubts raised',
      'Sait appliquer les règles éthiques au quotidien : travail dans le cadre autorisé, données vues gardées confidentielles, doutes signalés | Appliquer l’éthique au quotidien | vérifier l’autorisation avant d’agir // garder confidentiel ce qu’on voit // signaler ses doutes | La confiance se perd en un seul manquement | Un travail sans manquement et des doutes signalés',
    ],
    [
      'Can use ethical knowledge in real decisions: dilemmas handled, monitoring or testing kept proportionate, rules explained to others | Handle ethical dilemmas at work | weigh harm and benefit // seek advice // record the decision | Real dilemmas have no ready answer | Dilemmas handled and documented',
      'Sait mobiliser ses connaissances éthiques dans les décisions réelles : dilemmes traités, surveillance ou tests gardés proportionnés, règles expliquées aux autres | Traiter les dilemmes éthiques au travail | peser tort et bénéfice // demander conseil // consigner la décision | Les vrais dilemmes n’ont pas de réponse toute faite | Des dilemmes traités et documentés',
    ],
    [
      'Can set ethical requirements for an organisation: code of conduct, review of sensitive activities and whistleblowing channels in place | Set ethical requirements for a team | write a code of conduct // review sensitive activities // provide safe reporting | Organisations need rules that protect people and work | A code and review process in use',
      'Sait fixer les exigences éthiques d’une organisation : code de conduite, revue des activités sensibles et dispositif d’alerte en place | Fixer les exigences éthiques d’une équipe | rédiger un code de conduite // revoir les activités sensibles // offrir un signalement sûr | Les organisations ont besoin de règles qui protègent personnes et travail | Un code et un processus de revue en usage',
    ],
    [
      'Can shape professional ethics: codes or guidance written for the profession, ethics taught | Shape the profession’s ethics | contribute to professional codes // teach ethics // discuss hard cases publicly | The profession lives on its ethics | Contributions to codes or ethics teaching',
      'Sait faire évoluer l’éthique professionnelle : codes ou guides rédigés pour la profession, éthique enseignée | Faire évoluer l’éthique de la profession | contribuer aux codes professionnels // enseigner l’éthique // discuter publiquement des cas difficiles | La profession vit de son éthique | Des contributions aux codes ou un enseignement de l’éthique',
    ],
  ],

  'Incident handling communication procedures': [
    [
      'Can explain who must be told what during an incident: internal escalation, management, authorities and people affected | Explain incident communication | list who to inform // say when // say through which channel | Poor communication makes incidents worse | A communication map for incidents',
      'Sait expliquer qui doit être informé de quoi pendant un incident : escalade interne, direction, autorités et personnes concernées | Expliquer la communication en incident | lister qui informer // dire quand // dire par quel canal | Une mauvaise communication aggrave les incidents | Une carte de communication pour les incidents',
    ],
    [
      'Can follow communication procedures on a common incident: updates sent on time, facts only, right audience | Send incident updates by the procedure | send facts, not guesses // keep to the rhythm // use agreed channels | Clear updates keep trust during incidents | Updates sent on time during an incident',
      'Sait suivre les procédures de communication sur un incident courant : points envoyés à temps, faits seulement, bon public | Envoyer les points d’incident selon la procédure | envoyer des faits, pas des suppositions // tenir le rythme // utiliser les canaux convenus | Des points clairs gardent la confiance pendant les incidents | Des points envoyés à temps pendant un incident',
    ],
    [
      'Can use communication knowledge in real incidents: messages for management, regulators and customers drafted, legal deadlines met | Draft incident messages for each audience | adapt to each audience // check with legal // meet notification deadlines | Each audience needs different words | Messages sent within legal deadlines',
      'Sait mobiliser la connaissance de la communication dans des incidents réels : messages pour la direction, les régulateurs et les clients rédigés, délais légaux tenus | Rédiger les messages d’incident pour chaque public | s’adapter à chaque public // vérifier avec le juridique // tenir les délais de notification | Chaque public a besoin de mots différents | Des messages envoyés dans les délais légaux',
    ],
    [
      'Can master crisis communication: media, public and partner communication coordinated under pressure, trust kept | Coordinate crisis communication | prepare holding statements // coordinate with communication teams // stay consistent | In a crisis, what is said shapes the outcome | A crisis communicated without loss of trust',
      'Sait maîtriser la communication de crise : communication média, publique et partenaires coordonnée sous pression, confiance préservée | Coordonner la communication de crise | préparer des messages d’attente // se coordonner avec la communication // rester cohérent | En crise, ce qui est dit oriente l’issue | Une crise communiquée sans perte de confiance',
    ],
    [
      'Can shape incident communication practice: templates or procedures adopted by others, teams trained | Share incident communication practice | publish templates // train teams // share lessons | Good templates save time when it matters | Templates adopted by other organisations',
      'Sait faire évoluer la pratique de communication en incident : modèles ou procédures adoptés par d’autres, équipes formées | Partager la pratique de communication en incident | publier des modèles // former des équipes // partager des enseignements | De bons modèles font gagner du temps quand ça compte | Des modèles adoptés par d’autres organisations',
    ],
  ],

  'Incident handling recommendations and best practices': [
    [
      'Can name the main incident handling practices: preparation, containment first, evidence kept, lessons learned | Explain incident handling practices | say what each practice protects // give an example // keep it short | Good practice limits damage | A short guide to incident practices',
      'Sait nommer les principales pratiques de traitement d’incident : préparation, confinement d’abord, preuves conservées, retour d’expérience | Expliquer les pratiques de traitement d’incident | dire ce que protège chaque pratique // donner un exemple // faire court | Les bonnes pratiques limitent les dégâts | Un court guide des pratiques d’incident',
    ],
    [
      'Can apply best practices on a common incident: containment before cleaning, evidence preserved, steps recorded | Apply best practices in an incident | contain before cleaning // preserve evidence // record each step | Rushing to clean destroys evidence and misses causes | An incident handled by best practice',
      'Sait appliquer les bonnes pratiques sur un incident courant : confinement avant nettoyage, preuves préservées, étapes consignées | Appliquer les bonnes pratiques en incident | confiner avant de nettoyer // préserver les preuves // consigner chaque étape | Se précipiter pour nettoyer détruit les preuves et rate les causes | Un incident traité selon les bonnes pratiques',
    ],
    [
      'Can use best practices in real incidents: practices adapted to the case, lessons turned into improvements | Turn incidents into improvements | run a blameless review // decide improvements // follow them up | Incidents repeat when lessons are not acted on | Improvements made after incidents',
      'Sait mobiliser les bonnes pratiques dans des incidents réels : pratiques adaptées au cas, enseignements transformés en améliorations | Transformer les incidents en améliorations | conduire un retour sans recherche de coupable // décider des améliorations // les suivre | Les incidents se répètent quand on n’agit pas sur les enseignements | Des améliorations réalisées après des incidents',
    ],
    [
      'Can master incident practices: practices for major or unusual incidents known and applied, others coached | Apply practices to major incidents | prepare for major scenarios // coach responders // review after each | Major incidents test practices to the limit | Major incidents handled with practices applied',
      'Sait maîtriser les pratiques d’incident : pratiques pour incidents majeurs ou inhabituels connues et appliquées, autres accompagnés | Appliquer les pratiques aux incidents majeurs | se préparer aux scénarios majeurs // accompagner les intervenants // faire un retour après chaque incident | Les incidents majeurs éprouvent les pratiques à la limite | Des incidents majeurs traités avec les pratiques appliquées',
    ],
    [
      'Can add to incident best practices: guidance or lessons published, adopted by CSIRTs | Publish incident practices | share lessons // contribute to guidance // train responders | Responders learn from each other | Guidance adopted by other CSIRTs',
      'Sait enrichir les bonnes pratiques d’incident : recommandations ou enseignements publiés, adoptés par des CSIRT | Publier des pratiques d’incident | partager des enseignements // contribuer aux guides // former des intervenants | Les intervenants apprennent les uns des autres | Des recommandations adoptées par d’autres CSIRT',
    ],
  ],

  'Incident handling standards, methodologies and frameworks': [
    [
      'Can name the main incident handling frameworks: NIST SP 800-61, ISO/IEC 27035 and SANS phases described | Explain incident handling frameworks | name the phases // say what each framework adds // keep it short | Frameworks give a shared structure to responses | A short comparison of frameworks',
      'Sait nommer les principaux cadres de traitement d’incident : NIST SP 800-61, ISO/IEC 27035 et phases SANS décrits | Expliquer les cadres de traitement d’incident | nommer les phases // dire ce qu’apporte chaque cadre // faire court | Les cadres donnent une structure commune aux réponses | Une courte comparaison des cadres',
    ],
    [
      'Can place their work in a framework: each action of an incident linked to its phase, missing phases noticed | Place incident actions in phases | link actions to phases // notice skipped phases // report them | Skipped phases come back as repeat incidents | An incident reviewed phase by phase',
      'Sait situer son travail dans un cadre : chaque action d’un incident reliée à sa phase, phases manquantes repérées | Situer les actions d’incident dans les phases | relier les actions aux phases // repérer les phases sautées // les signaler | Les phases sautées reviennent en incidents répétés | Un incident revu phase par phase',
    ],
    [
      'Can use frameworks in real work: incident process designed or reviewed against a framework, gaps closed | Review the incident process against a framework | compare phase by phase // close gaps // train the team | A framework shows what a process misses | A process reviewed with gaps closed',
      'Sait mobiliser les cadres dans le travail réel : processus d’incident conçu ou revu au regard d’un cadre, manques comblés | Revoir le processus d’incident au regard d’un cadre | comparer phase par phase // combler les manques // former l’équipe | Un cadre montre ce qui manque à un processus | Un processus revu avec manques comblés',
    ],
    [
      'Can master frameworks: frameworks combined with crisis management and legal obligations, adapted to complex organisations | Fit frameworks to complex organisations | combine with crisis and legal processes // adapt to the organisation // test in exercises | Complex organisations need one coherent process | An integrated process tested in exercises',
      'Sait maîtriser les cadres : cadres combinés à la gestion de crise et aux obligations légales, adaptés aux organisations complexes | Adapter les cadres aux organisations complexes | combiner avec les processus de crise et juridiques // adapter à l’organisation // éprouver en exercice | Une organisation complexe a besoin d’un processus cohérent | Un processus intégré éprouvé en exercice',
    ],
    [
      'Can shape incident frameworks: contributions to standards or national guidance, practitioners trained | Contribute to incident frameworks | bring field cases // contribute to revisions // teach practitioners | Frameworks improve with field experience | Contributions adopted in frameworks or guidance',
      'Sait faire évoluer les cadres d’incident : contributions aux normes ou aux guides nationaux, praticiens formés | Contribuer aux cadres d’incident | apporter des cas de terrain // contribuer aux révisions // former des praticiens | Les cadres progressent avec l’expérience de terrain | Des contributions retenues dans des cadres ou guides',
    ],
  ],

  'Incident handling tools': [
    [
      'Can name the main incident tools and what each does: EDR, SIEM, forensic and ticketing tools, with an example | Explain incident tools | say what each does // say when it is used // name one example | Knowing the toolbox speeds up response | A sheet of incident tools',
      'Sait nommer les principaux outils d’incident et leur rôle : EDR, SIEM, outils forensiques et de ticketing, avec un exemple | Expliquer les outils d’incident | dire ce que fait chacun // dire quand on s’en sert // donner un exemple | Connaître la boîte à outils accélère la réponse | Une fiche des outils d’incident',
    ],
    [
      'Can use the team’s tools on a common incident: host isolated in the EDR, logs searched in the SIEM, ticket kept | Use incident tools on a case | isolate with the EDR // search the SIEM // keep the ticket current | Tools only help those who know them before the incident | An incident handled with the tools',
      'Sait utiliser les outils de l’équipe sur un incident courant : poste isolé dans l’EDR, journaux cherchés dans le SIEM, ticket tenu | Utiliser les outils d’incident sur un cas | isoler avec l’EDR // chercher dans le SIEM // tenir le ticket à jour | Les outils n’aident que ceux qui les connaissent avant l’incident | Un incident traité avec les outils',
    ],
    [
      'Can use tool knowledge in real work: the right tool chosen per task, tool limits known, results checked | Choose the right tool per task | know each tool’s limits // cross-check results // keep raw output | Over-trusting a tool misses what it cannot see | Results cross-checked across tools',
      'Sait mobiliser la connaissance des outils dans le travail réel : bon outil choisi pour chaque tâche, limites connues, résultats vérifiés | Choisir le bon outil pour chaque tâche | connaître les limites de chaque outil // recouper les résultats // garder la sortie brute | Trop se fier à un outil rate ce qu’il ne voit pas | Des résultats recoupés entre outils',
    ],
    [
      'Can master incident tooling: toolset chosen and integrated, automation built, tools extended for unusual cases | Build an incident toolset | choose and integrate tools // automate repetitive steps // extend for unusual cases | A well-built toolset saves hours in every incident | A toolset integrated and automated',
      'Sait maîtriser l’outillage d’incident : outils choisis et intégrés, automatisations construites, outils étendus pour les cas inhabituels | Construire un outillage d’incident | choisir et intégrer les outils // automatiser les étapes répétitives // étendre pour les cas inhabituels | Un outillage bien construit fait gagner des heures à chaque incident | Un outillage intégré et automatisé',
    ],
    [
      'Can add to incident tooling: open-source tools or playbooks published and used by responders | Publish incident tools | publish tools and playbooks // document them // maintain them | Shared tools help every responder | Tools used by other responders',
      'Sait enrichir l’outillage d’incident : outils open source ou playbooks publiés et utilisés par des intervenants | Publier des outils d’incident | publier outils et playbooks // les documenter // les maintenir | Des outils partagés aident chaque intervenant | Des outils utilisés par d’autres intervenants',
    ],
  ],

  'Information technology (IT) and operational technology (OT) appliances': [
    [
      'Can tell IT and OT apart and name common devices: servers, PLCs, HMIs, SCADA and their roles described | Explain IT and OT devices | name each device // say what it controls // say why OT differs | OT failures can harm people and plants | A short comparison of IT and OT',
      'Sait distinguer IT et OT et nommer les équipements courants : serveurs, automates, IHM, SCADA et leur rôle décrits | Expliquer les équipements IT et OT | nommer chaque équipement // dire ce qu’il pilote // dire pourquoi l’OT diffère | Une défaillance OT peut blesser des personnes et arrêter une usine | Une courte comparaison IT et OT',
    ],
    [
      'Can work safely around OT devices: safety rules respected, no scan without approval, changes coordinated with operators | Work safely near OT systems | ask operators first // never scan without approval // follow safety rules | A scan can stop a production line | Work done on OT without disruption',
      'Sait travailler sans risque autour des équipements OT : règles de sûreté respectées, aucun scan sans accord, changements coordonnés avec les exploitants | Travailler sans risque près des systèmes OT | demander d’abord aux exploitants // ne jamais scanner sans accord // suivre les règles de sûreté | Un scan peut arrêter une ligne de production | Un travail sur l’OT sans perturbation',
    ],
    [
      'Can use IT/OT knowledge in real work: segmentation, remote access and monitoring designed for OT constraints | Secure IT/OT boundaries | segment IT and OT // control remote access // monitor passively | Most OT attacks come through IT | Boundaries designed and accepted by operators',
      'Sait mobiliser ses connaissances IT/OT dans le travail réel : segmentation, accès distants et supervision conçus selon les contraintes de l’OT | Sécuriser les frontières IT/OT | segmenter IT et OT // maîtriser les accès distants // superviser de façon passive | La plupart des attaques OT passent par l’IT | Des frontières conçues et acceptées par les exploitants',
    ],
    [
      'Can master OT security: IEC 62443 applied, legacy devices protected, incidents on OT handled with safety teams | Apply IEC 62443 to an OT site | define zones and conduits // protect legacy devices // plan incidents with safety teams | OT security must respect safety and availability | An OT site secured following IEC 62443',
      'Sait maîtriser la sécurité OT : IEC 62443 appliquée, équipements anciens protégés, incidents OT traités avec les équipes sûreté | Appliquer l’IEC 62443 à un site OT | définir zones et conduits // protéger les équipements anciens // préparer les incidents avec la sûreté | La sécurité OT doit respecter sûreté et disponibilité | Un site OT sécurisé selon l’IEC 62443',
    ],
    [
      'Can add to IT/OT knowledge: research, guidance or standards contributions published | Publish OT security knowledge | research devices responsibly // contribute to standards // train engineers | OT knowledge is scarce and precious | Publications or contributions used by others',
      'Sait enrichir la connaissance IT/OT : travaux, guides ou contributions aux normes publiés | Publier des connaissances en sécurité OT | étudier les équipements de façon responsable // contribuer aux normes // former des ingénieurs | La connaissance OT est rare et précieuse | Des publications ou contributions utilisées par d’autres',
    ],
  ],

  'Legacy cybersecurity procedures': [
    [
      'Can find and read the legacy procedures still in force for a system: where they are, what they cover, who owns them | Find legacy procedures for a system | ask the system owner // read what is still applied // note gaps | Old systems often run on undocumented habits | A list of legacy procedures for a system',
      'Sait trouver et lire les procédures anciennes encore en vigueur pour un système : où elles sont, ce qu’elles couvrent, qui les porte | Trouver les procédures anciennes d’un système | demander au propriétaire du système // lire ce qui est encore appliqué // noter les manques | Les vieux systèmes tournent souvent sur des habitudes non écrites | Une liste de procédures anciennes pour un système',
    ],
    [
      'Can apply legacy procedures safely and spot where they no longer fit: risky steps reported, workarounds documented | Apply and question legacy procedures | apply them as written // spot risky steps // document workarounds | Legacy steps may hide current risks | Risky legacy steps reported',
      'Sait appliquer sans risque les procédures anciennes et repérer où elles ne conviennent plus : étapes risquées signalées, contournements documentés | Appliquer et questionner les procédures anciennes | les appliquer telles qu’écrites // repérer les étapes risquées // documenter les contournements | Les étapes anciennes peuvent masquer des risques actuels | Des étapes anciennes risquées signalées',
    ],
    [
      'Can use legacy knowledge in real work: legacy systems protected with compensating measures, procedures modernised step by step | Modernise legacy procedures | keep what still works // add compensating measures // modernise step by step | Breaking legacy systems costs more than protecting them | Legacy procedures modernised without outage',
      'Sait mobiliser la connaissance de l’existant dans le travail réel : systèmes anciens protégés par des mesures compensatoires, procédures modernisées pas à pas | Moderniser les procédures anciennes | garder ce qui fonctionne // ajouter des mesures compensatoires // moderniser pas à pas | Casser un système ancien coûte plus que le protéger | Des procédures anciennes modernisées sans interruption',
    ],
    [
      'Can master legacy environments: migration from legacy procedures planned, risks during transition managed | Plan a migration away from legacy | map dependencies // manage transition risks // keep a rollback | Transitions are when legacy systems are most exposed | A migration completed without major incident',
      'Sait maîtriser les environnements anciens : migration depuis les procédures anciennes planifiée, risques de transition gérés | Planifier une sortie de l’existant | cartographier les dépendances // gérer les risques de transition // garder un retour arrière | Les transitions sont le moment où les systèmes anciens sont le plus exposés | Une migration menée sans incident majeur',
    ],
    [
      'Can add to legacy knowledge: patterns for protecting or migrating legacy systems shared and reused | Share legacy protection patterns | document patterns // share lessons // advise peers | Many organisations face the same legacy problems | Patterns reused by other organisations',
      'Sait enrichir la connaissance de l’existant : modèles pour protéger ou migrer des systèmes anciens partagés et réutilisés | Partager des modèles de protection de l’existant | documenter les modèles // partager les enseignements // conseiller les pairs | De nombreuses organisations font face aux mêmes problèmes d’existant | Des modèles réutilisés par d’autres organisations',
    ],
  ],

  'Legal, regulatory and legislative compliance requirements, recommendations and best practices': [
    [
      'Can explain what compliance means and name its tools: registers, policies, controls, evidence and audits | Explain how compliance works | name the tools // say what each proves // give an example | Compliance is proven, not declared | A short explanation of compliance tools',
      'Sait expliquer ce que signifie la conformité et nommer ses outils : registres, politiques, mesures, preuves et audits | Expliquer le fonctionnement de la conformité | nommer les outils // dire ce que prouve chacun // donner un exemple | La conformité se prouve, elle ne se déclare pas | Une courte explication des outils de conformité',
    ],
    [
      'Can keep compliance evidence for their scope: records kept, controls evidenced, requests answered | Keep compliance evidence | keep records current // link evidence to controls // answer requests on time | Missing evidence counts as non-compliance | Evidence ready for a scope',
      'Sait tenir les preuves de conformité de son périmètre : enregistrements tenus, mesures prouvées, demandes traitées | Tenir les preuves de conformité | tenir les enregistrements à jour // relier les preuves aux mesures // répondre aux demandes à temps | Une preuve manquante vaut non-conformité | Des preuves prêtes pour un périmètre',
    ],
    [
      'Can use compliance knowledge in real work: compliance built into processes, recommendations followed, audits passed | Build compliance into processes | add controls to processes // follow official recommendations // prepare for audits | Built-in compliance costs less than catch-up | Audits passed without major finding',
      'Sait mobiliser la connaissance de la conformité dans le travail réel : conformité intégrée aux processus, recommandations suivies, audits réussis | Intégrer la conformité aux processus | ajouter des mesures aux processus // suivre les recommandations officielles // préparer les audits | Une conformité intégrée coûte moins qu’un rattrapage | Des audits réussis sans écart majeur',
    ],
    [
      'Can master compliance: several regimes managed together, regulator relations handled, compliance turned into trust | Manage several compliance regimes | map regimes together // handle regulator requests // report to the board | Organisations face many regimes at once | Several regimes managed with one evidence base',
      'Sait maîtriser la conformité : plusieurs régimes gérés ensemble, relations avec les régulateurs traitées, conformité transformée en confiance | Gérer plusieurs régimes de conformité | relier les régimes entre eux // traiter les demandes des régulateurs // rendre compte au conseil | Les organisations font face à de nombreux régimes à la fois | Plusieurs régimes gérés avec une base de preuves unique',
    ],
    [
      'Can add to compliance practice: guidance, tools or methods published for a sector | Publish compliance methods | share methods and templates // contribute to sector guidance // train peers | Shared methods lower everyone’s cost | Methods or guidance adopted by a sector',
      'Sait enrichir la pratique de la conformité : guides, outils ou méthodes publiés pour un secteur | Publier des méthodes de conformité | partager méthodes et modèles // contribuer aux guides sectoriels // former des pairs | Des méthodes partagées réduisent le coût pour tous | Des méthodes ou guides adoptés par un secteur',
    ],
  ],

  'Legal, regulatory and legislative requirements on releasing or using cybersecurity related technologies':
    [
      [
        'Can name the rules on security technologies: dual-use export control, encryption rules, offensive tools and their legal limits | Explain rules on security technologies | name export and encryption rules // explain limits on offensive tools // give examples | Some security tools are regulated goods | A short summary of the rules',
        'Sait nommer les règles sur les technologies de sécurité : contrôle des biens à double usage, règles sur le chiffrement, outils offensifs et leurs limites légales | Expliquer les règles sur les technologies de sécurité | nommer les règles d’export et de chiffrement // expliquer les limites des outils offensifs // donner des exemples | Certains outils de sécurité sont des biens réglementés | Une courte synthèse des règles',
      ],
      [
        'Can check whether a tool or release is allowed: licence, export rules and use limits verified before use or sharing | Check a tool’s legal status | check licence and export rules // check use limits // ask legal when unsure | Using or sharing a tool illegally exposes the organisation | A tool checked before use',
        'Sait vérifier si un outil ou une diffusion est autorisé : licence, règles d’export et limites d’usage vérifiées avant usage ou partage | Vérifier le statut juridique d’un outil | vérifier licence et règles d’export // vérifier les limites d’usage // demander au juridique en cas de doute | Utiliser ou partager un outil illégalement expose l’organisation | Un outil vérifié avant usage',
      ],
      [
        'Can use these rules in real work: product releases, research publications or tool sharing done within the law | Release or share technology within the law | check export classification // follow disclosure rules // document decisions | Releases cross borders instantly | Releases done with legal checks documented',
        'Sait mobiliser ces règles dans le travail réel : sorties de produits, publications de recherche ou partage d’outils réalisés dans le respect du droit | Diffuser ou partager une technologie dans le respect du droit | vérifier la classification à l’export // suivre les règles de divulgation // documenter les décisions | Une diffusion franchit les frontières instantanément | Des diffusions réalisées avec vérifications juridiques documentées',
      ],
      [
        'Can master these rules in hard cases: export licences obtained, grey zones of offensive research handled with counsel | Handle export and dual-use cases | prepare licence requests // work with counsel // keep records | Getting it wrong can mean sanctions | Licences obtained or cases settled with counsel',
        'Sait maîtriser ces règles dans les cas difficiles : licences d’export obtenues, zones grises de la recherche offensive traitées avec les juristes | Traiter les cas d’export et de double usage | préparer les demandes de licence // travailler avec les juristes // conserver les traces | Se tromper peut valoir des sanctions | Des licences obtenues ou des cas réglés avec les juristes',
      ],
      [
        'Can add to knowledge of these rules: analyses published, consultations answered, peers advised | Share analyses of technology rules | publish practical analyses // answer consultations // advise peers | Clear analyses help researchers and vendors stay legal | Analyses cited by peers or authorities',
        'Sait enrichir la connaissance de ces règles : analyses publiées, consultations traitées, pairs conseillés | Partager des analyses des règles sur les technologies | publier des analyses pratiques // répondre aux consultations // conseiller les pairs | Des analyses claires aident chercheurs et éditeurs à rester dans la légalité | Des analyses citées par des pairs ou des autorités',
      ],
    ],

  'Malware analysis tools': [
    [
      'Can name the main malware analysis tools and what each does: sandbox, disassembler, debugger and YARA, with examples | Explain malware analysis tools | say what each reveals // say static or dynamic // name one example | Each tool shows a different side of a sample | A sheet of analysis tools',
      'Sait nommer les principaux outils d’analyse de maliciels et leur rôle : bac à sable, désassembleur, débogueur et YARA, avec des exemples | Expliquer les outils d’analyse de maliciels | dire ce que révèle chacun // dire s’il est statique ou dynamique // donner un exemple | Chaque outil montre une facette d’un échantillon | Une fiche des outils d’analyse',
    ],
    [
      'Can use basic tools on a known sample in an isolated lab: sandbox report read, strings and indicators extracted | Run basic analysis on a sample | work in an isolated lab // run a sandbox // extract indicators | Isolation protects the network from the sample | Indicators extracted from a sample',
      'Sait utiliser les outils de base sur un échantillon connu dans un labo isolé : rapport de bac à sable lu, chaînes et indicateurs extraits | Mener une analyse de base sur un échantillon | travailler dans un labo isolé // lancer un bac à sable // extraire les indicateurs | L’isolement protège le réseau de l’échantillon | Des indicateurs extraits d’un échantillon',
    ],
    [
      'Can use tool knowledge in real cases: tools combined to understand behaviour, detections written from results | Combine tools to analyse a sample | combine static and dynamic // confirm behaviour // write detections | Detections built from analysis catch variants | Detections written from an analysis',
      'Sait mobiliser la connaissance des outils dans des cas réels : outils combinés pour comprendre le comportement, détections écrites à partir des résultats | Combiner les outils pour analyser un échantillon | combiner statique et dynamique // confirmer le comportement // écrire des détections | Des détections issues de l’analyse attrapent les variantes | Des détections écrites à partir d’une analyse',
    ],
    [
      'Can master analysis tools: evasive or packed samples handled, tools scripted or extended | Analyse evasive samples | defeat anti-analysis tricks // script the tools // document techniques | Advanced malware hides from standard tools | Evasive samples analysed with extended tools',
      'Sait maîtriser les outils d’analyse : échantillons évasifs ou compressés traités, outils scriptés ou étendus | Analyser des échantillons évasifs | déjouer les techniques anti-analyse // scripter les outils // documenter les techniques | Les maliciels avancés se cachent des outils standards | Des échantillons évasifs analysés avec des outils étendus',
    ],
    [
      'Can add to analysis tooling: plugins, rules or tools published and used by analysts | Publish analysis tools | publish plugins and rules // document them // maintain them | Shared tools speed up every analyst | Tools used by other analysts',
      'Sait enrichir l’outillage d’analyse : extensions, règles ou outils publiés et utilisés par des analystes | Publier des outils d’analyse | publier extensions et règles // les documenter // les maintenir | Des outils partagés accélèrent chaque analyste | Des outils utilisés par d’autres analystes',
    ],
  ],

  'Management practices': [
    [
      'Can explain basic management practices: objectives, planning, delegation, follow-up and feedback described | Explain basic management practices | name each practice // give an example // say why it matters | Security teams need management as much as technique | A short description of practices',
      'Sait expliquer les pratiques de management de base : objectifs, planification, délégation, suivi et retour décrits | Expliquer les pratiques de management de base | nommer chaque pratique // donner un exemple // dire pourquoi elle compte | Les équipes sécurité ont autant besoin de management que de technique | Une courte description des pratiques',
    ],
    [
      'Can apply management practices on a small scope: tasks planned, delegated and followed up, feedback given | Manage a small piece of work | set clear objectives // delegate with context // follow up and give feedback | Small scopes are where managers learn | A small piece of work delivered with a team',
      'Sait appliquer les pratiques de management sur un petit périmètre : tâches planifiées, déléguées et suivies, retours donnés | Piloter un petit travail | fixer des objectifs clairs // déléguer avec le contexte // suivre et faire des retours | Les petits périmètres sont l’école des managers | Un petit travail livré avec une équipe',
    ],
    [
      'Can use management knowledge in real work: team led, priorities set, people developed, results reported | Lead a security team | set priorities from risks // develop each person // report results | People and priorities make a team effective | A team delivering with people developing',
      'Sait mobiliser ses connaissances en management dans le travail réel : équipe conduite, priorités fixées, personnes développées, résultats présentés | Conduire une équipe sécurité | fixer les priorités à partir des risques // développer chaque personne // rendre compte des résultats | Les personnes et les priorités rendent une équipe efficace | Une équipe qui livre et dont les membres progressent',
    ],
    [
      'Can master management: change led, managers developed, practices adapted to crises and growth | Lead managers through change | develop managers // lead change openly // adapt practices to context | Managing managers multiplies impact | Change led with managers developed',
      'Sait maîtriser le management : changement conduit, managers développés, pratiques adaptées aux crises et à la croissance | Conduire des managers à travers le changement | développer des managers // conduire le changement ouvertement // adapter les pratiques au contexte | Manager des managers démultiplie l’effet | Un changement conduit avec des managers développés',
    ],
    [
      'Can shape management practice in security: methods shared, leaders mentored, writing or teaching on management | Share management practice | mentor leaders // write or teach // share failures too | Good management spreads through people | Leaders mentored or methods shared',
      'Sait faire évoluer la pratique du management en sécurité : méthodes partagées, dirigeants accompagnés, écrits ou enseignement sur le management | Partager la pratique du management | accompagner des dirigeants // écrire ou enseigner // partager aussi les échecs | Le bon management se diffuse par les personnes | Des dirigeants accompagnés ou des méthodes partagées',
    ],
  ],
};
