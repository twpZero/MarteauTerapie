import type { GuideRow } from '.';

/**
 * ECSF knowledge items 1 to 22. Knowledge also shows in the job: first explained with
 * notes, then used on common cases, then relied on in real decisions, then extended.
 */
export const KNOWLEDGE_1: Record<string, GuideRow[]> = {
  'Advanced and persistent cyber threats (APT)': [
    [
      'Can explain what an APT is with a known case: long-term goal, stealth, stages of the attack named | Explain an APT campaign from a public report | name the stages of the attack // say what the attacker wanted // separate facts from guesses | APTs differ from opportunistic attacks in patience and aim | A short explanation of a known campaign',
      'Sait expliquer ce qu’est une APT à partir d’un cas connu : objectif de long terme, discrétion, étapes de l’attaque nommées | Expliquer une campagne APT à partir d’un rapport public | nommer les étapes de l’attaque // dire ce que voulait l’attaquant // séparer faits et suppositions | Les APT se distinguent des attaques opportunistes par leur patience et leur but | Une courte explication d’une campagne connue',
    ],
    [
      'Can tell whether an APT report concerns the organisation: sector, region and techniques compared with its own exposure | Assess whether an APT is relevant to us | compare targets with our sector // check techniques against our defences // say what to watch | Not every APT is a threat to every organisation | A relevance note shared with the team',
      'Sait dire si un rapport sur une APT concerne l’organisation : secteur, région et techniques comparés à sa propre exposition | Évaluer si une APT nous concerne | comparer les cibles à notre secteur // confronter les techniques à nos défenses // dire quoi surveiller | Toutes les APT ne menacent pas toutes les organisations | Une note de pertinence partagée avec l’équipe',
    ],
    [
      'Can use APT knowledge in real work: hunts, detections or exercises built on the techniques of relevant groups | Turn APT knowledge into defence | pick the groups relevant to us // map their techniques to detections // test them in an exercise | Knowledge of APTs matters when it changes defences | Detections or exercises based on APT techniques',
      'Sait mobiliser la connaissance des APT dans le travail réel : chasses, détections ou exercices fondés sur les techniques des groupes pertinents | Transformer la connaissance des APT en défense | choisir les groupes qui nous concernent // relier leurs techniques aux détections // les éprouver en exercice | La connaissance des APT compte quand elle change les défenses | Des détections ou exercices fondés sur des techniques d’APT',
    ],
    [
      'Can reason about APTs in hard cases: an intrusion assessed as APT or not, evidence weighed, leaders advised on what it means | Assess whether an intrusion is an APT | weigh the evidence for each hypothesis // state confidence // explain consequences to leaders | Calling an APT too soon or too late misleads decisions | An assessment that held and guided the response',
      'Sait raisonner sur les APT dans les cas difficiles : intrusion qualifiée ou non d’APT, éléments pesés, direction conseillée sur ce que cela implique | Évaluer si une intrusion relève d’une APT | peser les éléments de chaque hypothèse // indiquer la confiance // expliquer les conséquences à la direction | Conclure à une APT trop tôt ou trop tard fausse les décisions | Une évaluation qui a tenu et guidé la réponse',
    ],
    [
      'Can add to what the community knows about APTs: research or tracking published, cited by peers, analysts trained | Publish research on APT groups | publish evidence and confidence // share indicators responsibly // train analysts | Shared knowledge of APTs protects many targets | Research cited by peers or vendors',
      'Sait enrichir ce que la communauté sait des APT : travaux ou suivis publiés, cités par les pairs, analystes formés | Publier des travaux sur des groupes APT | publier preuves et niveau de confiance // partager les indicateurs de façon responsable // former des analystes | Une connaissance partagée des APT protège de nombreuses cibles | Des travaux cités par des pairs ou des éditeurs',
    ],
  ],

  'Auditing standards, methodologies and frameworks': [
    [
      'Can name the main audit references and what each is for: ISO 19011, ISO 27007, ISAE 3402 or COBIT explained in a few words | Explain the main audit references | say what each covers // say who uses it // keep to one line each | Auditors must know which reference fits which audit | A short comparison of audit references',
      'Sait nommer les principaux référentiels d’audit et leur usage : ISO 19011, ISO 27007, ISAE 3402 ou COBIT expliqués en quelques mots | Expliquer les principaux référentiels d’audit | dire ce que couvre chacun // dire qui l’utilise // une ligne par référentiel | L’auditeur doit savoir quel référentiel convient à quel audit | Une courte comparaison des référentiels d’audit',
    ],
    [
      'Can follow a reference in a common audit: steps, evidence rules and report format applied as the standard says | Apply an audit reference to an audit | follow its steps // apply its evidence rules // use its report structure | Following the reference makes findings credible | Audit papers that follow the reference',
      'Sait suivre un référentiel lors d’un audit courant : étapes, règles de preuve et format de rapport appliqués comme le prévoit la norme | Appliquer un référentiel à un audit | suivre ses étapes // appliquer ses règles de preuve // reprendre sa structure de rapport | Suivre le référentiel rend les constats crédibles | Des papiers d’audit conformes au référentiel',
    ],
    [
      'Can choose and justify the reference for each engagement: scope and client needs matched, method explained to the auditee | Choose the right reference for an engagement | start from the client’s need // explain the choice // stick to it through the audit | The wrong reference gives the wrong assurance | Engagement letters with a justified reference',
      'Sait choisir et justifier le référentiel de chaque mission : périmètre et besoins du client rapprochés, méthode expliquée à l’audité | Choisir le bon référentiel pour une mission | partir du besoin du client // expliquer le choix // s’y tenir tout au long de l’audit | Le mauvais référentiel donne une fausse assurance | Des lettres de mission avec un référentiel justifié',
    ],
    [
      'Can combine and interpret references in complex audits: overlaps reconciled, unclear clauses interpreted, interpretations defended | Interpret references in complex audits | compare clauses across references // record interpretations // defend them with reasons | Real audits hit grey zones the texts do not settle | Interpretations accepted by reviewers or certification bodies',
      'Sait combiner et interpréter les référentiels dans des audits complexes : recoupements conciliés, clauses floues interprétées, interprétations défendues | Interpréter les référentiels dans des audits complexes | comparer les clauses entre référentiels // consigner les interprétations // les défendre par des raisons | Les audits réels butent sur des zones grises que les textes ne tranchent pas | Des interprétations acceptées par des relecteurs ou des organismes de certification',
    ],
    [
      'Can shape audit references: contributions to standards or guidance, methods taught to auditors | Contribute to audit standards | bring field cases // comment on drafts // teach the references | References improve when practitioners shape them | Contributions adopted in a standard or guidance',
      'Sait faire évoluer les référentiels d’audit : contributions aux normes ou aux guides, méthodes enseignées aux auditeurs | Contribuer aux normes d’audit | apporter des cas de terrain // commenter les projets // enseigner les référentiels | Les référentiels progressent quand des praticiens les façonnent | Des contributions retenues dans une norme ou un guide',
    ],
  ],

  'Auditing-related certification': [
    [
      'Can list the main auditor certifications and what each proves: CISA, ISO 27001 Lead Auditor or similar, with their requirements | Compare auditor certifications | note what each proves // note prerequisites and renewal // say which suits which job | Certifications are how clients judge auditors | A comparison of auditor certifications',
      'Sait lister les principales certifications d’auditeur et ce que chacune prouve : CISA, ISO 27001 Lead Auditor ou équivalent, avec leurs exigences | Comparer les certifications d’auditeur | noter ce que chacune prouve // noter prérequis et renouvellement // dire laquelle convient à quel métier | Les certifications servent aux clients à juger les auditeurs | Une comparaison des certifications d’auditeur',
    ],
    [
      'Can prepare a certification path for themselves or a colleague: syllabus, experience needed and plan to get it | Plan a certification path | read the official syllabus // check experience requirements // plan study and practice | A plan turns an intention into a certificate | A certification plan with dates',
      'Sait préparer un parcours de certification pour soi ou un collègue : programme, expérience requise et plan pour l’obtenir | Planifier un parcours de certification | lire le programme officiel // vérifier l’expérience exigée // planifier étude et pratique | Un plan transforme une intention en certificat | Un plan de certification daté',
    ],
    [
      'Can use certification rules in real work: audits run within the certification’s code of ethics and standards, continuing education kept | Work within a certification’s rules | follow its code of ethics // apply its standards // log continuing education | Certified auditors answer for how they work | Continuing education kept and no ethics breach',
      'Sait appliquer les règles de sa certification dans le travail réel : audits menés selon le code de déontologie et les normes de la certification, formation continue tenue | Travailler selon les règles d’une certification | suivre son code de déontologie // appliquer ses normes // consigner la formation continue | Un auditeur certifié répond de sa façon de travailler | Une formation continue tenue sans manquement déontologique',
    ],
    [
      'Can advise on certification schemes: which certifications a team or client needs, scheme rules explained, teams brought to certification | Advise on auditor certification | match certifications to roles // explain scheme rules // coach candidates | Teams need the right mix of certifications | A team brought to the certifications it needed',
      'Sait conseiller sur les dispositifs de certification : certifications nécessaires à une équipe ou un client, règles des dispositifs expliquées, équipes menées à la certification | Conseiller sur la certification des auditeurs | relier certifications et rôles // expliquer les règles des dispositifs // accompagner les candidats | Une équipe a besoin du bon panachage de certifications | Une équipe menée aux certifications dont elle avait besoin',
    ],
    [
      'Can shape certification schemes: exam items or syllabi written, examiner for a certification body | Contribute to auditor certification | write exam items to the rules // align syllabi with the job // examine candidates | Certifications are worth what their design is worth | Contributions to a certification body’s exams or syllabi',
      'Sait faire évoluer les dispositifs de certification : questions d’examen ou programmes rédigés, examinateur pour un organisme certificateur | Contribuer à la certification des auditeurs | rédiger des questions selon les règles // aligner les programmes sur le métier // examiner des candidats | Une certification vaut ce que vaut sa conception | Des contributions aux examens ou programmes d’un organisme certificateur',
    ],
  ],

  'Computer networks security': [
    [
      'Can explain how common network protections work: firewall, VLAN, VPN and TLS explained with a simple diagram | Explain basic network protections | draw where each sits // say what it blocks // say what it does not | Knowing limits matters as much as knowing features | A diagram explaining each protection',
      'Sait expliquer le fonctionnement des protections réseau courantes : pare-feu, VLAN, VPN et TLS expliqués avec un schéma simple | Expliquer les protections réseau de base | dessiner où se place chacune // dire ce qu’elle bloque // dire ce qu’elle ne bloque pas | Connaître les limites compte autant que connaître les fonctions | Un schéma expliquant chaque protection',
    ],
    [
      'Can read a network design and spot common weaknesses: flat networks, open management ports, unencrypted flows | Spot weaknesses in a network design | follow flows between zones // look for admin access paths // note unencrypted flows | Most network weaknesses are design choices | A list of weaknesses in a design',
      'Sait lire une conception réseau et y repérer les faiblesses courantes : réseau à plat, ports d’administration ouverts, flux non chiffrés | Repérer les faiblesses d’une conception réseau | suivre les flux entre zones // chercher les chemins d’administration // noter les flux non chiffrés | La plupart des faiblesses réseau sont des choix de conception | Une liste de faiblesses d’une conception',
    ],
    [
      'Can apply network security knowledge to real systems: segmentation and filtering decided, choices explained to network teams | Decide network protections for a system | segment by sensitivity // filter by need // explain choices to network teams | Network teams apply what they understand | Network changes agreed with the network team',
      'Sait appliquer ses connaissances en sécurité réseau à des systèmes réels : segmentation et filtrage décidés, choix expliqués aux équipes réseau | Décider des protections réseau d’un système | segmenter selon la sensibilité // filtrer selon le besoin // expliquer les choix aux équipes réseau | Les équipes réseau appliquent ce qu’elles comprennent | Des changements réseau convenus avec l’équipe réseau',
    ],
    [
      'Can master advanced network security: zero trust, SD-WAN or industrial networks reasoned about, subtle attacks understood, others taught | Reason about advanced network security | understand protocols deeply // anticipate attacks on new designs // teach colleagues | New network models change where protection belongs | Designs or reviews others rely on',
      'Sait maîtriser la sécurité réseau avancée : zero trust, SD-WAN ou réseaux industriels raisonnés, attaques subtiles comprises, autres formés | Raisonner sur la sécurité réseau avancée | comprendre les protocoles en profondeur // anticiper les attaques sur les nouvelles conceptions // former ses collègues | Les nouveaux modèles réseau déplacent l’endroit où protéger | Des conceptions ou revues sur lesquelles d’autres s’appuient',
    ],
    [
      'Can add to network security knowledge: research, protocol analyses or guidance published and used | Publish network security knowledge | research protocols and attacks // publish guidance // contribute to standards | Network knowledge ages fast and must be renewed | Publications or guidance used by others',
      'Sait enrichir la connaissance en sécurité réseau : travaux, analyses de protocoles ou guides publiés et utilisés | Publier des connaissances en sécurité réseau | étudier protocoles et attaques // publier des guides // contribuer aux normes | La connaissance réseau vieillit vite et doit être renouvelée | Des publications ou guides utilisés par d’autres',
    ],
  ],

  'Computer programming': [
    [
      'Can read a short program and explain what it does: variables, conditions, loops and functions followed line by line | Explain what a short program does | follow it line by line // note inputs and outputs // run it to check | Reading code comes before writing or reviewing it | A program explained and checked by running it',
      'Sait lire un court programme et expliquer ce qu’il fait : variables, conditions, boucles et fonctions suivies ligne à ligne | Expliquer ce que fait un court programme | le suivre ligne à ligne // noter entrées et sorties // l’exécuter pour vérifier | Lire du code précède l’écrire ou le relire | Un programme expliqué et vérifié par exécution',
    ],
    [
      'Can use programming knowledge to understand code met at work: scripts, tools or exploits read and adapted | Read and adapt code met at work | find where it reads input // change one thing at a time // test after each change | Security work constantly meets code to understand | A script or tool adapted and working',
      'Sait mobiliser ses connaissances en programmation pour comprendre le code rencontré au travail : scripts, outils ou exploits lus et adaptés | Lire et adapter le code rencontré au travail | trouver où il lit ses entrées // changer une chose à la fois // tester après chaque changement | Le travail de sécurité rencontre sans cesse du code à comprendre | Un script ou outil adapté et fonctionnel',
    ],
    [
      'Can reason about programs in real work: data structures, errors and performance understood, code discussed with developers | Discuss code with developers | understand the design // spot risky constructs // speak in their terms | Security advice lands when it speaks the developers’ language | Code discussions that led to changes',
      'Sait raisonner sur des programmes dans le travail réel : structures de données, erreurs et performances comprises, code discuté avec les développeurs | Discuter du code avec les développeurs | comprendre la conception // repérer les constructions à risque // parler leur langage | Un conseil de sécurité porte quand il parle le langage des développeurs | Des échanges sur le code qui ont conduit à des changements',
    ],
    [
      'Can master several languages and paradigms: memory management, concurrency and language pitfalls understood, others coached | Master language-level pitfalls | know each language’s traps // understand memory and concurrency // coach others | Many flaws come from language pitfalls | Reviews or coaching on language pitfalls',
      'Sait maîtriser plusieurs langages et paradigmes : gestion mémoire, concurrence et pièges des langages compris, autres accompagnés | Maîtriser les pièges propres aux langages | connaître les pièges de chaque langage // comprendre mémoire et concurrence // accompagner les autres | De nombreuses failles viennent des pièges des langages | Des revues ou un accompagnement sur les pièges des langages',
    ],
    [
      'Can add to programming knowledge: libraries, language tools or teaching material others use | Share programming knowledge | publish libraries or tools // write teaching material // review others’ code | Shared knowledge raises the level of many programmers | Material or tools used by others',
      'Sait enrichir la connaissance en programmation : bibliothèques, outils de langage ou supports d’enseignement utilisés par d’autres | Partager ses connaissances en programmation | publier bibliothèques ou outils // écrire des supports d’enseignement // relire le code des autres | Un savoir partagé élève le niveau de nombreux programmeurs | Des supports ou outils utilisés par d’autres',
    ],
  ],

  'Computer Security Incident Response Teams (CSIRTs) operation': [
    [
      'Can explain what a CSIRT does and how it is organised: services, roles, escalation and national CSIRT network named | Explain how a CSIRT works | list its services // name its roles // name its partners | Knowing who does what speeds up any incident | A short description of a CSIRT’s organisation',
      'Sait expliquer ce que fait un CSIRT et comment il s’organise : services, rôles, escalade et réseau des CSIRT nationaux nommés | Expliquer le fonctionnement d’un CSIRT | lister ses services // nommer ses rôles // nommer ses partenaires | Savoir qui fait quoi accélère tout incident | Une courte description de l’organisation d’un CSIRT',
    ],
    [
      'Can work within a CSIRT’s processes: tickets, shifts, escalation and information sharing rules followed | Work within CSIRT processes | follow ticket and shift rules // escalate as defined // respect sharing levels (TLP) | Processes let a team respond as one | Tickets handled within the CSIRT’s rules',
      'Sait travailler dans les processus d’un CSIRT : tickets, astreintes, escalade et règles de partage d’information respectés | Travailler dans les processus d’un CSIRT | suivre les règles de tickets et d’astreinte // escalader comme prévu // respecter les niveaux de partage (TLP) | Les processus permettent à une équipe de répondre d’une seule voix | Des tickets traités selon les règles du CSIRT',
    ],
    [
      'Can use CSIRT knowledge to improve operations: services, SLAs or cooperation with other CSIRTs organised for real needs | Improve how a CSIRT operates | review services against needs // set service levels // build links with other CSIRTs | A CSIRT is judged on its service | Service levels met or cooperation in place',
      'Sait mobiliser sa connaissance des CSIRT pour améliorer le fonctionnement : services, engagements ou coopération avec d’autres CSIRT organisés selon les besoins réels | Améliorer le fonctionnement d’un CSIRT | revoir les services au regard des besoins // fixer des niveaux de service // nouer des liens avec d’autres CSIRT | Un CSIRT est jugé sur son service | Des niveaux de service tenus ou une coopération en place',
    ],
    [
      'Can set up or reshape a CSIRT: mandate, services and staffing designed with frameworks like FIRST CSIRT Services or SIM3, maturity raised | Set up or reshape a CSIRT | define mandate and constituency // use FIRST or SIM3 references // measure maturity | A clear mandate avoids gaps and conflicts | A CSIRT set up or assessed with a higher maturity',
      'Sait créer ou réorganiser un CSIRT : mandat, services et effectifs conçus avec des référentiels comme FIRST CSIRT Services ou SIM3, maturité relevée | Créer ou réorganiser un CSIRT | définir mandat et périmètre // s’appuyer sur FIRST ou SIM3 // mesurer la maturité | Un mandat clair évite trous et conflits | Un CSIRT créé ou évalué avec une maturité supérieure',
    ],
    [
      'Can shape how CSIRTs operate: contributions to FIRST, ENISA or national guidance, CSIRT leaders mentored | Contribute to CSIRT practice | take part in CSIRT networks // contribute to guidance // mentor team leaders | CSIRTs grow stronger by learning from each other | Contributions to CSIRT guidance or networks',
      'Sait faire évoluer le fonctionnement des CSIRT : contributions à FIRST, à l’ENISA ou aux guides nationaux, responsables de CSIRT accompagnés | Contribuer à la pratique des CSIRT | participer aux réseaux de CSIRT // contribuer aux guides // accompagner des responsables d’équipe | Les CSIRT se renforcent en apprenant les uns des autres | Des contributions aux guides ou réseaux de CSIRT',
    ],
  ],

  'Computer systems vulnerabilities': [
    [
      'Can explain common vulnerability types with examples: buffer overflow, injection, misconfiguration and weak authentication described | Explain common vulnerability types | give one example each // say what an attacker gains // say how it is fixed | Recognising types speeds up every analysis | A sheet of vulnerability types with examples',
      'Sait expliquer les types de vulnérabilités courants avec des exemples : débordement de tampon, injection, mauvaise configuration et authentification faible décrits | Expliquer les types de vulnérabilités courants | un exemple par type // dire ce que gagne l’attaquant // dire comment on corrige | Reconnaître les types accélère chaque analyse | Une fiche des types de vulnérabilités avec exemples',
    ],
    [
      'Can read a vulnerability advisory and judge it for the organisation: CVE, CVSS and affected versions checked against the estate | Assess an advisory for our systems | check affected versions // read the attack conditions // set a patch priority | Scores alone do not say what matters here | An advisory assessed with a priority',
      'Sait lire un avis de vulnérabilité et l’évaluer pour l’organisation : CVE, CVSS et versions concernées confrontés au parc | Évaluer un avis pour nos systèmes | vérifier les versions concernées // lire les conditions d’attaque // fixer une priorité de correction | Un score seul ne dit pas ce qui compte ici | Un avis évalué avec une priorité',
    ],
    [
      'Can use vulnerability knowledge to steer real work: patching prioritised by exploitability and exposure, compensating measures chosen | Prioritise vulnerabilities by real risk | use exploitation data such as KEV or EPSS // weigh exposure // choose compensating measures | Teams cannot patch everything at once | A patch plan prioritised by risk',
      'Sait mobiliser sa connaissance des vulnérabilités pour orienter le travail réel : correctifs priorisés selon l’exploitabilité et l’exposition, mesures compensatoires choisies | Prioriser les vulnérabilités selon le risque réel | utiliser des données d’exploitation comme KEV ou EPSS // pondérer l’exposition // choisir des mesures compensatoires | Les équipes ne peuvent pas tout corriger à la fois | Un plan de correction priorisé par le risque',
    ],
    [
      'Can understand vulnerabilities deeply: root causes, exploitation conditions and variants reasoned about, unclear advisories clarified for others | Analyse a vulnerability in depth | find the root cause // think about variants // explain it to others | Understanding root causes finds the next flaws too | Analyses that clarified advisories for others',
      'Sait comprendre les vulnérabilités en profondeur : causes racines, conditions d’exploitation et variantes raisonnées, avis flous clarifiés pour les autres | Analyser une vulnérabilité en profondeur | trouver la cause racine // penser aux variantes // l’expliquer aux autres | Comprendre les causes racines trouve aussi les failles suivantes | Des analyses qui ont clarifié des avis pour d’autres',
    ],
    [
      'Can add to vulnerability knowledge: vulnerabilities found and disclosed, classifications or analyses published | Contribute to vulnerability knowledge | disclose responsibly // publish analyses // contribute to classifications | Shared knowledge of vulnerabilities protects many systems | Credited vulnerabilities or published analyses',
      'Sait enrichir la connaissance des vulnérabilités : vulnérabilités trouvées et divulguées, classifications ou analyses publiées | Contribuer à la connaissance des vulnérabilités | divulguer de façon responsable // publier des analyses // contribuer aux classifications | Une connaissance partagée des vulnérabilités protège de nombreux systèmes | Des vulnérabilités créditées ou des analyses publiées',
    ],
  ],

  'Conformity assessment standards, methodologies and frameworks': [
    [
      'Can explain what conformity assessment is: certification, accreditation, ISO/IEC 17000 family and roles of bodies described | Explain how conformity assessment works | distinguish certification and accreditation // name the bodies // say what a certificate proves | Clients rely on certificates without knowing what they prove | A short explanation of the scheme',
      'Sait expliquer ce qu’est l’évaluation de la conformité : certification, accréditation, famille ISO/IEC 17000 et rôles des organismes décrits | Expliquer le fonctionnement de l’évaluation de la conformité | distinguer certification et accréditation // nommer les organismes // dire ce que prouve un certificat | Les clients se fient aux certificats sans savoir ce qu’ils prouvent | Une courte explication du dispositif',
    ],
    [
      'Can check a supplier’s certificate: scope, validity, issuing body and accreditation verified | Check a supplier’s certificate | read the scope carefully // check validity and body // check the accreditation | A certificate outside the needed scope proves nothing | A certificate check recorded for a supplier',
      'Sait vérifier le certificat d’un fournisseur : périmètre, validité, organisme émetteur et accréditation contrôlés | Vérifier le certificat d’un fournisseur | lire attentivement le périmètre // vérifier validité et organisme // vérifier l’accréditation | Un certificat hors du périmètre utile ne prouve rien | Une vérification de certificat consignée pour un fournisseur',
    ],
    [
      'Can use conformity schemes in real work: products or services prepared for assessment such as Common Criteria, CSPN or EUCC | Prepare for a conformity assessment | choose the right scheme // prepare the evidence // follow the evaluation | Certification opens markets and reassures buyers | A product or service assessed under a scheme',
      'Sait mobiliser les dispositifs de conformité dans le travail réel : produits ou services préparés à une évaluation comme les Critères communs, la CSPN ou EUCC | Préparer une évaluation de conformité | choisir le bon dispositif // préparer les preuves // suivre l’évaluation | La certification ouvre des marchés et rassure les acheteurs | Un produit ou service évalué selon un dispositif',
    ],
    [
      'Can master conformity schemes: several schemes compared, the EU Cybersecurity Act schemes understood, organisations advised | Advise on conformity schemes | compare schemes and costs // follow the EU schemes // advise on strategy | Choosing a scheme is a business decision | Advice that shaped a certification strategy',
      'Sait maîtriser les dispositifs de conformité : plusieurs dispositifs comparés, schémas du Cybersecurity Act européen compris, organisations conseillées | Conseiller sur les dispositifs de conformité | comparer dispositifs et coûts // suivre les schémas européens // conseiller sur la stratégie | Choisir un dispositif est une décision métier | Un conseil qui a orienté une stratégie de certification',
    ],
    [
      'Can shape conformity assessment: contributions to schemes, evaluation methods or standards bodies | Contribute to conformity schemes | bring field cases // comment on schemes // teach evaluators | Schemes improve when practitioners shape them | Contributions adopted in schemes or methods',
      'Sait faire évoluer l’évaluation de la conformité : contributions aux dispositifs, aux méthodes d’évaluation ou aux organismes de normalisation | Contribuer aux dispositifs de conformité | apporter des cas de terrain // commenter les dispositifs // former des évaluateurs | Les dispositifs progressent quand des praticiens les façonnent | Des contributions retenues dans des dispositifs ou méthodes',
    ],
  ],

  'Criminal investigation procedures, standards, methodologies and frameworks': [
    [
      'Can explain the main steps of a criminal investigation involving digital evidence: complaint, seizure, custody, expertise and trial | Explain the stages of a criminal investigation | name each stage // say who acts at each // say what evidence needs | Investigators must fit the legal process | A short description of the stages',
      'Sait expliquer les grandes étapes d’une enquête pénale avec des preuves numériques : plainte, saisie, garde, expertise et procès | Expliquer les étapes d’une enquête pénale | nommer chaque étape // dire qui agit à chacune // dire ce qu’exige la preuve | L’enquêteur doit s’inscrire dans la procédure | Une courte description des étapes',
    ],
    [
      'Can work within procedure on a common case: requisitions, seals and custody records handled as the law requires | Handle evidence within procedure | respect the legal framework // keep seals intact // record every transfer | A procedural error can void a case | Evidence handled without procedural error',
      'Sait travailler dans le cadre de la procédure sur un cas courant : réquisitions, scellés et traçabilité traités comme l’exige la loi | Traiter les preuves dans le cadre de la procédure | respecter le cadre légal // garder les scellés intacts // consigner chaque transfert | Une erreur de procédure peut faire tomber une affaire | Des preuves traitées sans erreur de procédure',
    ],
    [
      'Can apply investigation methods to real cases: hypotheses tested, evidence linked, findings reported for magistrates | Conduct an investigation with method | test hypotheses fairly // link evidence to facts // write for magistrates | Method protects against confirmation bias | Reports accepted by magistrates',
      'Sait appliquer les méthodes d’enquête à des affaires réelles : hypothèses testées, preuves reliées, constats rédigés pour les magistrats | Mener une enquête avec méthode | tester loyalement les hypothèses // relier les preuves aux faits // écrire pour les magistrats | La méthode protège du biais de confirmation | Des rapports acceptés par les magistrats',
    ],
    [
      'Can handle complex or cross-border cases: international cooperation, cloud evidence and conflicting laws managed | Handle cross-border investigations | use mutual legal assistance // respect each country’s law // coordinate with partners | Digital crime ignores borders; procedure does not | A cross-border case handled within the law',
      'Sait traiter des affaires complexes ou transfrontalières : coopération internationale, preuves dans le cloud et lois contradictoires gérées | Traiter des enquêtes transfrontalières | recourir à l’entraide judiciaire // respecter le droit de chaque pays // se coordonner avec les partenaires | La criminalité numérique ignore les frontières, la procédure non | Une affaire transfrontalière traitée dans le respect du droit',
    ],
    [
      'Can shape investigation practice: methods or guidance used by investigators, trainer for police or judicial bodies | Shape investigation methods | write guidance // train investigators // work with judicial bodies | Better methods make justice more reliable | Guidance or training used by investigation services',
      'Sait faire évoluer la pratique d’enquête : méthodes ou guides utilisés par les enquêteurs, formateur pour la police ou la justice | Faire évoluer les méthodes d’enquête | rédiger des guides // former des enquêteurs // travailler avec les institutions judiciaires | De meilleures méthodes rendent la justice plus fiable | Des guides ou formations utilisés par des services d’enquête',
    ],
  ],

  'Cross-domain and border-domain knowledge related to cybersecurity': [
    [
      'Can name the fields cybersecurity touches and why: law, finance, HR, safety and communication linked to security examples | Map the fields linked to cybersecurity | give one example per field // say who to contact // note shared vocabulary | Security problems rarely stay technical | A map of related fields with contacts',
      'Sait nommer les domaines que touche la cybersécurité et pourquoi : droit, finance, RH, sûreté et communication reliés à des exemples | Cartographier les domaines liés à la cybersécurité | un exemple par domaine // dire qui contacter // noter le vocabulaire commun | Les problèmes de sécurité restent rarement techniques | Une carte des domaines liés avec contacts',
    ],
    [
      'Can work with another field on a common case: HR, legal or finance involved at the right moment, their constraints understood | Involve another field in a security case | know when to call them // understand their constraints // use their vocabulary | Cases go better when the right people join early | A case handled with another field',
      'Sait travailler avec un autre domaine sur un cas courant : RH, juridique ou finance associés au bon moment, leurs contraintes comprises | Associer un autre domaine à un cas de sécurité | savoir quand les appeler // comprendre leurs contraintes // utiliser leur vocabulaire | Les cas se passent mieux quand les bonnes personnes arrivent tôt | Un cas traité avec un autre domaine',
    ],
    [
      'Can bring cross-domain knowledge into decisions: security choices weighed with legal, financial and human effects | Weigh security choices across fields | ask each field for its view // weigh effects together // explain the trade-off | Good decisions balance more than technical risk | Decisions documented with cross-domain effects',
      'Sait intégrer des connaissances transverses aux décisions : choix de sécurité pesés avec leurs effets juridiques, financiers et humains | Peser les choix de sécurité entre domaines | demander l’avis de chaque domaine // peser les effets ensemble // expliquer l’arbitrage | Une bonne décision équilibre plus que le risque technique | Des décisions documentées avec leurs effets transverses',
    ],
    [
      'Can work at the border between fields: safety and security, OT and IT, or law and technology bridged in hard cases | Bridge two fields in hard cases | learn the other field’s basics // translate between teams // settle conflicts of goals | The hardest problems sit between fields | Hard cases settled between two fields',
      'Sait travailler à la frontière entre domaines : sûreté et sécurité, OT et IT, ou droit et technique reliés dans les cas difficiles | Relier deux domaines dans les cas difficiles | apprendre les bases de l’autre domaine // traduire entre équipes // régler les conflits d’objectifs | Les problèmes les plus durs se logent entre les domaines | Des cas difficiles réglés entre deux domaines',
    ],
    [
      'Can build bridges others use: joint methods, glossaries or programmes across fields adopted by organisations | Build cross-domain methods | write shared glossaries // design joint methods // teach both sides | Shared methods make cooperation routine | Joint methods adopted by organisations',
      'Sait bâtir des passerelles que d’autres utilisent : méthodes communes, glossaires ou programmes transverses adoptés par des organisations | Construire des méthodes transverses | écrire des glossaires partagés // concevoir des méthodes communes // former les deux côtés | Des méthodes partagées rendent la coopération naturelle | Des méthodes communes adoptées par des organisations',
    ],
  ],

  'Cyber threat actors': [
    [
      'Can describe the main kinds of threat actors: states, criminals, hacktivists, insiders, with their usual motives | Describe the kinds of threat actors | name each kind // give their usual motive // give one example | Motive predicts what an attacker will do | A table of actor types with motives',
      'Sait décrire les grandes catégories d’acteurs de la menace : États, criminels, hacktivistes, internes, avec leurs motivations habituelles | Décrire les catégories d’acteurs de la menace | nommer chaque catégorie // donner sa motivation habituelle // donner un exemple | La motivation prédit ce que fera un attaquant | Un tableau des catégories d’acteurs avec motivations',
    ],
    [
      'Can identify which actors are likely to target the organisation: sector, assets and visibility compared with actor profiles | Identify likely attackers for us | look at sector and assets // compare with actor profiles // rank by likelihood | Defences should match the likely attackers | A ranked list of likely actors',
      'Sait identifier les acteurs susceptibles de viser l’organisation : secteur, actifs et visibilité comparés aux profils d’acteurs | Identifier les attaquants probables | regarder secteur et actifs // comparer aux profils d’acteurs // classer par vraisemblance | Les défenses doivent correspondre aux attaquants probables | Une liste classée d’acteurs probables',
    ],
    [
      'Can use actor knowledge in real work: risk scenarios, exercises and detection priorities built on relevant actors | Use actor profiles in risk and defence | build scenarios on real actors // set detection priorities // update as actors change | Actor knowledge makes scenarios realistic | Scenarios or priorities based on actor profiles',
      'Sait mobiliser la connaissance des acteurs dans le travail réel : scénarios de risque, exercices et priorités de détection fondés sur les acteurs pertinents | Utiliser les profils d’acteurs pour le risque et la défense | bâtir des scénarios sur des acteurs réels // fixer les priorités de détection // mettre à jour quand les acteurs évoluent | La connaissance des acteurs rend les scénarios réalistes | Des scénarios ou priorités fondés sur des profils d’acteurs',
    ],
    [
      'Can reason about actors in hard cases: overlaps between groups, false flags and changing alliances analysed | Analyse actor overlaps and deception | compare tooling and behaviour // look for false flags // state confidence | Attribution errors mislead responses and policy | Assessments that held when new facts came',
      'Sait raisonner sur les acteurs dans les cas difficiles : recoupements entre groupes, faux drapeaux et alliances changeantes analysés | Analyser recoupements et tromperies entre acteurs | comparer outils et comportements // chercher les faux drapeaux // indiquer la confiance | Les erreurs d’attribution faussent les réponses et les politiques | Des évaluations qui ont tenu à l’arrivée de faits nouveaux',
    ],
    [
      'Can add to knowledge of threat actors: profiles or research published, used by peers and authorities | Publish threat actor research | publish with evidence // share with trusted partners // train analysts | Shared knowledge of actors protects many targets | Research used by peers or authorities',
      'Sait enrichir la connaissance des acteurs de la menace : profils ou travaux publiés, utilisés par les pairs et les autorités | Publier des travaux sur les acteurs de la menace | publier avec preuves // partager avec des partenaires de confiance // former des analystes | Une connaissance partagée des acteurs protège de nombreuses cibles | Des travaux utilisés par des pairs ou des autorités',
    ],
  ],

  'Cyber Threat Intelligence (CTI) sharing standards, methodologies and frameworks': [
    [
      'Can explain the main sharing standards: STIX, TAXII, TLP and MISP formats described with what each is for | Explain CTI sharing standards | say what each standard does // explain TLP colours // show a simple example | Shared formats let tools and teams exchange intelligence | A short guide to sharing standards',
      'Sait expliquer les principaux standards de partage : formats STIX, TAXII, TLP et MISP décrits avec leur usage | Expliquer les standards de partage de CTI | dire ce que fait chaque standard // expliquer les couleurs TLP // montrer un exemple simple | Des formats partagés permettent aux outils et équipes d’échanger du renseignement | Un court guide des standards de partage',
    ],
    [
      'Can share and receive intelligence correctly: TLP respected, data formatted in STIX or MISP, sharing group rules followed | Share intelligence within the rules | set the right TLP // format data in a standard // follow group rules | Breaking sharing rules ends trust | Intelligence shared without breach of rules',
      'Sait partager et recevoir du renseignement correctement : TLP respecté, données formatées en STIX ou MISP, règles du groupe de partage suivies | Partager du renseignement dans les règles | fixer le bon TLP // formater les données selon un standard // suivre les règles du groupe | Enfreindre les règles de partage met fin à la confiance | Du renseignement partagé sans manquement aux règles',
    ],
    [
      'Can use sharing frameworks in real work: the organisation joined to ISACs or sharing groups, exchanges automated | Set up intelligence sharing | join relevant ISACs or groups // automate exchanges // measure what is received and used | Sharing works when it is routine | The organisation exchanging intelligence routinely',
      'Sait mobiliser les cadres de partage dans le travail réel : organisation intégrée à des ISAC ou groupes de partage, échanges automatisés | Mettre en place le partage de renseignement | rejoindre les ISAC ou groupes pertinents // automatiser les échanges // mesurer ce qui est reçu et utilisé | Le partage fonctionne quand il est routinier | Une organisation qui échange du renseignement en routine',
    ],
    [
      'Can master sharing frameworks: legal limits, data protection and trust models handled, sharing communities organised | Organise a sharing community | set trust and legal rules // handle personal data correctly // keep the community active | Communities fail on trust and law, not technology | A sharing community running with clear rules',
      'Sait maîtriser les cadres de partage : limites légales, protection des données et modèles de confiance traités, communautés de partage organisées | Organiser une communauté de partage | fixer règles de confiance et juridiques // traiter correctement les données personnelles // garder la communauté active | Les communautés échouent sur la confiance et le droit, pas la technique | Une communauté de partage qui fonctionne avec des règles claires',
    ],
    [
      'Can shape sharing standards: contributions to STIX, MISP taxonomies or sharing guidance | Contribute to sharing standards | propose extensions from field needs // contribute taxonomies // teach practitioners | Standards evolve with the threats they describe | Contributions adopted in standards or taxonomies',
      'Sait faire évoluer les standards de partage : contributions à STIX, aux taxonomies MISP ou aux guides de partage | Contribuer aux standards de partage | proposer des extensions selon les besoins de terrain // contribuer aux taxonomies // former des praticiens | Les standards évoluent avec les menaces qu’ils décrivent | Des contributions retenues dans des standards ou taxonomies',
    ],
  ],

  'Cyber threats': [
    [
      'Can explain the common threats with examples: phishing, ransomware, DDoS, data theft and supply chain attacks described | Explain the common threats | give one real example each // say what it targets // say the first protection | People protect against threats they can name | A threat sheet with examples',
      'Sait expliquer les menaces courantes avec des exemples : hameçonnage, rançongiciel, déni de service, vol de données et attaques de la chaîne d’approvisionnement décrits | Expliquer les menaces courantes | un exemple réel par menace // dire ce qu’elle vise // dire la première protection | On se protège des menaces qu’on sait nommer | Une fiche des menaces avec exemples',
    ],
    [
      'Can relate threats to the organisation’s assets: which threat could hit which asset, with likely impact | Relate threats to our assets | list key assets // match threats to them // estimate impact | Threats matter through what they can hit here | A threat-to-asset table',
      'Sait relier les menaces aux actifs de l’organisation : quelle menace peut toucher quel actif, avec l’impact probable | Relier les menaces à nos actifs | lister les actifs clés // leur associer les menaces // estimer l’impact | Une menace compte par ce qu’elle peut toucher ici | Un tableau menaces-actifs',
    ],
    [
      'Can use threat knowledge in real decisions: risk analyses, priorities and awareness built on current threats | Base priorities on current threats | follow current threat reports // update risk analyses // adjust awareness topics | Priorities built on old threats miss new ones | Priorities updated from threat knowledge',
      'Sait mobiliser la connaissance des menaces dans les décisions réelles : analyses de risque, priorités et sensibilisation fondées sur les menaces actuelles | Fonder les priorités sur les menaces actuelles | suivre les rapports de menace récents // mettre à jour les analyses de risque // ajuster les thèmes de sensibilisation | Des priorités fondées sur des menaces anciennes ratent les nouvelles | Des priorités mises à jour à partir de la connaissance des menaces',
    ],
    [
      'Can reason about evolving threats: new techniques and combinations anticipated, leaders and teams briefed ahead | Anticipate how threats evolve | follow techniques, not only incidents // imagine combinations // brief ahead | Anticipation buys time to prepare | Briefings ahead of a threat that then emerged',
      'Sait raisonner sur l’évolution des menaces : techniques et combinaisons nouvelles anticipées, direction et équipes informées en amont | Anticiper l’évolution des menaces | suivre les techniques, pas seulement les incidents // imaginer les combinaisons // informer en amont | Anticiper donne le temps de se préparer | Des points d’information avant une menace qui a ensuite émergé',
    ],
    [
      'Can add to knowledge of threats: threat reports or landscapes published, cited by peers or authorities | Publish threat knowledge | publish with sources // explain impact for readers // update regularly | Shared threat knowledge helps many prepare | Threat publications cited by others',
      'Sait enrichir la connaissance des menaces : rapports ou panoramas de la menace publiés, cités par les pairs ou les autorités | Publier des connaissances sur les menaces | publier avec sources // expliquer l’impact pour les lecteurs // mettre à jour régulièrement | Une connaissance partagée des menaces aide beaucoup d’organisations à se préparer | Des publications sur la menace citées par d’autres',
    ],
  ],

  'Cybersecurity attack procedures': [
    [
      'Can describe the stages of an attack with a model: reconnaissance to impact, with the kill chain or ATT&CK tactics | Describe the stages of an attack | use a known model // give one technique per stage // say where defence can act | Knowing the stages shows where to stop an attack | An attack described stage by stage',
      'Sait décrire les étapes d’une attaque avec un modèle : de la reconnaissance à l’impact, avec la kill chain ou les tactiques ATT&CK | Décrire les étapes d’une attaque | utiliser un modèle connu // une technique par étape // dire où la défense peut agir | Connaître les étapes montre où arrêter une attaque | Une attaque décrite étape par étape',
    ],
    [
      'Can recognise attack procedures in real data: alerts or logs linked to the stage and technique they show | Recognise attack stages in alerts | map alerts to techniques // place them in the chain // look for the next stage | Seeing the stage tells what to look for next | Alerts mapped to attack stages',
      'Sait reconnaître des procédures d’attaque dans des données réelles : alertes ou journaux reliés à l’étape et à la technique qu’ils montrent | Reconnaître les étapes d’attaque dans les alertes | relier les alertes aux techniques // les placer dans la chaîne // chercher l’étape suivante | Voir l’étape indique quoi chercher ensuite | Des alertes reliées aux étapes d’attaque',
    ],
    [
      'Can use attack knowledge in real work: tests, detections or responses designed from how attacks really unfold | Design defence from attack procedures | follow real attack sequences // cover each stage // test with simulations | Defences built on real procedures stop real attacks | Detections or tests covering attack stages',
      'Sait mobiliser la connaissance des procédures d’attaque dans le travail réel : tests, détections ou réponses conçus à partir du déroulé réel des attaques | Concevoir la défense à partir des procédures d’attaque | suivre des enchaînements d’attaque réels // couvrir chaque étape // tester par simulation | Une défense fondée sur des procédures réelles arrête de vraies attaques | Des détections ou tests couvrant les étapes d’attaque',
    ],
    [
      'Can reason about advanced procedures: stealthy, multi-stage or novel attacks understood, defences anticipated | Analyse advanced attack procedures | study stealth and persistence techniques // anticipate variants // share with defenders | Advanced attackers change procedures to evade defence | Analyses used by defenders against advanced attacks',
      'Sait raisonner sur des procédures avancées : attaques discrètes, multi-étapes ou inédites comprises, défenses anticipées | Analyser des procédures d’attaque avancées | étudier discrétion et persistance // anticiper les variantes // partager avec les défenseurs | Les attaquants avancés changent de procédures pour échapper à la défense | Des analyses utilisées par les défenseurs face à des attaques avancées',
    ],
    [
      'Can add to knowledge of attack procedures: techniques documented in ATT&CK or research, defenders trained | Document attack procedures for others | contribute to ATT&CK or research // describe detection too // train defenders | Documented procedures help every defender | Contributions to ATT&CK or published research',
      'Sait enrichir la connaissance des procédures d’attaque : techniques documentées dans ATT&CK ou des travaux, défenseurs formés | Documenter les procédures d’attaque pour les autres | contribuer à ATT&CK ou à la recherche // décrire aussi la détection // former des défenseurs | Des procédures documentées aident chaque défenseur | Des contributions à ATT&CK ou des travaux publiés',
    ],
  ],

  'Cybersecurity awareness, education and training programme development': [
    [
      'Can explain the steps to build an awareness or training programme: needs, objectives, content, delivery and evaluation | Explain how a programme is built | name each step // say what each produces // give an example | Programmes fail when steps are skipped | A short description of the steps',
      'Sait expliquer les étapes de construction d’un programme de sensibilisation ou de formation : besoins, objectifs, contenus, déploiement et évaluation | Expliquer comment se construit un programme | nommer chaque étape // dire ce que produit chacune // donner un exemple | Les programmes échouent quand on saute des étapes | Une courte description des étapes',
    ],
    [
      'Can contribute to a programme with this knowledge: objectives written, formats chosen, a module planned for a known audience | Plan a module within a programme | write measurable objectives // choose a format for the audience // plan the evaluation | A module must serve the programme’s goals | A module plan accepted in a programme',
      'Sait contribuer à un programme grâce à ces connaissances : objectifs rédigés, formats choisis, un module planifié pour un public connu | Planifier un module dans un programme | écrire des objectifs mesurables // choisir un format pour le public // prévoir l’évaluation | Un module doit servir les objectifs du programme | Un plan de module accepté dans un programme',
    ],
    [
      'Can design a programme for real needs: audiences segmented, yearly plan, formats mixed and results measured | Design an awareness and training programme | segment audiences // plan the year // measure behaviour change | Programmes matter when behaviour changes | A programme running with measured results',
      'Sait concevoir un programme pour des besoins réels : publics segmentés, plan annuel, formats mêlés et résultats mesurés | Concevoir un programme de sensibilisation et de formation | segmenter les publics // planifier l’année // mesurer le changement de comportement | Un programme compte quand les comportements changent | Un programme en place avec résultats mesurés',
    ],
    [
      'Can master programme design: culture change approaches, behavioural science and evaluation used, programmes for large or varied organisations | Apply behavioural science to programmes | use proven behaviour change methods // adapt to cultures // evaluate rigorously | Awareness alone rarely changes behaviour | Programmes with demonstrated behaviour change',
      'Sait maîtriser la conception de programmes : approches de changement de culture, sciences comportementales et évaluation mobilisées, programmes pour des organisations grandes ou variées | Appliquer les sciences comportementales aux programmes | utiliser des méthodes éprouvées de changement de comportement // s’adapter aux cultures // évaluer rigoureusement | La sensibilisation seule change rarement les comportements | Des programmes au changement de comportement démontré',
    ],
    [
      'Can shape programme development practice: frameworks or guides published, programme leads trained | Share programme development methods | publish frameworks and cases // train programme leads // contribute to national campaigns | Good methods spread through those who lead programmes | Methods adopted by other organisations',
      'Sait faire évoluer la pratique de conception de programmes : cadres ou guides publiés, responsables de programmes formés | Partager des méthodes de conception de programmes | publier cadres et cas // former des responsables de programmes // contribuer aux campagnes nationales | Les bonnes méthodes se diffusent par ceux qui pilotent les programmes | Des méthodes adoptées par d’autres organisations',
    ],
  ],

  'Cybersecurity controls and solutions': [
    [
      'Can name the main kinds of controls and solutions with what they do: preventive, detective and corrective; firewall, EDR, SIEM, MFA, backup | Explain kinds of controls and solutions | classify each control // say what it protects // give a product category | Knowing the toolbox comes before choosing | A sheet of controls and solutions',
      'Sait nommer les grandes familles de mesures et de solutions avec leur rôle : préventives, détectives et correctives ; pare-feu, EDR, SIEM, MFA, sauvegarde | Expliquer les familles de mesures et de solutions | classer chaque mesure // dire ce qu’elle protège // donner une catégorie de produit | Connaître la boîte à outils précède le choix | Une fiche des mesures et solutions',
    ],
    [
      'Can tell which controls cover a given risk: existing controls listed, gaps found, a fitting solution suggested | Match controls to a risk | list existing controls // find what is not covered // suggest a fitting solution | Overlaps waste money, gaps invite attacks | A control coverage note for a risk',
      'Sait dire quelles mesures couvrent un risque donné : mesures existantes listées, manques trouvés, solution adaptée suggérée | Rapprocher mesures et risque | lister les mesures existantes // trouver ce qui n’est pas couvert // suggérer une solution adaptée | Les doublons gaspillent, les trous attirent les attaques | Une note de couverture des mesures pour un risque',
    ],
    [
      'Can use this knowledge in real choices: solutions compared on effect, cost and fit, a coherent control set built | Build a coherent control set | compare on effect and cost // avoid overlaps // check controls work together | Controls work best as a system | A control set justified and in use',
      'Sait mobiliser ces connaissances dans des choix réels : solutions comparées sur l’effet, le coût et l’adéquation, jeu de mesures cohérent construit | Construire un jeu de mesures cohérent | comparer l’effet et le coût // éviter les doublons // vérifier que les mesures fonctionnent ensemble | Les mesures sont plus efficaces en système | Un jeu de mesures justifié et en service',
    ],
    [
      'Can master the solutions market: products compared beyond marketing, limits known, architectures of solutions designed | See through the solutions market | test claims // know each category’s limits // design how solutions combine | Marketing promises more than products deliver | Solution choices that held in production',
      'Sait maîtriser le marché des solutions : produits comparés au-delà du marketing, limites connues, architectures de solutions conçues | Voir clair dans le marché des solutions | éprouver les promesses // connaître les limites de chaque catégorie // concevoir l’assemblage des solutions | Le marketing promet plus que les produits ne tiennent | Des choix de solutions qui ont tenu en production',
    ],
    [
      'Can add to knowledge of controls and solutions: evaluations, catalogues or guidance published and used | Publish knowledge on controls and solutions | publish independent evaluations // maintain catalogues // advise buyers | Independent knowledge helps buyers choose well | Evaluations or catalogues used by others',
      'Sait enrichir la connaissance des mesures et solutions : évaluations, catalogues ou guides publiés et utilisés | Publier des connaissances sur les mesures et solutions | publier des évaluations indépendantes // tenir des catalogues // conseiller les acheteurs | Une connaissance indépendante aide les acheteurs à bien choisir | Des évaluations ou catalogues utilisés par d’autres',
    ],
  ],

  'Cybersecurity education and training standards, methodologies and frameworks': [
    [
      'Can name the main references for cybersecurity education: ECSF, NICE, e-CF and quality standards such as Qualiopi described | Explain education references | say what each describes // say who uses it // give an example | References make training comparable | A short guide to education references',
      'Sait nommer les principaux référentiels de formation en cybersécurité : ECSF, NICE, e-CF et normes qualité comme Qualiopi décrits | Expliquer les référentiels de formation | dire ce que décrit chacun // dire qui l’utilise // donner un exemple | Les référentiels rendent les formations comparables | Un court guide des référentiels de formation',
    ],
    [
      'Can map a course to a reference: objectives linked to ECSF or NICE skills, gaps noted | Map a course to a framework | link each objective to a skill // note skills not covered // keep the mapping with the course | Mapping shows what a course really builds | A course mapped to a framework',
      'Sait rattacher une formation à un référentiel : objectifs reliés aux compétences ECSF ou NICE, manques notés | Rattacher une formation à un référentiel | relier chaque objectif à une compétence // noter les compétences non couvertes // garder la correspondance avec la formation | La correspondance montre ce qu’une formation construit vraiment | Une formation rattachée à un référentiel',
    ],
    [
      'Can use references to steer a training offer: catalogue built on profiles, quality criteria met, audits passed | Build a training offer on references | design paths by profile // meet quality criteria // prepare for quality audits | Buyers and funders ask for references and quality | A catalogue mapped to profiles and a quality audit passed',
      'Sait s’appuyer sur les référentiels pour piloter une offre de formation : catalogue construit par profil, critères qualité tenus, audits réussis | Construire une offre de formation sur les référentiels | concevoir des parcours par profil // tenir les critères qualité // préparer les audits qualité | Acheteurs et financeurs demandent référentiels et qualité | Un catalogue rattaché aux profils et un audit qualité réussi',
    ],
    [
      'Can master education frameworks: frameworks compared and combined, certification and recognition schemes understood, institutions advised | Advise on education frameworks | compare and combine frameworks // understand recognition schemes // advise institutions | Choosing frameworks shapes careers and funding | Advice adopted by institutions',
      'Sait maîtriser les référentiels de formation : référentiels comparés et combinés, dispositifs de certification et de reconnaissance compris, établissements conseillés | Conseiller sur les référentiels de formation | comparer et combiner les référentiels // comprendre les dispositifs de reconnaissance // conseiller les établissements | Le choix des référentiels oriente carrières et financements | Des conseils adoptés par des établissements',
    ],
    [
      'Can shape education frameworks: contributions to ECSF, NICE or national skills frameworks | Contribute to education frameworks | bring field data // comment on revisions // help others apply them | Frameworks improve with field feedback | Contributions adopted in a framework',
      'Sait faire évoluer les référentiels de formation : contributions à l’ECSF, au NICE ou aux référentiels nationaux de compétences | Contribuer aux référentiels de formation | apporter des données de terrain // commenter les révisions // aider les autres à les appliquer | Les référentiels progressent avec les retours de terrain | Des contributions retenues dans un référentiel',
    ],
  ],

  'Cybersecurity maturity models': [
    [
      'Can explain what a maturity model is and name common ones: CMMI levels, C2M2, NIST CSF tiers described | Explain maturity models | describe what levels mean // name common models // say what they are used for | Maturity models show progress, not compliance | A short comparison of maturity models',
      'Sait expliquer ce qu’est un modèle de maturité et en nommer de courants : niveaux CMMI, C2M2, niveaux du NIST CSF décrits | Expliquer les modèles de maturité | décrire ce que signifient les niveaux // nommer les modèles courants // dire à quoi ils servent | Les modèles de maturité montrent le progrès, pas la conformité | Une courte comparaison de modèles de maturité',
    ],
    [
      'Can read a maturity assessment and explain it: scores per domain understood, strengths and weaknesses named | Explain a maturity assessment | read scores per domain // name strengths and weaknesses // say what the next level needs | An assessment is useful only if understood | An assessment explained to a team',
      'Sait lire une évaluation de maturité et l’expliquer : notes par domaine comprises, forces et faiblesses nommées | Expliquer une évaluation de maturité | lire les notes par domaine // nommer forces et faiblesses // dire ce qu’exige le niveau suivant | Une évaluation n’est utile que comprise | Une évaluation expliquée à une équipe',
    ],
    [
      'Can use maturity models in real steering: model chosen to fit, targets set, progress tracked year on year | Steer improvement with a maturity model | choose a model that fits // set realistic targets // measure the same way each year | Comparable measures show real progress | Yearly assessments showing progress',
      'Sait s’appuyer sur les modèles de maturité pour piloter : modèle choisi pour convenir, cibles fixées, progrès suivis d’année en année | Piloter l’amélioration avec un modèle de maturité | choisir un modèle adapté // fixer des cibles réalistes // mesurer de la même façon chaque année | Des mesures comparables montrent un vrai progrès | Des évaluations annuelles montrant un progrès',
    ],
    [
      'Can master maturity models: limits and biases known, models adapted or combined, results calibrated across entities | Calibrate maturity across entities | know the model’s limits // calibrate assessors // combine with outcome indicators | Uncalibrated scores mislead decisions | Calibrated results used across entities',
      'Sait maîtriser les modèles de maturité : limites et biais connus, modèles adaptés ou combinés, résultats calibrés entre entités | Calibrer la maturité entre entités | connaître les limites du modèle // calibrer les évaluateurs // combiner avec des indicateurs de résultat | Des notes non calibrées faussent les décisions | Des résultats calibrés utilisés entre entités',
    ],
    [
      'Can add to maturity model knowledge: models published or improved, adopted by sectors | Publish or improve maturity models | base levels on observable practice // test across organisations // publish | Good models help whole sectors progress | Models adopted by a sector',
      'Sait enrichir la connaissance des modèles de maturité : modèles publiés ou améliorés, adoptés par des secteurs | Publier ou améliorer des modèles de maturité | fonder les niveaux sur des pratiques observables // éprouver dans plusieurs organisations // publier | De bons modèles aident des secteurs entiers à progresser | Des modèles adoptés par un secteur',
    ],
  ],

  'Cybersecurity policies': [
    [
      'Can explain what a security policy is and find the policies that apply to their job: topics, rules and owners named | Find the policies that apply to a job | find the policy library // read the rules that apply // note who owns each | People follow rules they know | A list of policies that apply to a job',
      'Sait expliquer ce qu’est une politique de sécurité et retrouver celles qui s’appliquent à son poste : sujets, règles et responsables nommés | Retrouver les politiques applicables à un poste | trouver la bibliothèque des politiques // lire les règles applicables // noter qui porte chacune | On suit les règles qu’on connaît | Une liste des politiques applicables à un poste',
    ],
    [
      'Can apply policies correctly in daily work and explain them to colleagues: rules followed, exceptions requested properly | Apply and explain a policy | apply the rule as written // request exceptions formally // explain the reason to colleagues | Explained rules are followed more | Work done within policy and exceptions requested properly',
      'Sait appliquer correctement les politiques au quotidien et les expliquer à ses collègues : règles suivies, exceptions demandées dans les formes | Appliquer et expliquer une politique | appliquer la règle telle qu’écrite // demander les exceptions formellement // expliquer la raison aux collègues | Une règle expliquée est mieux suivie | Un travail conforme et des exceptions demandées dans les formes',
    ],
    [
      'Can use policy knowledge in real work: policies interpreted for new situations, gaps or conflicts between policies spotted | Interpret policies for new situations | go back to the policy’s purpose // spot gaps and conflicts // propose updates | Policies age as the organisation changes | Interpretations and update proposals accepted',
      'Sait mobiliser sa connaissance des politiques dans le travail réel : politiques interprétées pour des situations nouvelles, manques ou conflits entre politiques repérés | Interpréter les politiques face à des situations nouvelles | revenir au but de la politique // repérer manques et conflits // proposer des mises à jour | Les politiques vieillissent quand l’organisation change | Des interprétations et propositions de mise à jour acceptées',
    ],
    [
      'Can master policy frameworks: policy sets structured, aligned with standards and law, made readable and applied | Structure a policy framework | organise policies by level // align with standards and law // keep them readable | A coherent framework is easier to apply and audit | A policy framework rated clear and applied',
      'Sait maîtriser les cadres de politiques : ensembles de politiques structurés, alignés sur les normes et le droit, rendus lisibles et appliqués | Structurer un cadre de politiques | organiser les politiques par niveau // aligner sur les normes et le droit // les garder lisibles | Un cadre cohérent est plus facile à appliquer et à auditer | Un cadre de politiques jugé clair et appliqué',
    ],
    [
      'Can add to policy knowledge: model policies or guidance published, adopted by other organisations | Publish model policies | explain each rule’s purpose // keep them adaptable // share them | Model policies help organisations start well | Model policies adopted by others',
      'Sait enrichir la connaissance des politiques : politiques types ou guides publiés, adoptés par d’autres organisations | Publier des politiques types | expliquer le but de chaque règle // les garder adaptables // les partager | Des politiques types aident les organisations à bien démarrer | Des politiques types adoptées par d’autres',
    ],
  ],

  'Cybersecurity procedures': [
    [
      'Can find and follow the procedure for a task: the right procedure found, steps followed, result recorded | Find and follow a procedure | find the current version // follow every step // record the result | Procedures make work safe and repeatable | A task done by the procedure and recorded',
      'Sait trouver et suivre la procédure d’une tâche : bonne procédure trouvée, étapes suivies, résultat consigné | Trouver et suivre une procédure | trouver la version en vigueur // suivre chaque étape // consigner le résultat | Les procédures rendent le travail sûr et reproductible | Une tâche réalisée selon la procédure et consignée',
    ],
    [
      'Can explain why each step of a procedure exists and spot when it no longer fits: outdated steps reported | Spot an outdated procedure | understand each step’s reason // compare with practice // report differences | Procedures drift from practice over time | Outdated steps reported and corrected',
      'Sait expliquer la raison d’être de chaque étape d’une procédure et repérer quand elle ne convient plus : étapes obsolètes signalées | Repérer une procédure obsolète | comprendre la raison de chaque étape // comparer à la pratique // signaler les écarts | Les procédures s’éloignent de la pratique avec le temps | Des étapes obsolètes signalées et corrigées',
    ],
    [
      'Can use procedure knowledge in real work: procedures written or updated with the people who use them, tested and kept current | Write and maintain procedures | write with the people who do the task // test with a newcomer // review on a cycle | A procedure no one can follow is not followed | Procedures in use, tested and current',
      'Sait mobiliser sa connaissance des procédures dans le travail réel : procédures rédigées ou mises à jour avec ceux qui les utilisent, testées et tenues à jour | Rédiger et entretenir des procédures | écrire avec ceux qui font la tâche // tester avec un nouvel arrivant // revoir selon un cycle | Une procédure que personne ne peut suivre n’est pas suivie | Des procédures en usage, testées et à jour',
    ],
    [
      'Can master procedures for complex operations: crisis, recovery or multi-team procedures designed, rehearsed and improved | Design procedures for complex operations | define roles and hand-offs // rehearse in exercises // improve after each use | Complex operations fail at hand-offs | Procedures that worked in exercises and incidents',
      'Sait maîtriser les procédures d’opérations complexes : procédures de crise, de reprise ou multi-équipes conçues, répétées et améliorées | Concevoir des procédures d’opérations complexes | définir rôles et passages de relais // répéter en exercice // améliorer après chaque usage | Les opérations complexes échouent aux passages de relais | Des procédures qui ont fonctionné en exercice et en incident',
    ],
    [
      'Can add to procedure knowledge: procedure templates or playbooks published, adopted by others | Publish procedure templates | build from tested procedures // explain adaptation // share them | Shared playbooks save others from starting blank | Templates or playbooks adopted by others',
      'Sait enrichir la connaissance des procédures : modèles de procédures ou playbooks publiés, adoptés par d’autres | Publier des modèles de procédures | partir de procédures éprouvées // expliquer comment les adapter // les partager | Des playbooks partagés évitent aux autres de partir de zéro | Des modèles ou playbooks adoptés par d’autres',
    ],
  ],

  'Cybersecurity recommendations and best practices': [
    [
      'Can find the recommendations that apply to a topic: ANSSI, ENISA, CIS or NIST guides found and summarised | Find the recommendations for a topic | search official sources first // note the version and date // summarise the key points | Good practice is already written for most topics | A summary of recommendations with sources',
      'Sait trouver les recommandations applicables à un sujet : guides ANSSI, ENISA, CIS ou NIST trouvés et résumés | Trouver les recommandations sur un sujet | chercher d’abord les sources officielles // noter version et date // résumer les points clés | Les bonnes pratiques sont déjà écrites pour la plupart des sujets | Une synthèse des recommandations avec sources',
    ],
    [
      'Can compare current practice with recommendations: gaps found on a system or team, fixes suggested | Compare practice with recommendations | check point by point // note gaps with evidence // suggest fixes | Gaps against known practice are easy wins | A gap list against recommendations',
      'Sait comparer la pratique actuelle aux recommandations : écarts trouvés sur un système ou une équipe, correctifs suggérés | Comparer la pratique aux recommandations | vérifier point par point // noter les écarts avec preuves // suggérer des correctifs | Les écarts aux bonnes pratiques connues sont des gains faciles | Une liste d’écarts aux recommandations',
    ],
    [
      'Can use recommendations in real decisions: the right guidance chosen for the context, adapted without losing its purpose | Adapt recommendations to context | pick guidance that fits the context // keep the purpose // document adaptations | Blind copying fails, informed adaptation works | Adapted practices documented and applied',
      'Sait mobiliser les recommandations dans les décisions réelles : bon guide choisi pour le contexte, adapté sans perdre son but | Adapter les recommandations au contexte | choisir le guide adapté au contexte // garder le but // documenter les adaptations | Copier à l’aveugle échoue, adapter en connaissance de cause fonctionne | Des pratiques adaptées documentées et appliquées',
    ],
    [
      'Can master best practices: conflicting recommendations reconciled, evidence behind them weighed, others advised | Weigh conflicting recommendations | compare sources and dates // look at the evidence // advise with reasons | Recommendations sometimes disagree or age | Advice that settled conflicting guidance',
      'Sait maîtriser les bonnes pratiques : recommandations contradictoires conciliées, fondements pesés, autres conseillés | Peser des recommandations contradictoires | comparer sources et dates // regarder les fondements // conseiller avec des raisons | Les recommandations se contredisent ou vieillissent parfois | Des conseils qui ont tranché entre des recommandations',
    ],
    [
      'Can add to best practices: guidance written or contributed to official guides | Contribute to best practice guidance | base it on field results // contribute to official guides // update with feedback | Good guidance spares others from learning the hard way | Contributions to official or sector guidance',
      'Sait enrichir les bonnes pratiques : recommandations rédigées ou apportées aux guides officiels | Contribuer aux recommandations de bonnes pratiques | s’appuyer sur les résultats de terrain // contribuer aux guides officiels // mettre à jour selon les retours | Un bon guide évite aux autres d’apprendre à leurs dépens | Des contributions à des guides officiels ou sectoriels',
    ],
  ],
};
