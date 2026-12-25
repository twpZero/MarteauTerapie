import type { GuideRow } from '.';

/**
 * ECSF soft skills. Behaviour shows at work too: first in a prepared or guided situation,
 * then alone in everyday situations, then in real and tense ones, then in hard ones while
 * helping others, then by shaping how a whole team or field behaves.
 */
export const SOFT_SKILLS: Record<string, GuideRow[]> = {
  'Audit with integrity, being impartial and independent': [
    [
      'Can spot a threat to impartiality with a mentor: conflicts of interest named, findings based on facts in a practice audit | Name threats to impartiality | look for conflicts of interest // base findings on facts // ask when in doubt | An audit is only worth the auditor’s independence | A practice audit with conflicts declared',
      'Sait repérer une menace pour l’impartialité avec un tuteur : conflits d’intérêts nommés, constats fondés sur des faits lors d’un audit d’entraînement | Nommer les menaces pour l’impartialité | chercher les conflits d’intérêts // fonder les constats sur des faits // demander en cas de doute | Un audit ne vaut que par l’indépendance de l’auditeur | Un audit d’entraînement avec conflits déclarés',
    ],
    [
      'Can audit impartially on common scopes: conflicts declared, every finding backed by evidence, the same rules for everyone | Keep the same rules for everyone | declare conflicts // back each finding with evidence // treat all auditees alike | Unequal treatment ruins trust in audits | Audits with evidence for every finding',
      'Sait auditer avec impartialité sur des périmètres courants : conflits déclarés, chaque constat appuyé sur une preuve, mêmes règles pour tous | Appliquer les mêmes règles à tous | déclarer les conflits // appuyer chaque constat sur une preuve // traiter tous les audités de la même façon | Un traitement inégal ruine la confiance dans les audits | Des audits avec une preuve pour chaque constat',
    ],
    [
      'Can keep independence under real pressure: findings kept despite pushback, disagreements recorded, escalation used when needed | Hold findings under pushback | listen to objections // change only on evidence // escalate pressure | Softened findings leave risks hidden | Findings kept and pressure escalated',
      'Sait garder son indépendance sous une vraie pression : constats maintenus malgré les contestations, désaccords consignés, escalade utilisée si nécessaire | Tenir ses constats face aux contestations | écouter les objections // ne changer que sur preuve // escalader les pressions | Des constats adoucis laissent des risques cachés | Des constats maintenus et des pressions escaladées',
    ],
    [
      'Can protect independence in hard cases: sensitive audits on senior people or partners led, junior auditors backed when pressured | Lead sensitive audits independently | set independence rules up front // back junior auditors // report to the right level | Sensitive audits test independence most | Sensitive audits completed with independence kept',
      'Sait protéger l’indépendance dans les cas difficiles : audits sensibles sur des dirigeants ou partenaires conduits, auditeurs juniors soutenus face aux pressions | Conduire des audits sensibles en toute indépendance | fixer d’emblée les règles d’indépendance // soutenir les auditeurs juniors // rendre compte au bon niveau | Les audits sensibles éprouvent le plus l’indépendance | Des audits sensibles menés avec indépendance préservée',
    ],
    [
      'Can shape audit integrity beyond the team: independence rules, charters or professional standards set or improved | Set rules that protect independence | write or improve the audit charter // train auditors // take part in professional bodies | Rules protect auditors when pressure comes | Charters or standards adopted',
      'Sait faire progresser l’intégrité de l’audit au-delà de l’équipe : règles d’indépendance, chartes ou normes professionnelles fixées ou améliorées | Fixer des règles qui protègent l’indépendance | rédiger ou améliorer la charte d’audit // former des auditeurs // participer aux instances professionnelles | Les règles protègent les auditeurs quand la pression arrive | Des chartes ou normes adoptées',
    ],
  ],

  'Collaborate with other team members and colleagues': [
    [
      'Can take part in team work with support: own tasks done on time, progress shared, help asked early | Share progress and ask for help | say what is done // say what blocks // ask early | A team relies on what each member says | Tasks delivered with progress shared',
      'Sait participer au travail d’équipe avec un appui : ses tâches faites à temps, avancement partagé, aide demandée tôt | Partager son avancement et demander de l’aide | dire ce qui est fait // dire ce qui bloque // demander tôt | Une équipe s’appuie sur ce que dit chacun | Des tâches livrées avec avancement partagé',
    ],
    [
      'Can collaborate on everyday work: work split clearly, others’ work reviewed kindly, commitments kept | Keep commitments to the team | agree who does what // review others kindly // keep your word | Kept commitments build trust | Shared work delivered as agreed',
      'Sait collaborer au quotidien : travail réparti clairement, travail des autres relu avec bienveillance, engagements tenus | Tenir ses engagements envers l’équipe | convenir de qui fait quoi // relire les autres avec bienveillance // tenir parole | Des engagements tenus construisent la confiance | Un travail partagé livré comme convenu',
    ],
    [
      'Can collaborate on real projects across teams: different views heard, disagreements settled on facts, shared goal kept | Settle disagreements on facts | hear each view // compare on facts // decide and move on | Unsettled disagreements slow everyone | Cross-team work delivered with disagreements settled',
      'Sait collaborer sur des projets réels entre équipes : points de vue différents écoutés, désaccords réglés sur les faits, but commun gardé | Régler les désaccords sur les faits | écouter chaque point de vue // comparer sur les faits // décider et avancer | Des désaccords non réglés ralentissent tout le monde | Un travail entre équipes livré avec désaccords réglés',
    ],
    [
      'Can make collaboration work in hard cases: tensions eased, newcomers integrated, collaboration measurably better | Ease tensions in a team | name the tension calmly // find common ground // follow up | Tense teams lose people and quality | A team working better, seen in results or feedback',
      'Sait faire fonctionner la collaboration dans les cas difficiles : tensions apaisées, nouveaux intégrés, collaboration mesurablement meilleure | Apaiser les tensions d’une équipe | nommer calmement la tension // trouver un terrain commun // assurer le suivi | Des équipes tendues perdent des personnes et de la qualité | Une équipe qui fonctionne mieux, visible dans les résultats ou retours',
    ],
    [
      'Can shape how teams collaborate: practices or rituals introduced and adopted beyond the team | Spread good collaboration practices | try a practice // share what worked // help other teams adopt it | Good practices spread through example | Practices adopted by other teams',
      'Sait faire évoluer la façon dont les équipes collaborent : pratiques ou rituels introduits et adoptés au-delà de l’équipe | Diffuser de bonnes pratiques de collaboration | essayer une pratique // partager ce qui a marché // aider d’autres équipes à l’adopter | Les bonnes pratiques se diffusent par l’exemple | Des pratiques adoptées par d’autres équipes',
    ],
  ],

  'Communicate, coordinate and cooperate with internal and external stakeholders': [
    [
      'Can list the stakeholders of a topic with help: who they are, what they need and how to reach them | Map stakeholders | list who is involved // note what each needs // note the contact | Missing a stakeholder causes surprises later | A stakeholder map for a topic',
      'Sait recenser les parties prenantes d’un sujet avec de l’aide : qui elles sont, ce dont elles ont besoin et comment les joindre | Cartographier les parties prenantes | lister qui est concerné // noter le besoin de chacun // noter le contact | Oublier une partie prenante crée des surprises plus tard | Une cartographie des parties prenantes d’un sujet',
    ],
    [
      'Can coordinate a common topic with several stakeholders: updates sent, meetings prepared, actions followed | Coordinate a topic | send regular updates // prepare meetings // follow actions | Coordination fails in the gaps between meetings | A topic coordinated with actions followed',
      'Sait coordonner un sujet courant avec plusieurs parties prenantes : points envoyés, réunions préparées, actions suivies | Coordonner un sujet | envoyer des points réguliers // préparer les réunions // suivre les actions | La coordination échoue entre les réunions | Un sujet coordonné avec actions suivies',
    ],
    [
      'Can cooperate on real cross-organisation work: partners, providers or authorities engaged, interests balanced, agreements reached | Reach agreements with outside parties | understand their interests // propose a fair deal // confirm in writing | Outside parties have their own priorities | Agreements reached with outside parties',
      'Sait coopérer sur un vrai travail entre organisations : partenaires, prestataires ou autorités mobilisés, intérêts équilibrés, accords trouvés | Trouver des accords avec des parties externes | comprendre leurs intérêts // proposer un accord équitable // confirmer par écrit | Les parties externes ont leurs propres priorités | Des accords trouvés avec des parties externes',
    ],
    [
      'Can coordinate in hard situations: crises or conflicts between parties handled, trust kept, others coached | Coordinate many parties in a crisis | set one channel // give clear roles // keep everyone informed | In a crisis, confusion costs more than the attack | A crisis or conflict coordinated, with lessons shared',
      'Sait coordonner dans les situations difficiles : crises ou conflits entre parties traités, confiance préservée, autres accompagnés | Coordonner de nombreuses parties en crise | fixer un seul canal // donner des rôles clairs // tenir tout le monde informé | En crise, la confusion coûte plus que l’attaque | Une crise ou un conflit coordonné, avec enseignements partagés',
    ],
    [
      'Can shape cooperation in an ecosystem: networks, sector groups or cooperation agreements created and kept alive | Build lasting cooperation networks | gather peers // agree simple rules // keep it useful | Networks help when crises come | Networks or agreements running and used',
      'Sait faire évoluer la coopération d’un écosystème : réseaux, groupes sectoriels ou accords de coopération créés et entretenus | Bâtir des réseaux de coopération durables | réunir des pairs // convenir de règles simples // garder le réseau utile | Les réseaux aident quand les crises arrivent | Des réseaux ou accords actifs et utilisés',
    ],
  ],

  'Communicate, explain and adapt legal and regulatory requirements and business needs': [
    [
      'Can restate a requirement in plain words with help: what it asks, who it applies to, a business example | Restate a requirement plainly | say what it asks // say who it applies to // give an example | People apply what they understand | A requirement restated in plain words',
      'Sait reformuler une exigence en termes simples avec de l’aide : ce qu’elle demande, à qui elle s’applique, un exemple métier | Reformuler simplement une exigence | dire ce qu’elle demande // dire à qui elle s’applique // donner un exemple | Les gens appliquent ce qu’ils comprennent | Une exigence reformulée en termes simples',
    ],
    [
      'Can explain common requirements to business teams: obligations linked to their work, questions answered | Link requirements to daily work | start from their work // show the obligation // answer questions | Abstract rules get ignored | Teams able to say what applies to them',
      'Sait expliquer des exigences courantes aux équipes métier : obligations reliées à leur travail, questions traitées | Relier les exigences au travail quotidien | partir de leur travail // montrer l’obligation // répondre aux questions | Des règles abstraites sont ignorées | Des équipes capables de dire ce qui s’applique à elles',
    ],
    [
      'Can adapt requirements to real business needs: proportionate ways to comply proposed, trade-offs explained to both sides | Propose proportionate ways to comply | understand the business need // propose a proportionate measure // explain the trade-off | Compliance that blocks the business gets bypassed | Measures accepted by business and compliance',
      'Sait adapter les exigences aux besoins métier réels : façons proportionnées de se conformer proposées, arbitrages expliqués aux deux parties | Proposer des façons proportionnées de se conformer | comprendre le besoin métier // proposer une mesure proportionnée // expliquer l’arbitrage | Une conformité qui bloque le métier est contournée | Des mesures acceptées par le métier et la conformité',
    ],
    [
      'Can handle hard cases: conflicting requirements or grey zones explained to leaders, decisions made, others coached | Explain grey zones to leaders | lay out the options // state the risk of each // let leaders decide | Leaders need clear choices, not legal texts | Decisions taken on clear options',
      'Sait traiter les cas difficiles : exigences contradictoires ou zones grises expliquées à la direction, décisions prises, autres accompagnés | Expliquer les zones grises à la direction | présenter les options // dire le risque de chacune // laisser la direction décider | La direction a besoin de choix clairs, pas de textes juridiques | Des décisions prises sur des options claires',
    ],
    [
      'Can shape how requirements are explained: guides, training or translations of rules used across the organisation or sector | Create materials that explain rules | write plain guides // train relays // update with changes | Good materials save every team time | Guides or training used widely',
      'Sait faire évoluer la façon d’expliquer les exigences : guides, formations ou traductions des règles utilisés dans l’organisation ou le secteur | Créer des supports qui expliquent les règles | écrire des guides simples // former des relais // mettre à jour selon les évolutions | De bons supports font gagner du temps à chaque équipe | Des guides ou formations largement utilisés',
    ],
  ],

  'Communicate, present and report to relevant stakeholders': [
    [
      'Can present a short topic with a prepared outline: main message clear, timing kept, questions noted | Present with a prepared outline | state the main message first // keep to time // note questions | A clear message beats many slides | A short presentation given',
      'Sait présenter un sujet court avec un plan préparé : message principal clair, temps tenu, questions notées | Présenter avec un plan préparé | dire d’abord le message principal // tenir le temps // noter les questions | Un message clair vaut mieux que beaucoup de diapositives | Une courte présentation donnée',
    ],
    [
      'Can report on common work alone: written report or update adapted to the reader, facts and next steps clear | Adapt a report to its reader | know the reader // put the conclusion first // give next steps | Reports nobody reads change nothing | Reports that lead to action',
      'Sait rendre compte seul d’un travail courant : rapport écrit ou point adapté au lecteur, faits et prochaines étapes clairs | Adapter un rapport à son lecteur | connaître le lecteur // mettre la conclusion en premier // donner les prochaines étapes | Un rapport que personne ne lit ne change rien | Des rapports qui déclenchent des actions',
    ],
    [
      'Can present and report in real situations: technical findings told to leaders, hard questions handled, decisions obtained | Get a decision from leaders | state the risk in business terms // offer options // ask for the decision | Findings matter only when someone decides | Decisions obtained after a presentation',
      'Sait présenter et rendre compte en situation réelle : constats techniques exposés à la direction, questions difficiles traitées, décisions obtenues | Obtenir une décision de la direction | dire le risque en termes métier // proposer des options // demander la décision | Les constats ne comptent que si quelqu’un décide | Des décisions obtenues après une présentation',
    ],
    [
      'Can communicate in hard settings: crises, boards, regulators or the press handled, others coached to present | Communicate in high-stakes settings | prepare key messages // stay factual under pressure // coach others | High-stakes words have lasting effects | High-stakes communications handled well',
      'Sait communiquer dans des contextes difficiles : crises, conseils d’administration, autorités ou presse gérés, autres accompagnés pour présenter | Communiquer dans des contextes à fort enjeu | préparer les messages clés // rester factuel sous pression // accompagner les autres | Les mots à fort enjeu ont des effets durables | Des communications à fort enjeu bien menées',
    ],
    [
      'Can shape communication beyond the team: report formats or talks adopted widely, speaking at conferences | Set how security is reported | design report formats // speak in public // train presenters | Shared formats make reports comparable | Formats adopted or talks given to wide audiences',
      'Sait faire évoluer la communication au-delà de l’équipe : formats de rapport ou interventions repris largement, prises de parole en conférence | Fixer la façon de rendre compte de la sécurité | concevoir des formats de rapport // parler en public // former des intervenants | Des formats partagés rendent les rapports comparables | Des formats adoptés ou des interventions devant de larges publics',
    ],
  ],

  'Explain and communicate data protection and privacy topics to stakeholders and users': [
    [
      'Can explain a privacy basic with prepared material: what personal data is, a right of individuals, a simple example | Explain a privacy basic | define personal data // name a right // give an example | People protect what they recognise | A basic explained with an example',
      'Sait expliquer une notion de base sur la vie privée avec un support préparé : ce qu’est une donnée personnelle, un droit des personnes, un exemple simple | Expliquer une notion de base | définir la donnée personnelle // nommer un droit // donner un exemple | On protège ce que l’on reconnaît | Une notion expliquée avec un exemple',
    ],
    [
      'Can answer common privacy questions from colleagues or users: clear answers, the right person suggested when unsure | Answer privacy questions clearly | answer in plain words // point to the rule // pass on when unsure | Wrong answers spread fast | Questions answered clearly',
      'Sait répondre aux questions courantes sur la vie privée de collègues ou d’usagers : réponses claires, bonne personne indiquée en cas de doute | Répondre clairement aux questions sur la vie privée | répondre en termes simples // indiquer la règle // transmettre en cas de doute | Les mauvaises réponses se diffusent vite | Des questions traitées clairement',
    ],
    [
      'Can communicate privacy in real situations: notices written, project teams advised, user requests answered in plain words | Write clear privacy notices | write for the user // say what and why // test with a reader | Clear notices build trust | Notices or advice understood by their readers',
      'Sait communiquer sur la vie privée en situation réelle : mentions d’information rédigées, équipes projet conseillées, demandes d’usagers traitées en termes simples | Rédiger des mentions d’information claires | écrire pour l’usager // dire quoi et pourquoi // tester avec un lecteur | Des mentions claires construisent la confiance | Des mentions ou conseils compris par leurs lecteurs',
    ],
    [
      'Can communicate in hard privacy cases: breaches explained to people affected, leaders and regulators, tone and facts right | Communicate about a data breach | state the facts // say what people should do // keep a calm tone | Breach communication decides trust after it | Breach communications handled well',
      'Sait communiquer dans les cas difficiles : violations de données expliquées aux personnes concernées, à la direction et aux autorités, ton et faits justes | Communiquer sur une violation de données | dire les faits // dire ce que les personnes doivent faire // garder un ton calme | La communication sur une violation décide de la confiance ensuite | Des communications sur des violations bien menées',
    ],
    [
      'Can shape privacy culture: awareness programmes or public materials that change behaviour widely | Run privacy awareness that works | target real behaviours // measure change // improve | Awareness only counts when behaviour changes | Measured changes in behaviour',
      'Sait faire évoluer la culture de la vie privée : programmes de sensibilisation ou supports publics qui changent largement les comportements | Mener une sensibilisation à la vie privée efficace | viser des comportements réels // mesurer le changement // améliorer | La sensibilisation ne compte que si les comportements changent | Des changements de comportement mesurés',
    ],
  ],

  'Explain and present digital evidence in a simple, straightforward and easy to understand way': [
    [
      'Can explain one piece of evidence with help: what it is, where it comes from and what it shows, in plain words | Explain one piece of evidence | say what it is // say where it comes from // say what it shows | Evidence nobody understands convinces nobody | One piece of evidence explained plainly',
      'Sait expliquer un élément de preuve avec de l’aide : ce qu’il est, d’où il vient et ce qu’il montre, en termes simples | Expliquer un élément de preuve | dire ce qu’il est // dire d’où il vient // dire ce qu’il montre | Une preuve que personne ne comprend ne convainc personne | Un élément de preuve expliqué simplement',
    ],
    [
      'Can present the evidence of a common case alone: timeline, sources and limits clear to non-specialists | Present evidence as a timeline | order events // cite sources // state limits | Timelines make complex cases readable | A timeline understood by non-specialists',
      'Sait présenter seul les preuves d’un cas courant : chronologie, sources et limites claires pour des non-spécialistes | Présenter les preuves sous forme de chronologie | ordonner les événements // citer les sources // dire les limites | Les chronologies rendent lisibles les cas complexes | Une chronologie comprise par des non-spécialistes',
    ],
    [
      'Can present evidence in real cases: reports and briefings for managers, lawyers or HR, facts kept apart from opinions | Keep facts apart from opinions | state facts first // mark interpretations // answer questions | Mixing facts and opinions weakens evidence | Reports used by managers, lawyers or HR',
      'Sait présenter des preuves dans des cas réels : rapports et points pour managers, juristes ou RH, faits séparés des opinions | Séparer les faits des opinions | dire d’abord les faits // signaler les interprétations // répondre aux questions | Mélanger faits et opinions affaiblit la preuve | Des rapports utilisés par managers, juristes ou RH',
    ],
    [
      'Can present evidence in hard settings: testimony in court or before authorities, cross-examination handled calmly | Testify about evidence | prepare plain explanations // stay within the facts // answer calmly | Testimony decides how evidence is weighed | Testimony given and evidence accepted',
      'Sait présenter des preuves dans des contextes difficiles : témoignage au tribunal ou devant des autorités, contre-interrogatoire mené avec calme | Témoigner sur des preuves | préparer des explications simples // rester dans les faits // répondre calmement | Le témoignage décide du poids donné aux preuves | Un témoignage donné et des preuves retenues',
    ],
    [
      'Can shape how evidence is presented: report templates or training for investigators adopted widely | Improve how evidence is presented | design report templates // train investigators // share examples | Clear presentation helps justice and decisions | Templates or training adopted by others',
      'Sait faire évoluer la présentation des preuves : modèles de rapport ou formations d’enquêteurs largement adoptés | Améliorer la présentation des preuves | concevoir des modèles de rapport // former des enquêteurs // partager des exemples | Une présentation claire sert la justice et les décisions | Des modèles ou formations adoptés par d’autres',
    ],
  ],

  'Generate new ideas and transfer theory into practice': [
    [
      'Can suggest an idea in a guided session: a problem named, an idea proposed, a first try described | Propose an idea for a problem | name the problem // propose an idea // describe a first try | Ideas start with a clear problem | An idea proposed in a session',
      'Sait proposer une idée lors d’une séance guidée : problème nommé, idée proposée, premier essai décrit | Proposer une idée pour un problème | nommer le problème // proposer une idée // décrire un premier essai | Les idées partent d’un problème clair | Une idée proposée en séance',
    ],
    [
      'Can turn a theory into a small practical try: method from a paper or course tested on a real but small case | Test a theory on a small case | pick one idea // test it small // note what worked | Small tries show if theory holds | A small trial with results',
      'Sait transformer une théorie en petit essai pratique : méthode issue d’un article ou d’un cours testée sur un cas réel mais restreint | Tester une théorie sur un petit cas | choisir une idée // la tester en petit // noter ce qui a marché | Les petits essais montrent si la théorie tient | Un petit essai avec résultats',
    ],
    [
      'Can bring new ideas into real work: ideas tested, measured and adopted by the team | Turn ideas into adopted practice | test with real users // measure the effect // help adoption | Ideas count when used | Ideas adopted by the team',
      'Sait apporter des idées nouvelles dans le travail réel : idées testées, mesurées et adoptées par l’équipe | Transformer des idées en pratiques adoptées | tester avec de vrais utilisateurs // mesurer l’effet // accompagner l’adoption | Les idées comptent quand elles sont utilisées | Des idées adoptées par l’équipe',
    ],
    [
      'Can lead innovation in hard cases: research turned into products or methods, others’ ideas encouraged and coached | Lead research into practice | pick promising research // prototype // coach others’ ideas | Innovation needs a path to practice | Research turned into practice',
      'Sait conduire l’innovation dans les cas difficiles : recherche transformée en produits ou méthodes, idées des autres encouragées et accompagnées | Conduire la recherche vers la pratique | choisir la recherche prometteuse // prototyper // accompagner les idées des autres | L’innovation a besoin d’un chemin vers la pratique | De la recherche transformée en pratique',
    ],
    [
      'Can shape innovation beyond the team: new methods, tools or research directions taken up by the field | Open new directions for the field | publish ideas // build communities // mentor innovators | Fields move through shared new ideas | Methods or ideas taken up by the field',
      'Sait faire évoluer l’innovation au-delà de l’équipe : nouvelles méthodes, outils ou axes de recherche repris par le domaine | Ouvrir de nouvelles voies pour le domaine | publier des idées // animer des communautés // accompagner des innovateurs | Les domaines avancent par des idées nouvelles partagées | Des méthodes ou idées reprises par le domaine',
    ],
  ],

  'Guide and communicate with implementers and IT/OT personnel': [
    [
      'Can explain a security requirement to an implementer with help: what to do, why, and how to check it | Explain a requirement to an implementer | say what to do // say why // say how to check | Implementers do better when they know why | A requirement understood by an implementer',
      'Sait expliquer une exigence de sécurité à un intégrateur avec de l’aide : quoi faire, pourquoi, et comment le vérifier | Expliquer une exigence à un intégrateur | dire quoi faire // dire pourquoi // dire comment vérifier | Les intégrateurs font mieux quand ils savent pourquoi | Une exigence comprise par un intégrateur',
    ],
    [
      'Can guide implementers on common work: questions answered, constraints of IT or OT heard, solutions agreed | Hear IT and OT constraints | ask about constraints // adapt the solution // agree it | Ignoring operations constraints breaks systems | Solutions agreed with implementers',
      'Sait guider des intégrateurs sur un travail courant : questions traitées, contraintes IT ou OT écoutées, solutions convenues | Écouter les contraintes IT et OT | demander les contraintes // adapter la solution // la faire valider | Ignorer les contraintes d’exploitation casse les systèmes | Des solutions convenues avec les intégrateurs',
    ],
    [
      'Can guide real implementations: designs explained, deviations reviewed, OT safety and availability respected | Guide an implementation to the end | explain the design // review deviations // respect safety and availability | Designs fail in the gap with implementation | Implementations matching the design',
      'Sait guider des mises en œuvre réelles : conceptions expliquées, écarts revus, sûreté et disponibilité OT respectées | Guider une mise en œuvre jusqu’au bout | expliquer la conception // revoir les écarts // respecter sûreté et disponibilité | Les conceptions échouent dans l’écart avec la mise en œuvre | Des mises en œuvre conformes à la conception',
    ],
    [
      'Can guide in hard cases: large or critical OT projects, resistance turned into cooperation, implementers coached | Turn resistance into cooperation | understand the reasons // find shared goals // involve them early | Resistant teams slow security for years | Critical projects delivered with teams on board',
      'Sait guider dans les cas difficiles : projets OT vastes ou critiques, résistances transformées en coopération, intégrateurs accompagnés | Transformer les résistances en coopération | comprendre les raisons // trouver des buts communs // les associer tôt | Des équipes réticentes ralentissent la sécurité pendant des années | Des projets critiques livrés avec les équipes impliquées',
    ],
    [
      'Can shape how security and operations work together: shared methods, guides or forums adopted across the organisation or sector | Build shared ways of working with operations | create shared guides // run forums // spread examples | Shared methods end the security against operations divide | Methods or forums adopted widely',
      'Sait faire évoluer la façon dont sécurité et exploitation travaillent ensemble : méthodes, guides ou forums communs adoptés dans l’organisation ou le secteur | Bâtir des façons de travailler communes avec l’exploitation | créer des guides communs // animer des forums // diffuser des exemples | Des méthodes communes mettent fin à l’opposition sécurité contre exploitation | Des méthodes ou forums largement adoptés',
    ],
  ],

  'Influence an organisation’s cybersecurity culture': [
    [
      'Can show good security habits with guidance: habits followed, colleagues reminded kindly | Show good security habits | follow the habits yourself // remind kindly // report issues | Culture starts with what people see | Habits followed and shown to others',
      'Sait montrer de bonnes habitudes de sécurité avec un accompagnement : habitudes suivies, collègues rappelés avec bienveillance | Montrer de bonnes habitudes de sécurité | suivre soi-même les habitudes // rappeler avec bienveillance // signaler les problèmes | La culture commence par ce que les gens voient | Des habitudes suivies et montrées aux autres',
    ],
    [
      'Can run simple culture actions: awareness messages, a campaign or a talk for a team | Run a simple awareness action | pick one behaviour // make it concrete // check the effect | Awareness works when it is concrete | An awareness action run for a team',
      'Sait mener des actions simples sur la culture : messages de sensibilisation, campagne ou intervention pour une équipe | Mener une action de sensibilisation simple | choisir un comportement // le rendre concret // vérifier l’effet | La sensibilisation fonctionne quand elle est concrète | Une action de sensibilisation menée pour une équipe',
    ],
    [
      'Can influence culture on real scale: relays built, leaders involved, behaviours measured and improved | Build a network of security relays | find willing relays // equip them // measure behaviour | Relays carry culture where security teams cannot | Relays active and behaviours improving',
      'Sait influencer la culture à une échelle réelle : relais constitués, dirigeants impliqués, comportements mesurés et améliorés | Constituer un réseau de relais sécurité | trouver des relais volontaires // les outiller // mesurer les comportements | Les relais portent la culture là où l’équipe sécurité ne va pas | Des relais actifs et des comportements en progrès',
    ],
    [
      'Can change culture in hard cases: blame culture turned into reporting, resistant leaders convinced, change lasting | Turn blame into reporting | thank people who report // learn without blame // show leaders the gain | People hide mistakes when blamed | More reports and lasting change',
      'Sait changer la culture dans les cas difficiles : culture du blâme transformée en culture du signalement, dirigeants réticents convaincus, changement durable | Transformer le blâme en signalement | remercier ceux qui signalent // apprendre sans blâmer // montrer le gain aux dirigeants | Les gens cachent leurs erreurs quand on les blâme | Plus de signalements et un changement durable',
    ],
    [
      'Can shape security culture beyond the organisation: programmes, methods or campaigns used by other organisations | Share culture programmes | publish methods // share results // help peers | Good culture programmes help many organisations | Programmes used by other organisations',
      'Sait faire évoluer la culture de sécurité au-delà de l’organisation : programmes, méthodes ou campagnes utilisés par d’autres organisations | Partager des programmes sur la culture | publier les méthodes // partager les résultats // aider des pairs | De bons programmes de culture aident beaucoup d’organisations | Des programmes utilisés par d’autres organisations',
    ],
  ],

  'Motivate and encourage people': [
    [
      'Can encourage a peer with guidance: effort noticed, specific praise given, help offered | Give specific praise | notice the effort // say what was good // offer help | Specific praise motivates more than general praise | Specific praise given to a peer',
      'Sait encourager un pair avec un accompagnement : effort remarqué, compliment précis donné, aide proposée | Faire un compliment précis | remarquer l’effort // dire ce qui était bien // proposer de l’aide | Un compliment précis motive plus qu’un compliment général | Un compliment précis fait à un pair',
    ],
    [
      'Can motivate people in daily work: goals made clear, progress shown, feedback given often and kindly | Show people their progress | set clear goals // show progress // give feedback often | People keep going when they see progress | People who say they feel supported',
      'Sait motiver les personnes au quotidien : objectifs clarifiés, progrès montrés, retours donnés souvent et avec bienveillance | Montrer aux personnes leurs progrès | fixer des objectifs clairs // montrer les progrès // faire des retours souvent | On persévère quand on voit ses progrès | Des personnes qui se disent soutenues',
    ],
    [
      'Can motivate in real and tense times: workload, setbacks or doubt handled, each person’s drivers understood | Adapt motivation to each person | learn what drives each one // adapt tasks and support // check in after setbacks | One way does not motivate everyone | People staying engaged through hard times',
      'Sait motiver dans les moments réels et tendus : charge, revers ou doute traités, ressorts de chacun compris | Adapter la motivation à chaque personne | savoir ce qui motive chacun // adapter tâches et soutien // reprendre contact après un revers | Une seule façon ne motive pas tout le monde | Des personnes qui restent engagées dans les moments durs',
    ],
    [
      'Can motivate in hard cases: disengaged people or teams brought back, other leaders coached, engagement measurably better | Re-engage a disengaged team | listen to the causes // fix what can be fixed // celebrate progress | Disengagement spreads if left alone | Engagement measurably better',
      'Sait motiver dans les cas difficiles : personnes ou équipes désengagées remobilisées, autres managers accompagnés, engagement mesurablement meilleur | Remobiliser une équipe désengagée | écouter les causes // corriger ce qui peut l’être // célébrer les progrès | Le désengagement se propage si on le laisse | Un engagement mesurablement meilleur',
    ],
    [
      'Can shape motivation beyond the team: recognition schemes, mentoring or learning cultures created and adopted | Create recognition and mentoring schemes | design simple recognition // start mentoring // measure effects | Schemes keep motivation alive at scale | Schemes adopted across the organisation',
      'Sait faire évoluer la motivation au-delà de l’équipe : dispositifs de reconnaissance, de mentorat ou cultures d’apprentissage créés et adoptés | Créer des dispositifs de reconnaissance et de mentorat | concevoir une reconnaissance simple // lancer du mentorat // mesurer les effets | Les dispositifs entretiennent la motivation à grande échelle | Des dispositifs adoptés dans l’organisation',
    ],
  ],

  'Organise and work in a systematic and deterministic way based on evidence': [
    [
      'Can follow a method step by step with guidance: checklist followed, each step recorded with its evidence | Follow a method with a checklist | follow each step // record evidence // note deviations | Method makes work repeatable | A checklist completed with evidence',
      'Sait suivre une méthode pas à pas avec un accompagnement : liste de contrôle suivie, chaque étape consignée avec sa preuve | Suivre une méthode avec une liste de contrôle | suivre chaque étape // consigner la preuve // noter les écarts | La méthode rend le travail reproductible | Une liste de contrôle remplie avec preuves',
    ],
    [
      'Can organise common work alone: plan made, work done in order, conclusions based only on evidence | Base conclusions only on evidence | plan before acting // work in order // conclude from evidence | Conclusions without evidence cannot be defended | Work papers another person can follow',
      'Sait organiser seul un travail courant : plan établi, travail mené dans l’ordre, conclusions fondées uniquement sur des preuves | Fonder ses conclusions uniquement sur des preuves | planifier avant d’agir // travailler dans l’ordre // conclure à partir des preuves | Des conclusions sans preuves ne se défendent pas | Des papiers de travail qu’un autre peut suivre',
    ],
    [
      'Can work systematically on real, complex cases: method adapted, evidence traceable, results reproducible by others | Make results reproducible | keep evidence traceable // document choices // let others redo it | Reproducible results earn trust | Results reproduced by a peer',
      'Sait travailler de façon méthodique sur des cas réels et complexes : méthode adaptée, preuves traçables, résultats reproductibles par d’autres | Rendre les résultats reproductibles | garder les preuves traçables // documenter les choix // laisser les autres refaire | Des résultats reproductibles inspirent confiance | Des résultats reproduits par un pair',
    ],
    [
      'Can keep rigour in hard cases: time pressure or messy data handled without shortcuts, others coached in method | Stay rigorous under pressure | prioritise without skipping evidence // state limits // coach others | Shortcuts under pressure cause errors | Rigorous work delivered under pressure',
      'Sait garder la rigueur dans les cas difficiles : pression du temps ou données désordonnées traitées sans raccourcis, autres accompagnés dans la méthode | Rester rigoureux sous pression | prioriser sans sauter les preuves // dire les limites // accompagner les autres | Les raccourcis sous pression causent des erreurs | Un travail rigoureux livré sous pression',
    ],
    [
      'Can shape rigour beyond the team: methods, quality reviews or work standards set and adopted | Set methods that make work rigorous | write methods // set quality reviews // train others | Shared methods raise quality for all | Methods or reviews adopted by others',
      'Sait faire évoluer la rigueur au-delà de l’équipe : méthodes, revues qualité ou standards de travail fixés et adoptés | Fixer des méthodes qui rendent le travail rigoureux | rédiger des méthodes // instaurer des revues qualité // former les autres | Des méthodes partagées élèvent la qualité pour tous | Des méthodes ou revues adoptées par d’autres',
    ],
  ],

  'Think creatively and outside the box': [
    [
      'Can try another approach with guidance: when stuck, a second idea found and tested in a lab | Try another approach when stuck | list what was tried // change one assumption // test the new idea | Attackers win by trying what nobody expected | A lab problem solved another way',
      'Sait essayer une autre approche avec un accompagnement : en cas de blocage, une deuxième idée trouvée et testée en labo | Essayer une autre approche en cas de blocage | lister ce qui a été tenté // changer une hypothèse // tester la nouvelle idée | Les attaquants gagnent en essayant ce que personne n’attendait | Un problème de labo résolu autrement',
    ],
    [
      'Can find creative answers to common problems: assumptions questioned, several options compared before choosing | Question assumptions | list assumptions // challenge each one // compare options | Hidden assumptions hide the best ideas | Problems solved with an unexpected option',
      'Sait trouver des réponses créatives à des problèmes courants : hypothèses remises en cause, plusieurs options comparées avant de choisir | Remettre en cause les hypothèses | lister les hypothèses // questionner chacune // comparer les options | Les hypothèses cachées cachent les meilleures idées | Des problèmes résolus par une option inattendue',
    ],
    [
      'Can think creatively on real work: unusual attack paths or solutions found, creativity kept within rules and safety | Find unusual paths safely | combine small weaknesses // think like an outsider // stay within rules | Real risks hide in unusual combinations | Unusual findings or solutions in real work',
      'Sait penser de façon créative dans le travail réel : chemins d’attaque ou solutions inhabituels trouvés, créativité tenue dans les règles et la sécurité | Trouver des chemins inhabituels en sécurité | combiner de petites faiblesses // penser comme quelqu’un de l’extérieur // rester dans les règles | Les vrais risques se cachent dans des combinaisons inhabituelles | Des constats ou solutions inhabituels dans le travail réel',
    ],
    [
      'Can bring creativity to hard cases: novel problems cracked, creative sessions run, others helped to think differently | Run creative sessions | set a clear problem // allow wild ideas // pick and test the best | Teams get more ideas together than alone | Novel problems solved and sessions run',
      'Sait apporter de la créativité aux cas difficiles : problèmes nouveaux résolus, séances créatives animées, autres aidés à penser autrement | Animer des séances créatives | poser un problème clair // accepter les idées folles // choisir et tester les meilleures | Les équipes trouvent plus d’idées ensemble que seules | Des problèmes nouveaux résolus et des séances animées',
    ],
    [
      'Can shape creative thinking beyond the team: new techniques or ways of thinking published and adopted by the field | Share new ways of thinking | publish techniques // teach creative methods // inspire others | New techniques move the field | Techniques adopted by the field',
      'Sait faire évoluer la pensée créative au-delà de l’équipe : nouvelles techniques ou façons de penser publiées et adoptées par le domaine | Partager de nouvelles façons de penser | publier des techniques // enseigner des méthodes créatives // inspirer les autres | Les techniques nouvelles font avancer le domaine | Des techniques adoptées par le domaine',
    ],
  ],

  'Understand, practice and adhere to ethical requirements and standards': [
    [
      'Can name the ethical rules of the job with help: codes of conduct, confidentiality and limits of authorisation explained | Explain the ethical rules of the job | name the code // explain confidentiality // explain authorisation limits | Trust in security people rests on ethics | Rules explained with examples',
      'Sait nommer les règles éthiques du métier avec de l’aide : codes de conduite, confidentialité et limites d’autorisation expliqués | Expliquer les règles éthiques du métier | nommer le code // expliquer la confidentialité // expliquer les limites d’autorisation | La confiance envers les professionnels de la sécurité repose sur l’éthique | Des règles expliquées avec exemples',
    ],
    [
      'Can follow ethical rules in daily work: confidentiality kept, authorisation respected, doubts raised | Raise ethical doubts | stop when unsure // ask the right person // record the answer | Raised doubts prevent harm | Daily work within ethical rules',
      'Sait suivre les règles éthiques au quotidien : confidentialité gardée, autorisations respectées, doutes exprimés | Exprimer ses doutes éthiques | s’arrêter en cas de doute // demander à la bonne personne // consigner la réponse | Des doutes exprimés évitent des dommages | Un travail quotidien dans les règles éthiques',
    ],
    [
      'Can apply ethics in real dilemmas: options weighed against rules and people affected, decision explained | Reason through an ethical dilemma | name who is affected // weigh against the rules // explain the decision | Dilemmas come without warning | Dilemmas handled with reasons recorded',
      'Sait appliquer l’éthique face à de vrais dilemmes : options pesées au regard des règles et des personnes concernées, décision expliquée | Raisonner face à un dilemme éthique | nommer qui est concerné // peser au regard des règles // expliquer la décision | Les dilemmes arrivent sans prévenir | Des dilemmes traités avec raisons consignées',
    ],
    [
      'Can uphold ethics in hard cases: pressure to cross lines refused, whistleblowing handled, others coached | Refuse to cross ethical lines | name the line // refuse clearly // escalate | Lines crossed once are crossed again | Pressure refused and cases escalated',
      'Sait défendre l’éthique dans les cas difficiles : pressions pour franchir des limites refusées, alertes traitées, autres accompagnés | Refuser de franchir des limites éthiques | nommer la limite // refuser clairement // escalader | Une limite franchie une fois l’est de nouveau | Des pressions refusées et des cas escaladés',
    ],
    [
      'Can shape ethical standards: codes, ethics committees or professional rules written or improved | Write ethical standards | draft codes // run ethics reviews // teach ethics | Clear standards help everyone act right | Codes or reviews adopted',
      'Sait faire évoluer les standards éthiques : codes, comités d’éthique ou règles professionnelles rédigés ou améliorés | Rédiger des standards éthiques | rédiger des codes // animer des revues éthiques // enseigner l’éthique | Des standards clairs aident chacun à bien agir | Des codes ou revues adoptés',
    ],
  ],

  'Work ethically and independently; not influenced and biased by internal or external actors': [
    [
      'Can notice a bias or influence with a mentor: own assumptions named, facts checked before concluding | Notice your own bias | name your assumption // check the facts // ask a peer | Bias bends conclusions without anyone noticing | A case reviewed for bias',
      'Sait remarquer un biais ou une influence avec un tuteur : ses hypothèses nommées, faits vérifiés avant de conclure | Remarquer ses propres biais | nommer son hypothèse // vérifier les faits // demander à un pair | Un biais déforme les conclusions sans que personne ne le voie | Un cas relu à la recherche de biais',
    ],
    [
      'Can work independently on common cases: conclusions from evidence only, outside opinions noted but not followed blindly | Conclude from evidence only | gather evidence first // note outside opinions // decide on evidence | Investigations must stand on their own | Conclusions supported only by evidence',
      'Sait travailler en toute indépendance sur des cas courants : conclusions fondées uniquement sur les preuves, opinions extérieures notées mais pas suivies aveuglément | Conclure uniquement à partir des preuves | réunir d’abord les preuves // noter les opinions extérieures // décider sur preuves | Les enquêtes doivent tenir par elles-mêmes | Des conclusions appuyées uniquement sur des preuves',
    ],
    [
      'Can stay independent in real cases: pressure from managers, clients or parties resisted, alternative explanations tested | Test other explanations | list other explanations // test each // report what holds | Testing alternatives guards against bias | Reports that test alternative explanations',
      'Sait rester indépendant dans des cas réels : pressions de managers, clients ou parties écartées, autres explications testées | Tester d’autres explications | lister d’autres explications // tester chacune // rapporter ce qui tient | Tester des alternatives protège des biais | Des rapports qui testent d’autres explications',
    ],
    [
      'Can protect independence in hard cases: sensitive or high-profile cases handled, juniors shielded from pressure | Handle sensitive cases independently | set clear rules up front // shield the team // record pressures | High-profile cases attract the most pressure | Sensitive cases closed with independence kept',
      'Sait protéger l’indépendance dans les cas difficiles : affaires sensibles ou médiatisées traitées, juniors protégés des pressions | Traiter des affaires sensibles en toute indépendance | fixer d’emblée des règles claires // protéger l’équipe // consigner les pressions | Les affaires médiatisées attirent le plus de pressions | Des affaires sensibles closes avec indépendance préservée',
    ],
    [
      'Can shape independence beyond the team: review processes or rules that protect investigators adopted | Set rules that protect investigators | design peer reviews // write rules // train others | Rules make independence part of the process | Processes or rules adopted by others',
      'Sait faire évoluer l’indépendance au-delà de l’équipe : processus de revue ou règles protégeant les enquêteurs adoptés | Fixer des règles qui protègent les enquêteurs | concevoir des revues par les pairs // rédiger des règles // former les autres | Les règles intègrent l’indépendance au processus | Des processus ou règles adoptés par d’autres',
    ],
  ],

  'Work under pressure': [
    [
      'Can keep calm in a timed exercise with guidance: steps followed, priorities asked, mistakes noted | Follow steps under time pressure | follow the checklist // ask what matters most // note mistakes | Checklists hold when stress rises | A timed exercise completed',
      'Sait garder son calme lors d’un exercice chronométré avec un accompagnement : étapes suivies, priorités demandées, erreurs notées | Suivre les étapes sous pression du temps | suivre la liste de contrôle // demander ce qui compte le plus // noter les erreurs | Les listes de contrôle tiennent quand le stress monte | Un exercice chronométré mené à bien',
    ],
    [
      'Can work under common pressure alone: deadlines or alerts handled, priorities set, quality kept | Set priorities under pressure | list what is urgent // do the important first // keep quality | Rushing everything ruins everything | Deadlines met with quality kept',
      'Sait travailler seul sous une pression courante : échéances ou alertes traitées, priorités fixées, qualité préservée | Fixer ses priorités sous pression | lister l’urgent // faire d’abord l’important // garder la qualité | Tout précipiter ruine tout | Des échéances tenues avec la qualité préservée',
    ],
    [
      'Can work through real incidents: clear thinking kept for hours, decisions recorded, breaks taken, hand-over done | Pace yourself in a long incident | record decisions // take breaks // hand over cleanly | Tired responders make mistakes | Incidents worked through with clean hand-overs',
      'Sait tenir lors d’incidents réels : idées claires gardées pendant des heures, décisions consignées, pauses prises, passation faite | Gérer son rythme dans un incident long | consigner les décisions // prendre des pauses // passer le relais proprement | Des intervenants épuisés font des erreurs | Des incidents tenus avec des passations propres',
    ],
    [
      'Can lead under heavy pressure: major crises handled, team kept calm and rested, others coached on stress | Keep a team steady in a crisis | set a calm rhythm // rotate people // check on each one | A crisis is a marathon, not a sprint | Crises led with the team kept steady',
      'Sait diriger sous forte pression : crises majeures gérées, équipe gardée calme et reposée, autres accompagnés face au stress | Garder une équipe stable en crise | fixer un rythme calme // faire tourner les personnes // prendre des nouvelles de chacun | Une crise est un marathon, pas un sprint | Des crises menées avec une équipe stable',
    ],
    [
      'Can shape how teams handle pressure: on-call rules, exercises or well-being practices set and adopted | Build sustainable ways to handle pressure | set on-call rules // run exercises // watch well-being | Burnt-out teams fail when it matters | Practices adopted that keep teams sustainable',
      'Sait faire évoluer la façon dont les équipes gèrent la pression : règles d’astreinte, exercices ou pratiques de bien-être fixés et adoptés | Bâtir des façons durables de gérer la pression | fixer des règles d’astreinte // organiser des exercices // veiller au bien-être | Les équipes épuisées échouent quand cela compte | Des pratiques adoptées qui préservent les équipes',
    ],
  ],
};
