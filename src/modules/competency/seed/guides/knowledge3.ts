import type { GuideRow } from '.';

/** ECSF knowledge items 44 to 67, same format as knowledge1. */
export const KNOWLEDGE_3: Record<string, GuideRow[]> = {
  "Monitoring, testing and evaluating cybersecurity controls' effectiveness": [
    [
      'Can explain how a control’s effectiveness is checked: design review, operating test and indicators described with an example | Explain how controls are evaluated | distinguish design and operation // give a test example // name an indicator | A control on paper may not work | A short explanation with examples',
      'Sait expliquer comment on vérifie l’efficacité d’une mesure : revue de conception, test de fonctionnement et indicateurs décrits avec un exemple | Expliquer comment on évalue les mesures | distinguer conception et fonctionnement // donner un exemple de test // nommer un indicateur | Une mesure écrite peut ne pas fonctionner | Une courte explication avec exemples',
    ],
    [
      'Can test a control at work and record the result: sample taken, test run, effective or not stated with evidence | Test one control | test on samples // record evidence // state the result plainly | Untested controls give false comfort | A control test with evidence',
      'Sait tester une mesure au travail et consigner le résultat : échantillon prélevé, test réalisé, efficace ou non indiqué avec preuve | Tester une mesure | tester sur échantillon // consigner la preuve // dire clairement le résultat | Une mesure non testée donne un faux sentiment de sécurité | Un test de mesure avec preuve',
    ],
    [
      'Can use this knowledge in real programmes: indicators chosen, controls tested on a cycle, failures followed up | Run continuous control monitoring | choose few meaningful indicators // test on a cycle // follow up failures | Controls decay unless checked | A monitoring programme with failures fixed',
      'Sait mobiliser ces connaissances dans des programmes réels : indicateurs choisis, mesures testées selon un cycle, défaillances suivies | Mettre en place une surveillance continue des mesures | choisir peu d’indicateurs parlants // tester selon un cycle // suivre les défaillances | Les mesures se dégradent si on ne les vérifie pas | Un programme de surveillance avec défaillances corrigées',
    ],
    [
      'Can master control evaluation: attack simulation and purple teaming used to prove effectiveness, results tied to risk | Prove controls against attacks | test with attack simulation // tie results to risks // report effectiveness to leaders | Real attacks are the true test | Effectiveness proven by simulation and reported',
      'Sait maîtriser l’évaluation des mesures : simulation d’attaque et purple team utilisées pour prouver l’efficacité, résultats reliés au risque | Éprouver les mesures face aux attaques | tester par simulation d’attaque // relier les résultats aux risques // présenter l’efficacité à la direction | Les vraies attaques sont le véritable test | Une efficacité prouvée par simulation et présentée',
    ],
    [
      'Can add to evaluation methods: indicators, test catalogues or methods published and reused | Publish control evaluation methods | share indicators and tests // publish // train evaluators | Shared methods make results comparable | Methods reused by other organisations',
      'Sait enrichir les méthodes d’évaluation : indicateurs, catalogues de tests ou méthodes publiés et réutilisés | Publier des méthodes d’évaluation des mesures | partager indicateurs et tests // publier // former des évaluateurs | Des méthodes partagées rendent les résultats comparables | Des méthodes réutilisées par d’autres organisations',
    ],
  ],

  'Multidiscipline aspect of cybersecurity': [
    [
      'Can explain why cybersecurity is not only technical: people, process, law and business parts named with examples | Explain the disciplines of cybersecurity | name people, process, law and business sides // give an example each // keep it short | Most failures are not purely technical | A short explanation with examples',
      'Sait expliquer pourquoi la cybersécurité n’est pas que technique : dimensions humaine, organisationnelle, juridique et métier nommées avec des exemples | Expliquer les disciplines de la cybersécurité | nommer les dimensions humaine, processus, droit et métier // un exemple par dimension // faire court | La plupart des défaillances ne sont pas purement techniques | Une courte explication avec exemples',
    ],
    [
      'Can look at a case from several angles at work: technical cause, human factor and process gap all named | Analyse a case from several angles | name the technical cause // name the human factor // name the process gap | Fixing one angle leaves the others open | A case analysed from several angles',
      'Sait regarder un cas sous plusieurs angles au travail : cause technique, facteur humain et faille de processus nommés | Analyser un cas sous plusieurs angles | nommer la cause technique // nommer le facteur humain // nommer la faille de processus | Corriger un seul angle laisse les autres ouverts | Un cas analysé sous plusieurs angles',
    ],
    [
      'Can use this knowledge in real work: solutions combine technical, human and process measures, other disciplines involved | Combine measures across disciplines | mix technical, human and process measures // involve the right people // check they fit together | Combined measures last longer | Solutions combining several disciplines',
      'Sait mobiliser ces connaissances dans le travail réel : solutions combinant mesures techniques, humaines et organisationnelles, autres disciplines associées | Combiner des mesures de plusieurs disciplines | mêler mesures techniques, humaines et organisationnelles // associer les bonnes personnes // vérifier qu’elles s’articulent | Des mesures combinées durent plus longtemps | Des solutions combinant plusieurs disciplines',
    ],
    [
      'Can master the multidisciplinary side: teams from several disciplines led, conflicts of views settled | Lead multidisciplinary work | respect each discipline // settle conflicting views // keep a shared goal | The hardest problems need several disciplines at once | Multidisciplinary work delivered',
      'Sait maîtriser la dimension pluridisciplinaire : équipes de plusieurs disciplines conduites, divergences de vues réglées | Conduire un travail pluridisciplinaire | respecter chaque discipline // régler les divergences // garder un but commun | Les problèmes les plus durs demandent plusieurs disciplines à la fois | Un travail pluridisciplinaire livré',
    ],
    [
      'Can add to multidisciplinary knowledge: joint research or teaching across disciplines | Build bridges between disciplines | co-author with other fields // teach across disciplines // share methods | Fields progress at their borders | Joint work across disciplines published or taught',
      'Sait enrichir la connaissance pluridisciplinaire : recherche ou enseignement communs entre disciplines | Bâtir des passerelles entre disciplines | co-écrire avec d’autres domaines // enseigner entre disciplines // partager des méthodes | Les domaines progressent à leurs frontières | Des travaux communs entre disciplines publiés ou enseignés',
    ],
  ],

  'Offensive and defensive security practices': [
    [
      'Can explain how attack and defence practices relate: red, blue and purple teams described with what each does | Explain red, blue and purple teams | say what each does // say how they work together // give an example | Defence improves when it learns from attack | A short explanation of team roles',
      'Sait expliquer comment pratiques offensives et défensives s’articulent : équipes rouge, bleue et violette décrites avec leur rôle | Expliquer équipes rouge, bleue et violette | dire ce que fait chacune // dire comment elles coopèrent // donner un exemple | La défense progresse quand elle apprend de l’attaque | Une courte explication des rôles',
    ],
    [
      'Can relate an attack technique to its defence at work: technique explained, matching detection or prevention named | Link a technique to its defence | explain the technique // name the detection // name the prevention | Knowing both sides makes defences precise | Techniques linked to defences',
      'Sait relier une technique d’attaque à sa défense au travail : technique expliquée, détection ou prévention correspondante nommée | Relier une technique à sa défense | expliquer la technique // nommer la détection // nommer la prévention | Connaître les deux côtés rend la défense précise | Des techniques reliées à leurs défenses',
    ],
    [
      'Can use this knowledge in real work: purple team exercises run, findings turned into defences | Run a purple team exercise | pick techniques that matter // test detection live // fix gaps together | Exercises show what really works | Gaps closed after a purple team exercise',
      'Sait mobiliser ces connaissances dans le travail réel : exercices purple team menés, constats transformés en défenses | Mener un exercice purple team | choisir les techniques qui comptent // tester la détection en direct // combler les manques ensemble | Les exercices montrent ce qui fonctionne vraiment | Des manques comblés après un exercice purple team',
    ],
    [
      'Can master both sides: advanced techniques and defences reasoned about, programmes balancing both led | Balance offensive and defensive programmes | invest where tests show gaps // keep both teams learning // measure progress | Each side sharpens the other | Programmes improving both sides measurably',
      'Sait maîtriser les deux côtés : techniques et défenses avancées raisonnées, programmes équilibrant les deux conduits | Équilibrer programmes offensifs et défensifs | investir là où les tests montrent des manques // faire apprendre les deux équipes // mesurer le progrès | Chaque côté aiguise l’autre | Des programmes qui améliorent les deux côtés de façon mesurable',
    ],
    [
      'Can add to offensive and defensive knowledge: research or methods published, used by both sides | Publish attack and defence research | publish techniques with defences // share methods // teach | Research that serves both sides advances security | Research used by testers and defenders alike',
      'Sait enrichir la connaissance offensive et défensive : travaux ou méthodes publiés, utilisés par les deux côtés | Publier des travaux sur l’attaque et la défense | publier les techniques avec leurs défenses // partager des méthodes // enseigner | Une recherche qui sert les deux côtés fait progresser la sécurité | Des travaux utilisés par les testeurs comme par les défenseurs',
    ],
  ],

  'Offensive and defensive security procedures': [
    [
      'Can describe the procedures of a test and of a response: rules of engagement, test phases, alert handling and escalation | Describe test and response procedures | name the phases of each // say who does what // note the rules | Procedures keep tests safe and responses fast | A description of both procedures',
      'Sait décrire les procédures d’un test et d’une réponse : règles d’engagement, phases de test, traitement d’alerte et escalade | Décrire les procédures de test et de réponse | nommer les phases de chacune // dire qui fait quoi // noter les règles | Les procédures rendent les tests sûrs et les réponses rapides | Une description des deux procédures',
    ],
    [
      'Can follow these procedures in daily work: test steps or response steps followed, deconfliction respected | Follow test and response procedures | follow the steps // deconflict tests with defenders // record actions | A test mistaken for an attack wastes everyone’s time | Work done by the procedures without confusion',
      'Sait suivre ces procédures au quotidien : étapes de test ou de réponse suivies, déconfliction respectée | Suivre les procédures de test et de réponse | suivre les étapes // déconflicter les tests avec les défenseurs // consigner les actions | Un test pris pour une attaque fait perdre du temps à tous | Un travail réalisé selon les procédures sans confusion',
    ],
    [
      'Can use procedure knowledge in real work: procedures adapted to the context, written or improved with both teams | Write procedures with both teams | involve testers and defenders // define deconfliction // review after use | Shared procedures avoid friction | Procedures used by both teams',
      'Sait mobiliser la connaissance des procédures dans le travail réel : procédures adaptées au contexte, rédigées ou améliorées avec les deux équipes | Rédiger les procédures avec les deux équipes | associer testeurs et défenseurs // définir la déconfliction // revoir après usage | Des procédures partagées évitent les frictions | Des procédures utilisées par les deux équipes',
    ],
    [
      'Can master procedures for complex operations: red team, crisis exercises or joint operations procedures designed | Design procedures for complex operations | define control and stop rules // plan communication // review after each operation | Complex operations need clear control | Procedures that kept complex operations safe',
      'Sait maîtriser les procédures d’opérations complexes : procédures de red team, d’exercices de crise ou d’opérations conjointes conçues | Concevoir les procédures d’opérations complexes | définir les règles de contrôle et d’arrêt // prévoir la communication // faire un retour après chaque opération | Les opérations complexes demandent un contrôle clair | Des procédures qui ont gardé des opérations complexes sous contrôle',
    ],
    [
      'Can add to procedure knowledge: frameworks such as TIBER-EU applied or contributed to, procedures shared | Contribute to testing and response frameworks | apply frameworks like TIBER-EU // share procedures // train teams | Shared frameworks raise trust in tests | Contributions to frameworks or shared procedures',
      'Sait enrichir la connaissance des procédures : cadres comme TIBER-EU appliqués ou enrichis, procédures partagées | Contribuer aux cadres de test et de réponse | appliquer des cadres comme TIBER-EU // partager les procédures // former des équipes | Des cadres partagés renforcent la confiance dans les tests | Des contributions à des cadres ou des procédures partagées',
    ],
  ],

  'Operating systems security': [
    [
      'Can explain the security features of common operating systems: accounts, permissions, updates, logs and firewalls | Explain OS security features | name each feature // say what it protects // show where to find it | Most attacks land on an operating system | A sheet of OS security features',
      'Sait expliquer les fonctions de sécurité des systèmes d’exploitation courants : comptes, droits, mises à jour, journaux et pare-feu | Expliquer les fonctions de sécurité d’un système | nommer chaque fonction // dire ce qu’elle protège // montrer où la trouver | La plupart des attaques atterrissent sur un système d’exploitation | Une fiche des fonctions de sécurité',
    ],
    [
      'Can check the security of a system at work: patches, accounts, services and logging reviewed against a baseline | Check a system against a baseline | check patches // review accounts and services // check logging | Small gaps add up to easy attacks | A system checked with gaps listed',
      'Sait vérifier la sécurité d’un système au travail : correctifs, comptes, services et journalisation revus au regard d’un socle | Vérifier un système au regard d’un socle | vérifier les correctifs // revoir comptes et services // vérifier la journalisation | De petits manques s’additionnent en attaques faciles | Un système vérifié avec manques listés',
    ],
    [
      'Can use OS security knowledge in real work: hardening chosen, attack techniques on systems understood, findings explained to admins | Explain OS findings to administrators | explain the attack behind each finding // propose a fix // check after | Admins fix what they understand | Fixes applied by administrators',
      'Sait mobiliser ses connaissances en sécurité des systèmes dans le travail réel : durcissement choisi, techniques d’attaque sur les systèmes comprises, constats expliqués aux administrateurs | Expliquer les constats système aux administrateurs | expliquer l’attaque derrière chaque constat // proposer un correctif // vérifier ensuite | Les administrateurs corrigent ce qu’ils comprennent | Des correctifs appliqués par les administrateurs',
    ],
    [
      'Can master OS internals for security: kernel, memory protections and isolation understood, deep issues diagnosed | Reason about OS internals | understand kernel and memory protections // diagnose deep issues // teach others | Deep knowledge finds what tools miss | Deep issues diagnosed for others',
      'Sait maîtriser le fonctionnement interne des systèmes pour la sécurité : noyau, protections mémoire et isolation compris, problèmes profonds diagnostiqués | Raisonner sur le fonctionnement interne des systèmes | comprendre noyau et protections mémoire // diagnostiquer les problèmes profonds // former les autres | Une connaissance profonde trouve ce que les outils manquent | Des problèmes profonds diagnostiqués pour d’autres',
    ],
    [
      'Can add to OS security knowledge: research, hardening guides or contributions to systems published | Publish OS security knowledge | research and disclose responsibly // publish guides // contribute upstream | Systems run everywhere: improving them protects many | Publications or contributions used by others',
      'Sait enrichir la connaissance en sécurité des systèmes : travaux, guides de durcissement ou contributions aux systèmes publiés | Publier des connaissances en sécurité des systèmes | chercher et divulguer de façon responsable // publier des guides // contribuer en amont | Les systèmes tournent partout : les améliorer protège beaucoup | Des publications ou contributions utilisées par d’autres',
    ],
  ],

  'Pedagogical standards, methodologies and frameworks': [
    [
      'Can name common pedagogical models: Bloom’s taxonomy, constructive alignment, ADDIE and active learning described | Explain common pedagogical models | say what each is for // give an example // keep it short | Models help design learning that works | A short guide to pedagogical models',
      'Sait nommer des modèles pédagogiques courants : taxonomie de Bloom, alignement pédagogique, ADDIE et pédagogie active décrits | Expliquer des modèles pédagogiques courants | dire à quoi sert chacun // donner un exemple // faire court | Les modèles aident à concevoir un apprentissage efficace | Un court guide des modèles pédagogiques',
    ],
    [
      'Can use a model to plan a session: objectives written with action verbs, activities and assessment aligned | Plan a session with a model | write objectives with action verbs // align activities // align assessment | Aligned sessions build the intended skill | A session plan using a model',
      'Sait utiliser un modèle pour préparer une séance : objectifs rédigés avec des verbes d’action, activités et évaluation alignées | Préparer une séance avec un modèle | écrire des objectifs avec des verbes d’action // aligner les activités // aligner l’évaluation | Une séance alignée construit la compétence visée | Un plan de séance fondé sur un modèle',
    ],
    [
      'Can use pedagogical knowledge in real programmes: methods chosen for audiences, courses designed and improved from results | Design courses with pedagogical methods | choose methods for the audience // design with alignment // improve from results | Method beats intuition in course design | Courses improved using results',
      'Sait mobiliser ses connaissances pédagogiques dans des parcours réels : méthodes choisies selon les publics, formations conçues et améliorées selon les résultats | Concevoir des formations avec des méthodes pédagogiques | choisir les méthodes selon le public // concevoir avec alignement // améliorer selon les résultats | La méthode l’emporte sur l’intuition en conception | Des formations améliorées à partir des résultats',
    ],
    [
      'Can master pedagogical frameworks: research on learning applied, frameworks adapted for adults and technical skills | Apply learning research | use evidence on practice and feedback // adapt to adults // evaluate transfer | Learning research shows what really works | Programmes built on learning research',
      'Sait maîtriser les cadres pédagogiques : recherche sur l’apprentissage appliquée, cadres adaptés aux adultes et aux savoir-faire techniques | Appliquer la recherche sur l’apprentissage | s’appuyer sur les preuves sur la pratique et le retour // adapter aux adultes // évaluer le transfert | La recherche sur l’apprentissage montre ce qui fonctionne vraiment | Des parcours fondés sur la recherche sur l’apprentissage',
    ],
    [
      'Can add to pedagogical knowledge: methods or research published, trainers trained | Publish pedagogical methods | publish with evidence // train trainers // share materials | Better pedagogy multiplies through trainers | Methods or research used by other trainers',
      'Sait enrichir la connaissance pédagogique : méthodes ou travaux publiés, formateurs formés | Publier des méthodes pédagogiques | publier avec des preuves // former des formateurs // partager les supports | Une meilleure pédagogie se démultiplie par les formateurs | Des méthodes ou travaux utilisés par d’autres formateurs',
    ],
  ],

  'Penetration testing procedures': [
    [
      'Can describe the procedure of a penetration test: scoping, authorisation, reconnaissance, testing, reporting and clean-up | Describe a pentest procedure | name each phase // say what each needs // note authorisation first | Procedure keeps tests legal and safe | A description of the phases',
      'Sait décrire la procédure d’un test d’intrusion : cadrage, autorisation, reconnaissance, tests, rapport et nettoyage | Décrire la procédure d’un test d’intrusion | nommer chaque phase // dire ce que demande chacune // noter l’autorisation d’abord | La procédure garde les tests légaux et sûrs | Une description des phases',
    ],
    [
      'Can follow the procedure on a test: authorisation checked, scope kept, evidence kept, clean-up done | Follow the pentest procedure | check authorisation and scope // keep evidence // clean up after | Leftover tools or accounts are a risk for the client | A test done by the procedure with clean-up',
      'Sait suivre la procédure lors d’un test : autorisation vérifiée, périmètre respecté, preuves conservées, nettoyage fait | Suivre la procédure de test d’intrusion | vérifier autorisation et périmètre // conserver les preuves // nettoyer ensuite | Des outils ou comptes laissés sont un risque pour le client | Un test réalisé selon la procédure avec nettoyage',
    ],
    [
      'Can use procedure knowledge in real engagements: procedures adapted to the client, critical findings escalated as agreed | Adapt procedures to an engagement | agree contacts and stop rules // escalate critical findings // document deviations | Clients trust testers who follow agreed rules | Engagements run within agreed procedures',
      'Sait mobiliser la connaissance des procédures dans des missions réelles : procédures adaptées au client, constats critiques escaladés comme convenu | Adapter les procédures à une mission | convenir des contacts et règles d’arrêt // escalader les constats critiques // documenter les écarts | Les clients font confiance aux testeurs qui suivent les règles convenues | Des missions menées selon les procédures convenues',
    ],
    [
      'Can master procedures for complex tests: red team, cloud or OT test procedures designed with risk controls | Design procedures for complex tests | add risk controls // plan for incidents during tests // review after | Complex targets need extra safety | Complex tests run without incident',
      'Sait maîtriser les procédures de tests complexes : procédures de red team, de tests cloud ou OT conçues avec maîtrise des risques | Concevoir les procédures de tests complexes | ajouter des maîtrises de risque // prévoir les incidents pendant les tests // faire un retour après | Les cibles complexes demandent une sûreté renforcée | Des tests complexes menés sans incident',
    ],
    [
      'Can add to pentest procedures: methodologies published or contributed to, testers trained | Contribute to pentest methodologies | contribute to open methodologies // publish procedures // train testers | Shared procedures raise the profession’s quality | Contributions used by other testers',
      'Sait enrichir les procédures de test d’intrusion : méthodologies publiées ou enrichies, testeurs formés | Contribuer aux méthodologies de test d’intrusion | contribuer aux méthodologies ouvertes // publier des procédures // former des testeurs | Des procédures partagées élèvent la qualité du métier | Des contributions utilisées par d’autres testeurs',
    ],
  ],

  'Penetration testing standards, methodologies and frameworks': [
    [
      'Can name the main pentest references: PTES, OWASP WSTG, OSSTMM, NIST SP 800-115 and PASSI described | Explain pentest references | say what each covers // say when it fits // keep it short | References make tests comparable and complete | A short guide to pentest references',
      'Sait nommer les principaux référentiels de test d’intrusion : PTES, OWASP WSTG, OSSTMM, NIST SP 800-115 et PASSI décrits | Expliquer les référentiels de test d’intrusion | dire ce que couvre chacun // dire quand il convient // faire court | Les référentiels rendent les tests comparables et complets | Un court guide des référentiels de test',
    ],
    [
      'Can follow a reference during a test: test cases from the reference covered, coverage noted in the report | Follow a reference during a test | use its test cases // note what was covered // note what was not | Coverage shows what a test really checked | A report with coverage against the reference',
      'Sait suivre un référentiel pendant un test : cas de test du référentiel couverts, couverture notée dans le rapport | Suivre un référentiel pendant un test | utiliser ses cas de test // noter ce qui a été couvert // noter ce qui ne l’a pas été | La couverture montre ce qu’un test a vraiment vérifié | Un rapport avec la couverture au regard du référentiel',
    ],
    [
      'Can use references in real work: the right reference chosen per target, methodology explained to clients | Choose references per target | match reference to target type // explain the method to clients // stick to it | Clients understand tests better with a known method | Engagements with a justified methodology',
      'Sait mobiliser les référentiels dans le travail réel : bon référentiel choisi selon la cible, méthodologie expliquée aux clients | Choisir les référentiels selon la cible | rapprocher référentiel et type de cible // expliquer la méthode aux clients // s’y tenir | Les clients comprennent mieux un test fondé sur une méthode connue | Des missions avec une méthodologie justifiée',
    ],
    [
      'Can master pentest frameworks: qualification schemes like PASSI met, frameworks combined for complex tests | Meet qualification schemes | align methods with the scheme // keep evidence // pass audits | Qualification is required for many clients | A qualification obtained or audit passed',
      'Sait maîtriser les cadres de test d’intrusion : dispositifs de qualification comme PASSI tenus, cadres combinés pour des tests complexes | Tenir les dispositifs de qualification | aligner les méthodes sur le dispositif // conserver les preuves // réussir les audits | La qualification est exigée par de nombreux clients | Une qualification obtenue ou un audit réussi',
    ],
    [
      'Can shape pentest standards: contributions to OWASP or qualification schemes, testers trained | Contribute to pentest standards | contribute to OWASP projects // comment on schemes // train testers | Standards improve with practitioners | Contributions adopted in standards or schemes',
      'Sait faire évoluer les référentiels de test d’intrusion : contributions à l’OWASP ou aux dispositifs de qualification, testeurs formés | Contribuer aux référentiels de test d’intrusion | contribuer aux projets OWASP // commenter les dispositifs // former des testeurs | Les référentiels progressent avec les praticiens | Des contributions retenues dans des référentiels ou dispositifs',
    ],
  ],

  'Penetration testing tools': [
    [
      'Can name the main pentest tools and what each does: Nmap, Burp Suite, Metasploit, BloodHound and others | Explain pentest tools | say what each does // say in which phase // name its risks | Knowing the tools comes before using them safely | A sheet of pentest tools',
      'Sait nommer les principaux outils de test d’intrusion et leur rôle : Nmap, Burp Suite, Metasploit, BloodHound et autres | Expliquer les outils de test d’intrusion | dire ce que fait chacun // dire dans quelle phase // nommer ses risques | Connaître les outils précède leur usage sûr | Une fiche des outils de test',
    ],
    [
      'Can use common tools on a lab or small scope: tools run with safe options, output read correctly | Use pentest tools safely | start with safe options // read output carefully // verify findings | Misread output leads to false findings | Tool output read and verified',
      'Sait utiliser les outils courants sur un labo ou un petit périmètre : outils lancés avec des options sûres, sorties lues correctement | Utiliser les outils de test sans risque | commencer par des options sûres // lire attentivement la sortie // vérifier les constats | Une sortie mal lue mène à de faux constats | Une sortie d’outil lue et vérifiée',
    ],
    [
      'Can use tool knowledge in real tests: right tool per phase, tuned to the target, limits known | Choose and tune tools per target | pick the tool per phase // tune for the target // know what it misses | Tuned tools find more and break less | Tests run with tuned tools',
      'Sait mobiliser la connaissance des outils dans des tests réels : bon outil par phase, réglé selon la cible, limites connues | Choisir et régler les outils selon la cible | choisir l’outil par phase // le régler pour la cible // savoir ce qu’il manque | Des outils réglés trouvent plus et cassent moins | Des tests menés avec des outils réglés',
    ],
    [
      'Can master pentest tooling: tools extended or written, evasion understood, tooling chosen for red team work | Extend tools for hard targets | know tool internals // write extensions // test safely | Standard tools miss non-standard targets | Custom tooling used in engagements',
      'Sait maîtriser l’outillage de test : outils étendus ou écrits, évasion comprise, outillage choisi pour la red team | Étendre les outils pour les cibles difficiles | connaître le fonctionnement interne // écrire des extensions // tester sans risque | Les outils standards ratent les cibles non standards | Un outillage sur mesure utilisé en mission',
    ],
    [
      'Can add to pentest tooling: tools published or major contributions used by testers | Publish pentest tools | publish and document // maintain // consider misuse | Good tools raise every tester’s level | Tools used by other testers',
      'Sait enrichir l’outillage de test : outils publiés ou contributions majeures utilisés par des testeurs | Publier des outils de test d’intrusion | publier et documenter // maintenir // considérer les détournements | De bons outils élèvent le niveau de chaque testeur | Des outils utilisés par d’autres testeurs',
    ],
  ],

  'Privacy impact assessment standards, methodologies and frameworks': [
    [
      'Can explain what a privacy impact assessment is and when it is required: GDPR article 35, CNIL lists, ISO/IEC 29134 | Explain privacy impact assessments | say when they are required // name the steps // name the references | Assessments are required for risky processing | A short explanation with references',
      'Sait expliquer ce qu’est une analyse d’impact relative à la protection des données et quand elle est requise : article 35 du RGPD, listes de la CNIL, ISO/IEC 29134 | Expliquer les analyses d’impact | dire quand elles sont requises // nommer les étapes // nommer les références | Les analyses sont requises pour les traitements à risque | Une courte explication avec références',
    ],
    [
      'Can tell whether a processing needs an assessment: criteria checked, decision recorded | Screen a processing for an assessment | check the criteria // record the decision // ask the DPO when unsure | Missing a required assessment is a breach | A screening recorded for a processing',
      'Sait dire si un traitement demande une analyse : critères vérifiés, décision consignée | Examiner si un traitement demande une analyse | vérifier les critères // consigner la décision // demander au DPO en cas de doute | Oublier une analyse requise est un manquement | Un examen consigné pour un traitement',
    ],
    [
      'Can use assessment methods in real work: assessments carried out with a method and tool, reviewed when things change | Carry out assessments with a method | follow the method // use a recognised tool // review on change | A method makes assessments consistent | Assessments completed and reviewed',
      'Sait mobiliser les méthodes d’analyse dans le travail réel : analyses réalisées avec une méthode et un outil, revues en cas de changement | Réaliser des analyses avec une méthode | suivre la méthode // utiliser un outil reconnu // revoir en cas de changement | Une méthode rend les analyses cohérentes | Des analyses réalisées et revues',
    ],
    [
      'Can master assessment frameworks: methods compared and adapted, high-risk cases and regulator consultation handled | Handle high-risk assessments | adapt methods to the case // consult the regulator when needed // get risks accepted | High-risk processing needs extra care | High-risk assessments accepted',
      'Sait maîtriser les cadres d’analyse : méthodes comparées et adaptées, cas à haut risque et consultation de l’autorité traités | Traiter les analyses à haut risque | adapter les méthodes au cas // consulter l’autorité quand c’est requis // faire accepter les risques | Les traitements à haut risque demandent un soin particulier | Des analyses à haut risque acceptées',
    ],
    [
      'Can add to assessment methods: methods, templates or guidance published or contributed | Contribute to assessment methods | publish templates // contribute to guidance // train assessors | Good methods make assessments useful | Methods or templates adopted by others',
      'Sait enrichir les méthodes d’analyse : méthodes, modèles ou guides publiés ou enrichis | Contribuer aux méthodes d’analyse | publier des modèles // contribuer aux guides // former des évaluateurs | De bonnes méthodes rendent les analyses utiles | Des méthodes ou modèles adoptés par d’autres',
    ],
  ],

  'Privacy-by-design standards, methodologies and frameworks': [
    [
      'Can explain privacy by design and by default: the principles, GDPR article 25 and ISO 31700 named | Explain privacy by design | name the principles // say what the law requires // give an example | Privacy built in costs less than privacy added | A short explanation of the principles',
      'Sait expliquer la protection des données dès la conception et par défaut : principes, article 25 du RGPD et ISO 31700 nommés | Expliquer la protection dès la conception | nommer les principes // dire ce qu’exige le droit // donner un exemple | Une protection intégrée coûte moins qu’une protection ajoutée | Une courte explication des principes',
    ],
    [
      'Can check a feature against the principles at work: minimal data, defaults, retention and transparency reviewed | Check a feature against privacy principles | check data minimisation // check defaults // check retention | Defaults decide what most users get | A feature review with gaps noted',
      'Sait vérifier une fonctionnalité au regard des principes au travail : données minimales, réglages par défaut, conservation et transparence revus | Vérifier une fonctionnalité au regard des principes | vérifier la minimisation // vérifier les réglages par défaut // vérifier la conservation | Les réglages par défaut décident de ce que reçoivent la plupart des utilisateurs | Une revue de fonctionnalité avec manques notés',
    ],
    [
      'Can use the frameworks in real projects: privacy requirements added from the start, design choices documented | Build privacy into a project | add privacy requirements early // document design choices // check before release | Fixing privacy late is costly | Projects released with privacy built in',
      'Sait mobiliser les cadres dans des projets réels : exigences de protection ajoutées dès le départ, choix de conception documentés | Intégrer la protection des données à un projet | ajouter tôt les exigences // documenter les choix de conception // vérifier avant la mise en service | Corriger tard la protection des données coûte cher | Des projets mis en service avec la protection intégrée',
    ],
    [
      'Can master privacy by design: patterns and engineering methods applied in complex systems, trade-offs reasoned | Apply privacy engineering methods | use privacy patterns // reason about trade-offs // review designs | Complex systems need engineering, not checklists | Complex designs reviewed with privacy patterns',
      'Sait maîtriser la protection dès la conception : modèles et méthodes d’ingénierie appliqués à des systèmes complexes, arbitrages raisonnés | Appliquer les méthodes d’ingénierie de la vie privée | utiliser des modèles de protection // raisonner sur les arbitrages // revoir les conceptions | Les systèmes complexes demandent de l’ingénierie, pas des listes | Des conceptions complexes revues avec des modèles de protection',
    ],
    [
      'Can add to privacy by design: patterns, standards contributions or guidance published | Contribute to privacy by design | publish patterns // contribute to standards // teach engineers | Shared patterns help every project | Contributions used by others',
      'Sait enrichir la protection dès la conception : modèles, contributions aux normes ou guides publiés | Contribuer à la protection dès la conception | publier des modèles // contribuer aux normes // former des ingénieurs | Des modèles partagés aident chaque projet | Des contributions utilisées par d’autres',
    ],
  ],

  'Privacy-Enhancing Technologies (PET)': [
    [
      'Can name common privacy-enhancing technologies and what each does: pseudonymisation, encryption, anonymisation, differential privacy | Explain privacy-enhancing technologies | say what each protects // say its limits // give an example | Each PET protects in a different way | A sheet of PETs with limits',
      'Sait nommer les technologies de protection de la vie privée courantes et leur rôle : pseudonymisation, chiffrement, anonymisation, confidentialité différentielle | Expliquer les technologies de protection de la vie privée | dire ce que protège chacune // dire ses limites // donner un exemple | Chaque PET protège d’une façon différente | Une fiche des PET avec leurs limites',
    ],
    [
      'Can protect a dataset with a simple technique at work: pseudonymised and anonymised data told apart, technique applied correctly | Apply a simple PET correctly | know pseudonymisation is not anonymisation // apply the technique // check re-identification risk | Pseudonymised data is still personal data | A dataset protected correctly',
      'Sait protéger un jeu de données avec une technique simple au travail : données pseudonymisées et anonymisées distinguées, technique appliquée correctement | Appliquer correctement une PET simple | savoir que pseudonymiser n’est pas anonymiser // appliquer la technique // vérifier le risque de réidentification | Des données pseudonymisées restent des données personnelles | Un jeu de données protégé correctement',
    ],
    [
      'Can use PET knowledge in real projects: the right technology chosen for a use case, its effect checked | Choose a PET for a use case | match technology to need // check utility is kept // check protection holds | The wrong PET gives false protection | A PET chosen and checked in a project',
      'Sait mobiliser la connaissance des PET dans des projets réels : bonne technologie choisie pour un cas d’usage, effet vérifié | Choisir une PET pour un cas d’usage | rapprocher technologie et besoin // vérifier que l’utilité est préservée // vérifier que la protection tient | La mauvaise PET donne une fausse protection | Une PET choisie et vérifiée dans un projet',
    ],
    [
      'Can master advanced PETs: homomorphic encryption, secure computation or federated learning assessed for real needs | Assess advanced PETs | understand how they work // weigh cost and maturity // pilot where useful | Advanced PETs promise much but cost much | Assessments of advanced PETs used in decisions',
      'Sait maîtriser les PET avancées : chiffrement homomorphe, calcul sécurisé ou apprentissage fédéré évalués pour des besoins réels | Évaluer les PET avancées | comprendre leur fonctionnement // peser coût et maturité // piloter là où c’est utile | Les PET avancées promettent beaucoup mais coûtent beaucoup | Des évaluations de PET avancées utilisées dans des décisions',
    ],
    [
      'Can add to PET knowledge: research, evaluations or open implementations published | Publish PET research | publish evaluations // contribute implementations // teach | PETs mature through shared research | Research or implementations used by others',
      'Sait enrichir la connaissance des PET : travaux, évaluations ou implémentations ouvertes publiés | Publier des travaux sur les PET | publier des évaluations // contribuer des implémentations // enseigner | Les PET mûrissent par la recherche partagée | Des travaux ou implémentations utilisés par d’autres',
    ],
  ],

  'Resource management': [
    [
      'Can explain how resources are managed: budget, people, time and tools, with basic planning and tracking | Explain resource management | name the resources // describe planning // describe tracking | Security runs on limited resources | A short explanation of resource management',
      'Sait expliquer comment se gèrent les ressources : budget, personnes, temps et outils, avec planification et suivi de base | Expliquer la gestion des ressources | nommer les ressources // décrire la planification // décrire le suivi | La sécurité fonctionne avec des ressources limitées | Une courte explication de la gestion des ressources',
    ],
    [
      'Can track resources for a task or team: time, budget or licences tracked, overruns flagged | Track resources for a team | update on a fixed rhythm // flag overruns early // keep it shared | Overruns found late are hard to fix | A tracking sheet kept current',
      'Sait suivre les ressources d’une tâche ou d’une équipe : temps, budget ou licences suivis, dépassements signalés | Suivre les ressources d’une équipe | mettre à jour à rythme fixe // signaler tôt les dépassements // garder le suivi partagé | Un dépassement découvert tard est difficile à corriger | Un tableau de suivi tenu à jour',
    ],
    [
      'Can use resource knowledge in real decisions: resources allocated by risk and value, requests justified | Allocate resources by risk and value | rank needs by risk // justify requests // review allocation | Resources follow priorities only when someone decides | Allocations justified and approved',
      'Sait mobiliser la connaissance des ressources dans des décisions réelles : ressources réparties selon le risque et la valeur, demandes justifiées | Répartir les ressources selon le risque et la valeur | classer les besoins par risque // justifier les demandes // revoir la répartition | Les ressources ne suivent les priorités que si quelqu’un décide | Des répartitions justifiées et approuvées',
    ],
    [
      'Can master resource management: constrained budgets optimised, sourcing choices (in-house, providers, pooling) made | Optimise constrained resources | measure value per spend // choose in-house or provider // pool where it helps | Smart sourcing stretches budgets | Savings achieved with risk stable',
      'Sait maîtriser la gestion des ressources : budgets contraints optimisés, choix de sourcing (interne, prestataires, mutualisation) faits | Optimiser des ressources contraintes | mesurer la valeur de chaque dépense // choisir interne ou prestataire // mutualiser quand cela aide | Un sourcing avisé étire les budgets | Des économies obtenues à risque stable',
    ],
    [
      'Can add to resource management practice: models for budgeting or pooling security resources shared | Share resource management models | share budgeting models // share pooling models // advise peers | Shared models help smaller organisations | Models adopted by other organisations',
      'Sait enrichir la pratique de gestion des ressources : modèles de budgétisation ou de mutualisation des ressources de sécurité partagés | Partager des modèles de gestion des ressources | partager des modèles de budget // partager des modèles de mutualisation // conseiller les pairs | Des modèles partagés aident les petites organisations | Des modèles adoptés par d’autres organisations',
    ],
  ],

  'Responsible information disclosure procedures': [
    [
      'Can explain responsible disclosure: report to the vendor, agreed delay, coordinated publication, CVE assignment | Explain responsible disclosure | name the steps // say why delays exist // name who coordinates | Disclosure done badly harms users | A short explanation of the process',
      'Sait expliquer la divulgation responsable : signalement à l’éditeur, délai convenu, publication coordonnée, attribution d’un CVE | Expliquer la divulgation responsable | nommer les étapes // dire pourquoi il y a des délais // nommer qui coordonne | Une divulgation mal faite nuit aux utilisateurs | Une courte explication du processus',
    ],
    [
      'Can report a vulnerability correctly: the right contact found (security.txt, programme), clear report sent, delay respected | Report a vulnerability responsibly | find the right contact // write a clear report // respect the delay | A clear report gets a fix faster | A vulnerability reported and acknowledged',
      'Sait signaler correctement une vulnérabilité : bon contact trouvé (security.txt, programme), rapport clair envoyé, délai respecté | Signaler une vulnérabilité de façon responsable | trouver le bon contact // écrire un rapport clair // respecter le délai | Un rapport clair obtient un correctif plus vite | Une vulnérabilité signalée et accusée de réception',
    ],
    [
      'Can run disclosure for an organisation: a policy and channel set up, reports triaged and fixed, reporters credited | Run a disclosure programme | publish a policy and contact // triage and fix // credit reporters | Organisations without a channel learn about flaws from attackers | A disclosure channel running with reports handled',
      'Sait piloter la divulgation pour une organisation : politique et canal mis en place, signalements triés et corrigés, auteurs crédités | Piloter un programme de divulgation | publier une politique et un contact // trier et corriger // créditer les auteurs | Les organisations sans canal apprennent les failles par les attaquants | Un canal de divulgation actif avec signalements traités',
    ],
    [
      'Can master disclosure in hard cases: multi-vendor coordination, unresponsive vendors or active exploitation handled with CERTs | Coordinate complex disclosures | involve a CERT when needed // coordinate vendors // handle active exploitation | Complex cases can leave users exposed | Complex disclosures coordinated to a fix',
      'Sait maîtriser la divulgation dans les cas difficiles : coordination multi-éditeurs, éditeurs muets ou exploitation active traitées avec les CERT | Coordonner des divulgations complexes | associer un CERT au besoin // coordonner les éditeurs // traiter l’exploitation active | Les cas complexes peuvent laisser les utilisateurs exposés | Des divulgations complexes coordonnées jusqu’au correctif',
    ],
    [
      'Can shape disclosure practice: policies, guidance or national schemes contributed to | Shape disclosure practice | contribute to guidance // advise on policies // share cases | Clear disclosure rules protect reporters and users | Contributions to disclosure policies or schemes',
      'Sait faire évoluer la pratique de divulgation : politiques, guides ou dispositifs nationaux enrichis | Faire évoluer la pratique de divulgation | contribuer aux guides // conseiller sur les politiques // partager des cas | Des règles claires protègent ceux qui signalent et les utilisateurs | Des contributions à des politiques ou dispositifs de divulgation',
    ],
  ],

  'Risk management recommendations and best practices': [
    [
      'Can name the main risk management practices: owners named, regular reviews, appetite set, treatments followed up | Explain risk management practices | name each practice // say why it matters // give an example | Practices keep risk management alive | A short guide to practices',
      'Sait nommer les principales pratiques de gestion des risques : propriétaires nommés, revues régulières, appétence fixée, traitements suivis | Expliquer les pratiques de gestion des risques | nommer chaque pratique // dire pourquoi elle compte // donner un exemple | Les pratiques gardent la gestion des risques vivante | Un court guide des pratiques',
    ],
    [
      'Can apply these practices on a scope: risks reviewed on time, owners consulted, treatments tracked | Apply risk practices on a scope | review on schedule // consult owners // track treatments | Unreviewed risks drift out of date | A scope with risks reviewed and tracked',
      'Sait appliquer ces pratiques sur un périmètre : risques revus à temps, propriétaires consultés, traitements suivis | Appliquer les pratiques de risque sur un périmètre | revoir selon le calendrier // consulter les propriétaires // suivre les traitements | Des risques non revus deviennent obsolètes | Un périmètre aux risques revus et suivis',
    ],
    [
      'Can use best practices in real work: practices adapted to the organisation, risk culture supported | Adapt risk practices to the organisation | keep it light enough to use // support risk culture // report clearly | Heavy processes get bypassed | Risk practices adopted across teams',
      'Sait mobiliser les bonnes pratiques dans le travail réel : pratiques adaptées à l’organisation, culture du risque soutenue | Adapter les pratiques de risque à l’organisation | rester assez léger pour être utilisé // soutenir la culture du risque // rendre compte clairement | Les processus lourds sont contournés | Des pratiques de risque adoptées par les équipes',
    ],
    [
      'Can master risk practices: practices from several sources weighed, integrated with enterprise risk, leaders advised | Integrate cyber risk practices with enterprise risk | align with enterprise risk // weigh sources // advise leaders | Cyber risk must speak the language of other risks | Practices integrated with enterprise risk',
      'Sait maîtriser les pratiques de risque : pratiques de plusieurs sources pesées, intégrées à la gestion globale des risques, direction conseillée | Intégrer les pratiques de risque cyber à la gestion globale | aligner sur la gestion globale des risques // peser les sources // conseiller la direction | Le risque cyber doit parler la langue des autres risques | Des pratiques intégrées à la gestion globale des risques',
    ],
    [
      'Can add to risk best practices: guidance written or contributed, adopted by peers | Contribute to risk guidance | base it on practice // contribute to guidance // train risk managers | Good guidance helps every organisation decide | Guidance adopted by peers',
      'Sait enrichir les bonnes pratiques de risque : recommandations rédigées ou apportées, adoptées par des pairs | Contribuer aux recommandations sur le risque | s’appuyer sur la pratique // contribuer aux guides // former des gestionnaires de risques | De bonnes recommandations aident chaque organisation à décider | Des recommandations adoptées par des pairs',
    ],
  ],

  'Risk management standards, methodologies and frameworks': [
    [
      'Can name the main risk standards and methods: ISO 31000, ISO/IEC 27005, EBIOS RM, NIST SP 800-30, FAIR | Explain risk standards and methods | say what each covers // say when it fits // keep it short | Methods make risk work repeatable | A short guide to risk methods',
      'Sait nommer les principales normes et méthodes de risque : ISO 31000, ISO/IEC 27005, EBIOS RM, NIST SP 800-30, FAIR | Expliquer les normes et méthodes de risque | dire ce que couvre chacune // dire quand elle convient // faire court | Les méthodes rendent le travail sur le risque reproductible | Un court guide des méthodes de risque',
    ],
    [
      'Can follow a method in a risk workshop: steps, scales and deliverables of the method used | Follow a risk method in a workshop | follow its steps // use its scales // produce its deliverables | Following the method makes results defensible | Workshop deliverables in the method’s format',
      'Sait suivre une méthode lors d’un atelier de risque : étapes, échelles et livrables de la méthode utilisés | Suivre une méthode de risque en atelier | suivre ses étapes // utiliser ses échelles // produire ses livrables | Suivre la méthode rend les résultats défendables | Des livrables d’atelier au format de la méthode',
    ],
    [
      'Can use methods in real work: the right method chosen for the need, applied fully, explained to stakeholders | Choose the right risk method | match method to need // apply it fully // explain it to stakeholders | Each method suits different questions | Risk studies with a justified method',
      'Sait mobiliser les méthodes dans le travail réel : bonne méthode choisie selon le besoin, appliquée entièrement, expliquée aux parties prenantes | Choisir la bonne méthode de risque | rapprocher méthode et besoin // l’appliquer entièrement // l’expliquer aux parties prenantes | Chaque méthode convient à des questions différentes | Des études de risque avec une méthode justifiée',
    ],
    [
      'Can master risk methods: qualitative and quantitative methods combined, methods tailored for complex organisations | Combine qualitative and quantitative methods | use each where it fits // tailor to the organisation // check consistency | Combined methods give richer decisions | Tailored methods used across the organisation',
      'Sait maîtriser les méthodes de risque : méthodes qualitatives et quantitatives combinées, méthodes adaptées aux organisations complexes | Combiner méthodes qualitatives et quantitatives | utiliser chacune là où elle convient // adapter à l’organisation // vérifier la cohérence | Des méthodes combinées enrichissent les décisions | Des méthodes adaptées utilisées dans toute l’organisation',
    ],
    [
      'Can shape risk methods: contributions to standards or methods like EBIOS RM, practitioners trained | Contribute to risk methods | bring field cases // contribute to revisions // train practitioners | Methods improve with practice | Contributions adopted in methods or standards',
      'Sait faire évoluer les méthodes de risque : contributions aux normes ou à des méthodes comme EBIOS RM, praticiens formés | Contribuer aux méthodes de risque | apporter des cas de terrain // contribuer aux révisions // former des praticiens | Les méthodes progressent avec la pratique | Des contributions retenues dans des méthodes ou normes',
    ],
  ],

  'Risk management tools': [
    [
      'Can name common risk tools and what each does: risk registers, GRC platforms, EBIOS tools, quantification tools | Explain risk tools | say what each does // say who uses it // name one example | Tools support the method, not replace it | A sheet of risk tools',
      'Sait nommer les outils de risque courants et leur rôle : registres de risques, plateformes GRC, outils EBIOS, outils de quantification | Expliquer les outils de risque | dire ce que fait chacun // dire qui l’utilise // donner un exemple | Les outils servent la méthode, ils ne la remplacent pas | Une fiche des outils de risque',
    ],
    [
      'Can use the organisation’s risk tool: risks entered, updated and reported correctly | Use the risk tool | enter risks completely // update them on time // run reports | A tool is only as good as its data | Risks kept current in the tool',
      'Sait utiliser l’outil de risque de l’organisation : risques saisis, mis à jour et restitués correctement | Utiliser l’outil de risque | saisir les risques complètement // les mettre à jour à temps // lancer les rapports | Un outil ne vaut que par ses données | Des risques tenus à jour dans l’outil',
    ],
    [
      'Can use tool knowledge in real work: tool configured for the organisation’s method, reports useful to owners | Configure a risk tool for the method | set scales and workflows // design useful reports // train users | A badly configured tool gets abandoned | A tool configured and used by owners',
      'Sait mobiliser la connaissance des outils dans le travail réel : outil configuré selon la méthode de l’organisation, rapports utiles aux propriétaires | Configurer un outil de risque selon la méthode | régler échelles et circuits // concevoir des rapports utiles // former les utilisateurs | Un outil mal configuré est abandonné | Un outil configuré et utilisé par les propriétaires',
    ],
    [
      'Can master risk tooling: tools chosen and integrated with other systems, quantification tools used well | Integrate risk tools | connect to asset and vulnerability data // use quantification well // keep data quality | Integrated data keeps risks current | Risk tooling integrated with other systems',
      'Sait maîtriser l’outillage de risque : outils choisis et intégrés aux autres systèmes, outils de quantification bien utilisés | Intégrer les outils de risque | relier aux données d’actifs et de vulnérabilités // bien utiliser la quantification // tenir la qualité des données | Des données intégrées gardent les risques à jour | Un outillage de risque intégré aux autres systèmes',
    ],
    [
      'Can add to risk tooling: tools, models or open resources published | Publish risk tools or models | publish models // contribute to open tools // teach their use | Shared tools lower the cost of risk work | Tools or models used by others',
      'Sait enrichir l’outillage de risque : outils, modèles ou ressources ouvertes publiés | Publier des outils ou modèles de risque | publier des modèles // contribuer aux outils ouverts // enseigner leur usage | Des outils partagés réduisent le coût du travail sur le risque | Des outils ou modèles utilisés par d’autres',
    ],
  ],

  'Secure coding recommendations and best practices': [
    [
      'Can name the main secure coding practices: input validation, output encoding, parameterised queries, secrets out of code | Explain secure coding practices | say what each prevents // give a code example // keep it short | Most flaws come from a few bad habits | A sheet of practices with examples',
      'Sait nommer les principales pratiques de codage sécurisé : validation des entrées, encodage des sorties, requêtes paramétrées, secrets hors du code | Expliquer les pratiques de codage sécurisé | dire ce que prévient chacune // donner un exemple de code // faire court | La plupart des failles viennent de quelques mauvaises habitudes | Une fiche des pratiques avec exemples',
    ],
    [
      'Can apply these practices in daily code: practices used while coding, their absence spotted in reviews | Apply and check secure coding practices | apply them while coding // check them in reviews // explain fixes | Habits prevent flaws better than late tests | Reviews pointing out missing practices',
      'Sait appliquer ces pratiques dans son code au quotidien : pratiques utilisées en codant, leur absence repérée en revue | Appliquer et vérifier les pratiques de codage sécurisé | les appliquer en codant // les vérifier en revue // expliquer les correctifs | Les habitudes préviennent mieux les failles que les tests tardifs | Des revues signalant les pratiques manquantes',
    ],
    [
      'Can use best practices in real projects: coding standards set for a team, checks automated, developers coached | Set secure coding standards for a team | write a short standard // automate checks // coach developers | Standards work when checked automatically | A team standard with automated checks',
      'Sait mobiliser les bonnes pratiques dans des projets réels : règles de codage fixées pour une équipe, contrôles automatisés, développeurs accompagnés | Fixer des règles de codage sécurisé pour une équipe | écrire une règle courte // automatiser les contrôles // accompagner les développeurs | Les règles fonctionnent quand elles sont vérifiées automatiquement | Une règle d’équipe avec contrôles automatisés',
    ],
    [
      'Can master secure coding: language-specific pitfalls known, practices for complex systems defined | Define practices for complex systems | know language pitfalls // define practices per stack // review hard cases | Each stack has its own traps | Practices defined per stack and applied',
      'Sait maîtriser le codage sécurisé : pièges propres aux langages connus, pratiques définies pour des systèmes complexes | Définir des pratiques pour des systèmes complexes | connaître les pièges des langages // définir des pratiques par technologie // revoir les cas difficiles | Chaque technologie a ses pièges | Des pratiques définies par technologie et appliquées',
    ],
    [
      'Can add to secure coding guidance: guides or rules published, contributions to OWASP or language communities | Contribute to secure coding guidance | publish guides // contribute to OWASP // teach developers | Guidance spreads through developers | Guidance used by other teams',
      'Sait enrichir les recommandations de codage sécurisé : guides ou règles publiés, contributions à l’OWASP ou aux communautés de langages | Contribuer aux recommandations de codage sécurisé | publier des guides // contribuer à l’OWASP // former des développeurs | Les recommandations se diffusent par les développeurs | Des recommandations utilisées par d’autres équipes',
    ],
  ],

  'Secure development lifecycle': [
    [
      'Can describe a secure development lifecycle: security activities at each phase, from requirements to maintenance | Describe a secure lifecycle | name activities per phase // say what each catches // give examples | Security at every phase catches flaws early | A description of the lifecycle',
      'Sait décrire un cycle de développement sécurisé : activités de sécurité à chaque phase, des exigences à la maintenance | Décrire un cycle de développement sécurisé | nommer les activités par phase // dire ce que chacune attrape // donner des exemples | La sécurité à chaque phase attrape les failles tôt | Une description du cycle',
    ],
    [
      'Can take part in the lifecycle at work: threat model, code review or security test done at the right phase | Do a lifecycle activity at the right time | know the current phase // do the matching activity // record results | Each activity has its moment | Activities done at the right phase',
      'Sait participer au cycle au travail : modélisation des menaces, revue de code ou test de sécurité réalisés à la bonne phase | Réaliser une activité du cycle au bon moment | connaître la phase en cours // réaliser l’activité correspondante // consigner les résultats | Chaque activité a son moment | Des activités réalisées à la bonne phase',
    ],
    [
      'Can use lifecycle knowledge in real projects: activities built into the team’s process and pipeline, results tracked | Build security into the team process | add activities to the process // automate in the pipeline // track results | Security outside the process gets skipped | A pipeline with security activities',
      'Sait mobiliser la connaissance du cycle dans des projets réels : activités intégrées au processus et à la chaîne de l’équipe, résultats suivis | Intégrer la sécurité au processus de l’équipe | ajouter les activités au processus // automatiser dans la chaîne // suivre les résultats | La sécurité hors du processus est sautée | Une chaîne avec des activités de sécurité',
    ],
    [
      'Can master secure lifecycles: frameworks like OWASP SAMM or NIST SSDF applied, maturity raised across teams | Raise lifecycle maturity across teams | assess with SAMM or SSDF // set targets // support teams | Maturity varies widely between teams | Maturity measured and raised across teams',
      'Sait maîtriser les cycles sécurisés : cadres comme OWASP SAMM ou NIST SSDF appliqués, maturité relevée dans les équipes | Relever la maturité du cycle dans les équipes | évaluer avec SAMM ou SSDF // fixer des cibles // accompagner les équipes | La maturité varie fortement entre équipes | Une maturité mesurée et relevée dans les équipes',
    ],
    [
      'Can add to secure lifecycle practice: frameworks contributed to, practices published, teams trained | Contribute to secure lifecycle frameworks | contribute to SAMM or SSDF // publish practices // train teams | Shared frameworks help every team | Contributions used by others',
      'Sait enrichir la pratique du cycle sécurisé : cadres enrichis, pratiques publiées, équipes formées | Contribuer aux cadres de cycle sécurisé | contribuer à SAMM ou SSDF // publier des pratiques // former des équipes | Des cadres partagés aident chaque équipe | Des contributions utilisées par d’autres',
    ],
  ],

  'Secure Operation Centres (SOCs) operation': [
    [
      'Can explain how a SOC works: tiers, shifts, tools, playbooks and escalation described | Explain how a SOC works | name tiers and roles // describe tools // describe escalation | Knowing the flow speeds up every alert | A short description of a SOC',
      'Sait expliquer le fonctionnement d’un SOC : niveaux, équipes de quart, outils, playbooks et escalade décrits | Expliquer le fonctionnement d’un SOC | nommer niveaux et rôles // décrire les outils // décrire l’escalade | Connaître le circuit accélère chaque alerte | Une courte description d’un SOC',
    ],
    [
      'Can work within a SOC’s operation: shifts, playbooks and hand-overs followed, metrics understood | Work within SOC operations | follow playbooks // do clean hand-overs // know the metrics | A SOC fails at hand-overs | Shifts with clean hand-overs',
      'Sait travailler dans le fonctionnement d’un SOC : quarts, playbooks et passations suivis, indicateurs compris | Travailler dans le fonctionnement d’un SOC | suivre les playbooks // faire des passations propres // connaître les indicateurs | Un SOC échoue aux passations | Des quarts avec passations propres',
    ],
    [
      'Can use SOC knowledge in real work: playbooks, metrics or use cases improved, service to the business measured | Improve SOC operations | improve playbooks // choose useful metrics // add use cases from risks | A SOC is judged on what it catches | Playbooks or use cases improved with metrics',
      'Sait mobiliser la connaissance du SOC dans le travail réel : playbooks, indicateurs ou cas d’usage améliorés, service rendu au métier mesuré | Améliorer le fonctionnement du SOC | améliorer les playbooks // choisir des indicateurs utiles // ajouter des cas d’usage à partir des risques | Un SOC est jugé sur ce qu’il détecte | Des playbooks ou cas d’usage améliorés avec indicateurs',
    ],
    [
      'Can master SOC operation: SOC designed or reshaped, sourcing decided, maturity assessed (SOC-CMM) and raised | Design or reshape a SOC | define services // decide in-house or provider // assess and raise maturity | SOC design decides what it can see | A SOC designed or assessed with maturity raised',
      'Sait maîtriser le fonctionnement d’un SOC : SOC conçu ou réorganisé, sourcing décidé, maturité évaluée (SOC-CMM) et relevée | Concevoir ou réorganiser un SOC | définir les services // décider interne ou prestataire // évaluer et relever la maturité | La conception du SOC décide de ce qu’il peut voir | Un SOC conçu ou évalué avec maturité relevée',
    ],
    [
      'Can add to SOC practice: models, use case libraries or methods published, SOC leads mentored | Share SOC practice | publish use cases // share models // mentor SOC leads | Shared practice helps SOCs mature faster | Use cases or models used by other SOCs',
      'Sait enrichir la pratique des SOC : modèles, bibliothèques de cas d’usage ou méthodes publiés, responsables de SOC accompagnés | Partager la pratique des SOC | publier des cas d’usage // partager des modèles // accompagner des responsables de SOC | Une pratique partagée aide les SOC à mûrir plus vite | Des cas d’usage ou modèles utilisés par d’autres SOC',
    ],
  ],

  'Security architecture reference models': [
    [
      'Can name common reference models: SABSA, zero trust (NIST SP 800-207), defence in depth and cloud reference architectures | Explain security reference models | say what each offers // say when it fits // keep it short | Reference models avoid reinventing designs | A short guide to reference models',
      'Sait nommer des modèles de référence courants : SABSA, zero trust (NIST SP 800-207), défense en profondeur et architectures de référence cloud | Expliquer les modèles de référence en sécurité | dire ce qu’apporte chacun // dire quand il convient // faire court | Les modèles de référence évitent de réinventer les conceptions | Un court guide des modèles de référence',
    ],
    [
      'Can place a system in a reference model at work: components mapped, missing layers or controls noted | Map a system to a reference model | map each component // note missing layers // note missing controls | Mapping shows what a design forgets | A system mapped with gaps noted',
      'Sait situer un système dans un modèle de référence au travail : composants rattachés, couches ou mesures manquantes notées | Rattacher un système à un modèle de référence | rattacher chaque composant // noter les couches manquantes // noter les mesures manquantes | Le rattachement montre ce qu’une conception oublie | Un système rattaché avec manques notés',
    ],
    [
      'Can use reference models in real designs: the right model chosen, adapted to the context, used to justify choices | Use a reference model in a design | choose the right model // adapt to the context // justify choices with it | Models make designs easier to review | Designs justified with a reference model',
      'Sait mobiliser les modèles de référence dans des conceptions réelles : bon modèle choisi, adapté au contexte, utilisé pour justifier les choix | Utiliser un modèle de référence dans une conception | choisir le bon modèle // l’adapter au contexte // justifier les choix avec lui | Les modèles rendent les conceptions plus faciles à revoir | Des conceptions justifiées par un modèle de référence',
    ],
    [
      'Can master reference models: several combined, an organisation’s own reference architecture defined | Define an organisation’s reference architecture | combine models // fit the organisation // keep it current | A shared reference speeds every project | A reference architecture used by projects',
      'Sait maîtriser les modèles de référence : plusieurs combinés, architecture de référence propre à l’organisation définie | Définir l’architecture de référence d’une organisation | combiner les modèles // l’ajuster à l’organisation // la tenir à jour | Une référence partagée accélère chaque projet | Une architecture de référence utilisée par les projets',
    ],
    [
      'Can add to reference models: models or architectures published, adopted by other organisations | Publish reference architectures | build from experience // publish // coach architects | Shared references raise design quality widely | Architectures adopted by others',
      'Sait enrichir les modèles de référence : modèles ou architectures publiés, adoptés par d’autres organisations | Publier des architectures de référence | partir de l’expérience // publier // accompagner des architectes | Des références partagées élèvent largement la qualité des conceptions | Des architectures adoptées par d’autres',
    ],
  ],

  'Testing procedures': [
    [
      'Can describe a test procedure: preconditions, steps, expected result and record of the actual result | Describe a test procedure | name the parts // give an example // say why each matters | Clear procedures make tests repeatable | A test procedure described',
      'Sait décrire une procédure de test : préconditions, étapes, résultat attendu et consignation du résultat obtenu | Décrire une procédure de test | nommer les parties // donner un exemple // dire pourquoi chacune compte | Des procédures claires rendent les tests reproductibles | Une procédure de test décrite',
    ],
    [
      'Can run test procedures at work and record results precisely: passes and failures with evidence | Run test procedures | follow steps exactly // record actual results // attach evidence | Results without evidence cannot be trusted | Test results recorded with evidence',
      'Sait dérouler des procédures de test au travail et consigner précisément les résultats : réussites et échecs avec preuves | Dérouler des procédures de test | suivre exactement les étapes // consigner les résultats obtenus // joindre les preuves | Un résultat sans preuve n’inspire pas confiance | Des résultats de test consignés avec preuves',
    ],
    [
      'Can use test procedure knowledge in real work: procedures written for security requirements, tests repeatable by others | Write security test procedures | write from requirements // make them repeatable // review with peers | Good procedures let others retest | Procedures used by others to retest',
      'Sait mobiliser la connaissance des procédures de test dans le travail réel : procédures rédigées pour les exigences de sécurité, tests reproductibles par d’autres | Rédiger des procédures de test de sécurité | écrire à partir des exigences // les rendre reproductibles // relire avec des pairs | De bonnes procédures permettent aux autres de retester | Des procédures utilisées par d’autres pour retester',
    ],
    [
      'Can master testing procedures: procedures for complex or automated testing designed, coverage measured | Design procedures for complex testing | automate where possible // measure coverage // handle complex setups | Coverage shows what testing really checks | Complex test procedures with coverage measured',
      'Sait maîtriser les procédures de test : procédures pour tests complexes ou automatisés conçues, couverture mesurée | Concevoir des procédures pour des tests complexes | automatiser quand c’est possible // mesurer la couverture // gérer les montages complexes | La couverture montre ce que les tests vérifient vraiment | Des procédures de tests complexes avec couverture mesurée',
    ],
    [
      'Can add to testing procedures: procedures or test suites published, adopted by others | Publish test procedures or suites | publish suites // document them // maintain them | Shared test suites save effort | Test suites used by others',
      'Sait enrichir les procédures de test : procédures ou suites de tests publiées, adoptées par d’autres | Publier des procédures ou suites de tests | publier des suites // les documenter // les maintenir | Des suites de tests partagées économisent l’effort | Des suites de tests utilisées par d’autres',
    ],
  ],

  'Testing standards, methodologies and frameworks': [
    [
      'Can name the main testing standards: ISO/IEC/IEEE 29119, ISTQB, OWASP testing guides and Common Criteria testing | Explain testing standards | say what each covers // say who uses it // keep it short | Standards make testing comparable | A short guide to testing standards',
      'Sait nommer les principales normes de test : ISO/IEC/IEEE 29119, ISTQB, guides de test OWASP et tests des Critères communs | Expliquer les normes de test | dire ce que couvre chacune // dire qui l’utilise // faire court | Les normes rendent les tests comparables | Un court guide des normes de test',
    ],
    [
      'Can follow a testing method on a project: test plan, techniques and reporting done as the method describes | Follow a testing method | write the plan // apply its techniques // report as it describes | A method makes testing complete | Tests done following a method',
      'Sait suivre une méthode de test sur un projet : plan de test, techniques et restitution réalisés comme le décrit la méthode | Suivre une méthode de test | rédiger le plan // appliquer ses techniques // restituer comme elle le décrit | Une méthode rend les tests complets | Des tests réalisés selon une méthode',
    ],
    [
      'Can use testing frameworks in real work: the right framework chosen, test strategy set, results explained | Set a test strategy with a framework | choose the framework // set the strategy // explain results | Strategy decides what is tested | A test strategy used in a project',
      'Sait mobiliser les cadres de test dans le travail réel : bon cadre choisi, stratégie de test fixée, résultats expliqués | Fixer une stratégie de test avec un cadre | choisir le cadre // fixer la stratégie // expliquer les résultats | La stratégie décide de ce qui est testé | Une stratégie de test utilisée dans un projet',
    ],
    [
      'Can master testing frameworks: frameworks combined for security and quality, evaluation schemes understood | Combine testing frameworks | combine security and quality testing // follow evaluation schemes // adapt to context | Products are judged on both quality and security | Combined testing used in evaluations',
      'Sait maîtriser les cadres de test : cadres combinés pour la sécurité et la qualité, dispositifs d’évaluation compris | Combiner les cadres de test | combiner tests de sécurité et de qualité // suivre les dispositifs d’évaluation // adapter au contexte | Les produits sont jugés sur la qualité et la sécurité | Des tests combinés utilisés en évaluation',
    ],
    [
      'Can shape testing standards: contributions to standards or guides, testers trained | Contribute to testing standards | bring field cases // contribute to revisions // train testers | Standards improve with practitioners | Contributions adopted in standards or guides',
      'Sait faire évoluer les normes de test : contributions aux normes ou guides, testeurs formés | Contribuer aux normes de test | apporter des cas de terrain // contribuer aux révisions // former des testeurs | Les normes progressent avec les praticiens | Des contributions retenues dans des normes ou guides',
    ],
  ],

  'Threat actors Tactics, Techniques and Procedures (TTPs)': [
    [
      'Can explain what TTPs are and find a technique in ATT&CK: tactic, technique and procedure told apart with an example | Explain TTPs with ATT&CK | distinguish tactic, technique and procedure // find a technique // read its detections | TTPs change less than indicators | A technique explained from ATT&CK',
      'Sait expliquer ce que sont les TTP et trouver une technique dans ATT&CK : tactique, technique et procédure distinguées avec un exemple | Expliquer les TTP avec ATT&CK | distinguer tactique, technique et procédure // trouver une technique // lire ses détections | Les TTP changent moins que les indicateurs | Une technique expliquée à partir d’ATT&CK',
    ],
    [
      'Can recognise TTPs in reports and alerts at work: behaviour mapped to techniques with IDs | Map behaviour to TTPs | quote the evidence // use exact IDs // ask when two fit | Shared IDs make threats comparable | Reports or alerts mapped to TTPs',
      'Sait reconnaître des TTP dans les rapports et les alertes au travail : comportements reliés aux techniques avec leurs identifiants | Relier des comportements aux TTP | citer l’élément de preuve // utiliser les identifiants exacts // demander quand deux conviennent | Des identifiants partagés rendent les menaces comparables | Des rapports ou alertes reliés aux TTP',
    ],
    [
      'Can use TTP knowledge in real work: detection coverage measured by technique, priorities set by relevant actors’ TTPs | Prioritise defence by TTPs | map coverage by technique // weigh relevant actors’ TTPs // close the top gaps | Defending against behaviours outlasts indicators | Coverage gaps closed by priority',
      'Sait mobiliser la connaissance des TTP dans le travail réel : couverture de détection mesurée par technique, priorités fixées selon les TTP des acteurs pertinents | Prioriser la défense selon les TTP | cartographier la couverture par technique // pondérer les TTP des acteurs pertinents // combler les principaux manques | Se défendre contre des comportements dure plus longtemps que contre des indicateurs | Des manques de couverture comblés par priorité',
    ],
    [
      'Can master TTPs: procedures behind techniques understood in depth, new variants anticipated, emulation plans written | Write adversary emulation plans | study procedures in depth // write emulation plans // test defences with them | Emulation shows whether defences stop real procedures | Emulation plans run against defences',
      'Sait maîtriser les TTP : procédures derrière les techniques comprises en profondeur, variantes anticipées, plans d’émulation rédigés | Rédiger des plans d’émulation d’adversaire | étudier les procédures en profondeur // rédiger des plans d’émulation // éprouver les défenses avec eux | L’émulation montre si les défenses arrêtent des procédures réelles | Des plans d’émulation joués contre les défenses',
    ],
    [
      'Can add to TTP knowledge: techniques or procedures contributed to ATT&CK or research | Contribute to TTP knowledge | contribute to ATT&CK // publish procedures with detections // teach analysts | Shared TTP knowledge protects many | Contributions to ATT&CK or published research',
      'Sait enrichir la connaissance des TTP : techniques ou procédures apportées à ATT&CK ou à la recherche | Contribuer à la connaissance des TTP | contribuer à ATT&CK // publier des procédures avec leurs détections // former des analystes | Une connaissance partagée des TTP protège beaucoup d’organisations | Des contributions à ATT&CK ou des travaux publiés',
    ],
  ],
};
