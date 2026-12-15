import type { StarLevel, Text, TrainerSkill } from '../types';

export const tx = (fr: string, en: string): Text => ({ fr, en });

export const STAR_LEVELS: StarLevel[] = [
  {
    name: tx('Découverte', 'Discovery'),
    motto: tx('« Je connais »', '“I know”'),
    observe: tx(
      'Applique avec un script, sous supervision ; résultat irrégulier',
      'Applies with a script, under supervision; uneven results',
    ),
    stage: tx('Novice', 'Novice'),
  },
  {
    name: tx('Application', 'Application'),
    motto: tx('« Je fais »', '“I do”'),
    observe: tx(
      'Fiable sur un module et un public connus, avec préparation',
      'Reliable on a known module and audience, with preparation',
    ),
    stage: tx('Débutant avancé', 'Advanced beginner'),
  },
  {
    name: tx('Maîtrise', 'Mastery'),
    motto: tx('« J’adapte »', '“I adapt”'),
    observe: tx(
      'Fiable sur tous les publics ; adapte sa préparation et justifie ses choix',
      'Reliable with every audience; adapts the preparation and explains the choices',
    ),
    stage: tx('Compétent', 'Competent'),
  },
  {
    name: tx('Expertise', 'Expertise'),
    motto: tx('« J’ajuste et je transmets »', '“I adjust and pass it on”'),
    observe: tx(
      'Ajuste en direct selon les signaux des apprenants ; coache un pair ; effet mesuré',
      'Adjusts live to the learners’ signals; coaches a peer; measured effect',
    ),
    stage: tx('Performant', 'Proficient'),
  },
  {
    name: tx('Référence', 'Reference'),
    motto: tx('« Je fais école »', '“Others follow my lead”'),
    observe: tx(
      'Pratique fluide et délibérée ; impact prouvé ; outils repris par d’autres',
      'Fluent, deliberate practice; proven impact; tools taken up by others',
    ),
    stage: tx('Expert', 'Expert'),
  },
];

const skill = (
  id: string,
  title: Text,
  anchor: Text,
  levels: [string, string][],
): TrainerSkill => ({
  id,
  family: id.startsWith('H') ? 'hard' : 'soft',
  title,
  anchor,
  levels: levels.map(([fr, en]) => tx(fr, en)),
});

export const SKILLS: TrainerSkill[] = [
  skill(
    'H1',
    tx('Analyser le besoin et fixer des objectifs', 'Analyse the need and set objectives'),
    tx(
      'HITS 1 (objectifs d’apprentissage), VTLM « planifier ».',
      'HITS 1 (learning intentions), VTLM “planning”.',
    ),
    [
      [
        'Sait annoncer les objectifs d’un module existant : objectifs lus en ouverture et rappelés en synthèse.',
        'Can state the objectives of an existing module: objectives read at the start and recalled in the summary.',
      ],
      [
        'Sait écrire les objectifs de chacune de ses séances : verbe observable, condition et critère de réussite dans chaque objectif.',
        'Can write the objectives of each of their sessions: an observable verb, a condition and a success criterion in every objective.',
      ],
      [
        'Sait recueillir un besoin et en tirer des objectifs par public : entretien de 30 minutes avec le manager des apprenants, 3 à 5 objectifs distincts pour dev, TAM et PO.',
        'Can gather a need and turn it into objectives per audience: a 30-minute interview with the learners’ manager, 3 to 5 distinct objectives for dev, TAM and PO.',
      ],
      [
        'Sait relier chaque objectif au travail réel : un comportement attendu au poste et un indicateur par objectif, section « hors périmètre » justifiée.',
        'Can tie every objective to real work: one expected on-the-job behaviour and one indicator per objective, an “out of scope” section with its reasons.',
      ],
      [
        'Sait recadrer une demande à partir du problème constaté au poste : périmètre renégocié avec le commanditaire quand la demande ne traite pas le problème, objectifs que l’apprenant vérifie seul, méthode reprise par un autre formateur.',
        'Can reframe a request from the problem seen on the job: scope renegotiated with the sponsor when the request misses the problem, objectives learners can check on their own, method taken up by another trainer.',
      ],
    ],
  ),
  skill(
    'H2',
    tx('Concevoir et structurer une séquence', 'Design and structure a sequence'),
    tx(
      'HITS 2 (structurer les séances), VTLM « planifier », charge cognitive.',
      'HITS 2 (structuring lessons), VTLM “planning”, cognitive load.',
    ),
    [
      [
        'Sait dérouler un module existant dans l’ordre prévu : toutes les étapes tenues, durée respectée à 10 % près.',
        'Can run an existing module in the planned order: every step covered, timing within 10%.',
      ],
      [
        'Sait construire une séance en six temps : accroche, objectif, explication, pratique guidée, pratique autonome et synthèse visibles dans le déroulé et en séance.',
        'Can build a session in six parts: hook, objective, explanation, guided practice, independent practice and summary, visible in the plan and in the session.',
      ],
      [
        'Sait découper un module en séquences de 15 minutes au plus : alternance explication et activité, une seule notion nouvelle par séquence, prérequis vérifiés avant chaque notion.',
        'Can split a module into sequences of 15 minutes at most: explanation and activity alternate, one new idea per sequence, prerequisites checked before each idea.',
      ],
      [
        'Sait concevoir un parcours avant, pendant et après la formation : préparation et prolongement publiés dans le MOOC, rappels espacés programmés, guidage qui décroît d’une séance à l’autre.',
        'Can design a journey before, during and after the training: preparation and follow-up published in the MOOC, spaced reminders scheduled, guidance that fades from one session to the next.',
      ],
      [
        'Sait réorganiser une séquence en direct à partir des vérifications : contenu coupé ou réordonné quand l’étape précédente n’est pas acquise, raison notée au carnet de vol, déroulés repris comme modèles par l’équipe.',
        'Can reorganise a sequence live from the checks: content cut or reordered when the previous step is not acquired, reason written in the logbook, session plans reused as models by the team.',
      ],
    ],
  ),
  skill(
    'H3',
    tx('Expliquer de façon explicite', 'Explain explicitly'),
    tx(
      'HITS 3 (enseignement explicite) et 4 (exemples travaillés), VTLM « enseigner explicitement ».',
      'HITS 3 (explicit teaching) and 4 (worked examples), VTLM “explicit teaching”.',
    ),
    [
      [
        'Sait expliquer une notion en suivant ses supports : explication exacte, sans erreur de fond.',
        'Can explain an idea by following the materials: an accurate explanation, with no factual error.',
      ],
      [
        'Sait présenter un exemple travaillé pour chaque notion clé : chaque étape montrée et verbalisée.',
        'Can present a worked example for each key idea: every step shown and said out loud.',
      ],
      [
        'Sait enchaîner « je fais, on fait, vous faites » : les trois temps présents, un schéma épuré par notion, un contre-exemple après l’exemple.',
        'Can run “I do, we do, you do”: all three stages present, one clean diagram per idea, a counter-example after the example.',
      ],
      [
        'Sait changer d’explication quand la première échoue : une autre explication (analogie, schéma ou cas réel) proposée aussitôt, niveau de détail ajusté au public.',
        'Can switch explanations when the first one fails: another explanation (analogy, diagram or real case) offered at once, level of detail adjusted to the audience.',
      ],
      [
        'Sait anticiper les idées fausses de son public : idées fausses courantes traitées avant qu’elles apparaissent, plus de 80 % de réussite à la vérification suivante, explications reprises par d’autres formateurs.',
        'Can anticipate the audience’s misconceptions: common misconceptions handled before they appear, over 80% success at the next check, explanations reused by other trainers.',
      ],
    ],
  ),
  skill(
    'H4',
    tx('Transposer l’expertise cyber', 'Make cyber expertise teachable'),
    tx(
      'Transposition didactique ; angle mort de l’expert (ce qui est évident pour l’expert ne l’est pas pour l’apprenant).',
      'Didactic transposition; the expert blind spot (what is obvious to the expert is not to the learner).',
    ),
    [
      [
        'Sait restituer un contenu technique exact : aucune erreur relevée par un expert du domaine.',
        'Can deliver accurate technical content: no error spotted by an expert in the field.',
      ],
      [
        'Sait décomposer une technique en étapes : les étapes « invisibles » de l’expert écrites dans une fiche de décomposition.',
        'Can break a technique into steps: the expert’s “invisible” steps written down in a breakdown sheet.',
      ],
      [
        'Sait donner un modèle mental et sa limite : schéma de trois à cinq éléments, limite écrite, le pourquoi expliqué en plus du comment.',
        'Can give a mental model and its limit: a diagram of three to five elements, the limit written down, the why explained as well as the how.',
      ],
      [
        'Sait doser la simplification selon le rôle : ce qui est simplifié, gardé exact ou remis à plus tard choisi pour dev, TAM et PO, notion réexpliquée correctement par un apprenant d’un autre rôle.',
        'Can tune simplification to the role: what is simplified, kept exact or left for later chosen for dev, TAM and PO, the idea explained back correctly by a learner from another role.',
      ],
      [
        'Sait rendre enseignable une pratique d’expert (attaque, détection, investigation) : étapes, modèles et critères de décision publiés, chaque simplification signalée avec sa limite, aucune idée fausse relevée à J+30, fiche reprise par un autre formateur.',
        'Can make an expert practice teachable (attack, detection, investigation): steps, models and decision criteria published, every simplification flagged with its limit, no misconception found at day 30, sheet reused by another trainer.',
      ],
    ],
  ),
  skill(
    'H5',
    tx(
      'Concevoir et piloter des labs et mises en situation',
      'Design and run labs and simulations',
    ),
    tx(
      'VTLM « accompagner l’application », HITS 4 (exemples travaillés dont le guidage s’efface).',
      'VTLM “supported application”, HITS 4 (worked examples whose guidance fades).',
    ),
    [
      [
        'Sait faire tourner un lab existant : lab lancé sans aide, apprenants débloqués sur les incidents courants.',
        'Can run an existing lab: lab started without help, learners unblocked on common incidents.',
      ],
      [
        'Sait préparer un lab : environnement testé la veille, plan B écrit, consignes avec critères de réussite.',
        'Can prepare a lab: environment tested the day before, plan B written, instructions with success criteria.',
      ],
      [
        'Sait concevoir un lab à guidage dégressif : trois niveaux (pas à pas, indices, scénario ouvert) pour un même objectif, débriefing en trois questions.',
        'Can design a lab with fading guidance: three levels (step by step, hints, open scenario) for the same objective, a three-question debrief.',
      ],
      [
        'Sait tirer un lab d’un cas réel et le piloter par des questions : scénario issu d’un incident réel, plusieurs niveaux en parallèle, interventions par questions plutôt que par solutions.',
        'Can build a lab from a real case and steer it with questions: scenario taken from a real incident, several levels in parallel, interventions by questions rather than solutions.',
      ],
      [
        'Sait piloter un lab à partir des signaux du groupe : démonstration ciblée dès qu’un tiers du groupe bloque à la même étape, labs repris par d’autres formateurs.',
        'Can steer a lab from the group’s signals: a targeted demonstration as soon as a third of the group is stuck at the same step, labs reused by other trainers.',
      ],
    ],
  ),
  skill(
    'H6',
    tx('Différencier selon le public et le niveau', 'Differentiate by audience and level'),
    tx(
      'HITS 10 (différenciation) ; effet d’inversion de l’expertise (ce qui aide un novice freine un expert).',
      'HITS 10 (differentiated teaching); the expertise reversal effect (what helps a novice slows an expert down).',
    ),
    [
      [
        'Sait identifier les publics d’une formation : rôle et niveau de chaque groupe connus avant la séance.',
        'Can identify the audiences of a training: role and level of each group known before the session.',
      ],
      [
        'Sait adapter exemples et vocabulaire au rôle : exemples différents pour dev, TAM et PO dans un même module.',
        'Can adapt examples and vocabulary to the role: different examples for dev, TAM and PO in the same module.',
      ],
      [
        'Sait diagnostiquer le niveau en début de séance : quiz de positionnement lu avant d’expliquer, deux voies prévues (exemple travaillé pour les novices, problème d’abord pour les experts).',
        'Can diagnose the level at the start of a session: placement quiz read before explaining, two tracks planned (worked example for novices, problem first for experts).',
      ],
      [
        'Sait gérer un groupe hétérogène en direct : extensions pour les plus rapides, étayage pour les autres, expert de la salle mobilisé avec un cadre.',
        'Can handle a mixed group live: extensions for the fastest, scaffolding for the others, the expert in the room involved within a frame.',
      ],
      [
        'Sait basculer un sous-groupe au bon moment : changement de voie décidé sur la pratique observée, écart de niveau réduit en fin de séance, variantes reprises par l’équipe.',
        'Can switch a subgroup at the right time: change of track decided on observed practice, level gap narrowed by the end of the session, variants reused by the team.',
      ],
    ],
  ),
  skill(
    'H7',
    tx('Vérifier la compréhension et donner du feedback', 'Check understanding and give feedback'),
    tx('HITS 7 (questionnement) et 8 (feedback).', 'HITS 7 (questioning) and 8 (feedback).'),
    [
      [
        'Sait vérifier la compréhension par des questions ouvertes : au moins une vérification par séquence, autre que « c’est clair ? ».',
        'Can check understanding with open questions: at least one check per sequence, other than “is that clear?”.',
      ],
      [
        'Sait poser des questions préparées : questions écrites dans le déroulé, trois secondes d’attente avant d’interroger.',
        'Can ask prepared questions: questions written in the session plan, three seconds of wait time before calling on someone.',
      ],
      [
        'Sait faire répondre tout le groupe : trois vérifications par séance où chacun répond (sondage, chat, ardoise), questions-charnières, feedback précis et centré sur la tâche.',
        'Can get the whole group to answer: three checks per session where everyone answers (poll, chat, mini whiteboard), hinge questions, precise task-focused feedback.',
      ],
      [
        'Sait décider en direct à partir des réponses : avancer, réexpliquer ou regrouper selon les résultats, feedback qui fait réfléchir au lieu de corriger à la place de l’apprenant.',
        'Can decide live from the answers: move on, re-explain or regroup depending on the results, feedback that makes learners think instead of correcting for them.',
      ],
      [
        'Sait piloter la séance par la compréhension : vérification au moins toutes les 15 minutes, plan changé dès que moins de 80 % des réponses sont justes, banque de questions-charnières partagée avec l’équipe.',
        'Can steer the session by understanding: a check at least every 15 minutes, plan changed as soon as fewer than 80% of answers are right, a bank of hinge questions shared with the team.',
      ],
    ],
  ),
  skill(
    'H8',
    tx('Ancrer et mesurer le transfert', 'Embed learning and measure transfer'),
    tx(
      'Rappels espacés et récupération en mémoire (VTLM « rétention et rappel ») ; évaluation du transfert au poste (Kirkpatrick, niveau 3).',
      'Spaced reminders and retrieval practice (VTLM “retention and recall”); on-the-job transfer evaluation (Kirkpatrick, level 3).',
    ),
    [
      [
        'Sait recueillir la satisfaction : questionnaire de fin de formation administré et lu.',
        'Can collect satisfaction: end-of-training survey sent and read.',
      ],
      [
        'Sait évaluer les acquis en fin de formation : quiz final aligné sur chaque objectif.',
        'Can assess learning at the end of training: final quiz aligned with each objective.',
      ],
      [
        'Sait organiser des rappels espacés : rappels à J+7 et J+30 publiés, taux de réussite relevé par question.',
        'Can organise spaced reminders: reminders at day 7 and day 30 published, success rate recorded per question.',
      ],
      [
        'Sait mesurer un changement au poste : un indicateur avant et après, défini avec le manager des apprenants, module ajusté selon le résultat.',
        'Can measure a change on the job: one indicator before and after, defined with the learners’ manager, module adjusted to the result.',
      ],
      [
        'Sait piloter ses modules par le transfert : cible de rétention et de transfert fixée dès la conception, module modifié quand la cible est manquée, tableau de suivi utilisé par l’équipe.',
        'Can steer modules by transfer: retention and transfer target set at design time, module changed when the target is missed, tracking dashboard used by the team.',
      ],
    ],
  ),
  skill(
    'S1',
    tx('Présence : posture, voix, rythme', 'Presence: posture, voice, pace'),
    tx(
      'VTLM « attention, concentration et régulation ».',
      'VTLM “attention, focus and regulation”.',
    ),
    [
      [
        'Sait prendre la parole devant un groupe : voix audible au fond de la salle ou au micro, temps de parole prévu tenu.',
        'Can speak in front of a group: voice audible at the back of the room or on the microphone, planned speaking time kept.',
      ],
      [
        'Sait tenir le regard et le débit : regard vers le groupe ou la caméra au moins 80 % du temps, débit posé.',
        'Can hold eye contact and pace: looking at the group or the camera at least 80% of the time, a steady pace.',
      ],
      [
        'Sait souligner l’essentiel : pause de deux secondes avant chaque notion clé, variations de débit et de volume, tics de langage réduits de moitié.',
        'Can highlight what matters: a two-second pause before each key idea, variations in pace and volume, verbal tics cut by half.',
      ],
      [
        'Sait garder sa présence sous pression : même posture en cas de panne, de question hostile ou de groupe fatigué, énergie adaptée au moment.',
        'Can keep presence under pressure: same posture through a breakdown, a hostile question or a tired group, energy suited to the moment.',
      ],
      [
        'Sait régler son rythme sur l’attention du groupe : rythme changé dès que l’attention décroche, présence égale en salle et à distance, extraits repris comme modèles dans la bibliothèque vidéo.',
        'Can tune pace to the group’s attention: pace changed as soon as attention drops, equal presence in the room and remotely, clips reused as models in the video library.',
      ],
    ],
  ),
  skill(
    'S2',
    tx(
      'Raconter et capter : accroches, enjeux, histoires',
      'Tell and engage: hooks, stakes, stories',
    ),
    tx(
      'VTLM « attention, concentration et régulation » et « connaissances et mémoire ».',
      'VTLM “attention, focus and regulation” and “knowledge and memory”.',
    ),
    [
      [
        'Sait introduire une séance : plan et objectif annoncés en ouverture.',
        'Can open a session: outline and objective stated at the start.',
      ],
      [
        'Sait ouvrir sur une accroche : cas, question ou chiffre lié à l’objectif, en moins d’une minute.',
        'Can open with a hook: a case, question or figure tied to the objective, in under a minute.',
      ],
      [
        'Sait raconter un incident en cinq temps : contexte, tension, décision, conséquence et leçon en moins de trois minutes, au service d’une notion, histoire versée dans la bibliothèque d’incidents.',
        'Can tell an incident in five beats: context, tension, decision, consequence and lesson in under three minutes, serving one idea, story added to the incident library.',
      ],
      [
        'Sait choisir l’histoire qui parle au public : enjeu rendu personnel pour le rôle (« ton code », « ton client »), anecdote sans valeur coupée.',
        'Can pick the story that speaks to the audience: stakes made personal for the role (“your code”, “your customer”), pointless anecdotes cut.',
      ],
      [
        'Sait ancrer chaque notion clé dans une histoire vraie : notion retrouvée par les apprenants à J+7 grâce à l’histoire, confidentialité des cas respectée, histoires reprises par d’autres formateurs.',
        'Can anchor every key idea in a true story: idea recalled by learners at day 7 thanks to the story, confidentiality of cases respected, stories reused by other trainers.',
      ],
    ],
  ),
  skill(
    'S3',
    tx('Écouter, lire la salle et s’adapter', 'Listen, read the room and adapt'),
    tx(
      'VTLM « permettre l’apprentissage », HITS 7 (questionnement).',
      'VTLM “enabling learning”, HITS 7 (questioning).',
    ),
    [
      [
        'Sait repérer les signaux évidents du groupe : silence, bavardage ou décrochage notés, au plus tard après la séance.',
        'Can spot the group’s obvious signals: silence, chatter or disengagement noted, at the latest after the session.',
      ],
      [
        'Sait reformuler avant de répondre : question reformulée et confirmée par la personne avant la réponse.',
        'Can rephrase before answering: question rephrased and confirmed by the person before the answer.',
      ],
      [
        'Sait ajuster le rythme en cours de séance : pouls du groupe pris à mi-séance, rythme modifié quand la confusion ou la fatigue apparaît.',
        'Can adjust pace during the session: the group’s pulse taken halfway, pace changed when confusion or fatigue appears.',
      ],
      [
        'Sait distinguer confusion, désaccord et ennui : réponse adaptée à chacun, imprévu géré sans perdre l’objectif, adaptation notée au carnet de vol avec sa raison.',
        'Can tell confusion, disagreement and boredom apart: a fitting response to each, the unexpected handled without losing the objective, adaptation written in the logbook with its reason.',
      ],
      [
        'Sait lire en continu les signaux du groupe, différences culturelles comprises : plan modifié quand les signaux contredisent la prévision, effet de l’adaptation vérifié, pratique transmise à un pair.',
        'Can read the group’s signals continuously, cultural differences included: plan changed when the signals contradict the forecast, effect of the adaptation checked, practice passed on to a peer.',
      ],
    ],
  ),
  skill(
    'S4',
    tx(
      'Animer le groupe, en salle et à distance',
      'Facilitate the group, in the room and remotely',
    ),
    tx('HITS 5 (apprentissage collaboratif).', 'HITS 5 (collaborative learning).'),
    [
      [
        'Sait animer un exposé : temps tenu, questions accueillies.',
        'Can deliver a talk: timing kept, questions welcomed.',
      ],
      [
        'Sait lancer une activité en binôme ou en groupe : consigne écrite, minuteur visible, livrable attendu.',
        'Can launch a pair or group activity: written instructions, visible timer, expected output.',
      ],
      [
        'Sait faire participer tout le groupe : silencieux sollicités, outils du distanciel maîtrisés (sondages, sous-groupes, chat).',
        'Can get the whole group involved: quiet people invited in, remote tools mastered (polls, breakout rooms, chat).',
      ],
      [
        'Sait gérer les participants difficiles : monopolisation, scepticisme et retrait traités avec tact, temps de parole du formateur sous 40 % sur les phases actives.',
        'Can handle difficult participants: monopolising, scepticism and withdrawal handled with tact, trainer talking time under 40% in active phases.',
      ],
      [
        'Sait faire travailler le groupe plus que lui-même : parole répartie, rôles et temps courts, hiérarchie et contraintes du distanciel prises en compte, recadrage sans perte de confiance.',
        'Can make the group work more than the trainer: speaking shared, short roles and slots, hierarchy and remote constraints taken into account, refocusing without loss of trust.',
      ],
    ],
  ),
  skill(
    'S5',
    tx('Tenir sa crédibilité face aux experts', 'Hold credibility with experts'),
    tx(
      'Un public d’adultes experts (devs, TAM, PO) qui construisent ou vendent le produit.',
      'An audience of expert adults (devs, TAMs, POs) who build or sell the product.',
    ),
    [
      [
        'Sait répondre aux questions courantes de son module : réponses exactes sur le contenu prévu.',
        'Can answer the usual questions on their module: accurate answers on the planned content.',
      ],
      [
        'Sait dire « je ne sais pas » et revenir vers le groupe : réponse apportée sous 48 heures, toutes les questions en attente bouclées.',
        'Can say “I don’t know” and get back to the group: answer given within 48 hours, every open question closed.',
      ],
      [
        'Sait distinguer ce qu’il sait, suppose et ignore : distinction dite explicitement, sources et démonstrations à l’appui.',
        'Can separate what they know, assume and don’t know: the distinction said out loud, backed by sources and demonstrations.',
      ],
      [
        'Sait faire des experts de la salle une ressource : experts sollicités sans perdre le fil, désaccord technique tenu avec calme et arguments.',
        'Can turn the experts in the room into a resource: experts called upon without losing the thread, technical disagreement held calmly and with arguments.',
      ],
      [
        'Sait tenir un échange technique sans perdre l’objectif : affirmations prouvées, limites dites, reprise de la main avec calme, retours favorables des participants experts.',
        'Can hold a technical exchange without losing the objective: claims proven, limits stated, control taken back calmly, positive feedback from expert participants.',
      ],
    ],
  ),
  skill(
    'S6',
    tx('Créer la sécurité psychologique', 'Create psychological safety'),
    tx(
      'VTLM « permettre l’apprentissage » (un climat où l’on ose).',
      'VTLM “enabling learning” (a climate where people dare).',
    ),
    [
      [
        'Sait corriger une erreur sans blesser : correction factuelle, sans ironie.',
        'Can correct a mistake without hurting: factual correction, no irony.',
      ],
      [
        'Sait normaliser l’erreur : erreurs présentées comme fréquentes et utiles, questions remerciées.',
        'Can normalise mistakes: mistakes presented as common and useful, questions thanked.',
      ],
      [
        'Sait poser et faire respecter les règles du groupe : droit à l’erreur, pas de moquerie et confidentialité annoncés en ouverture et tenus, erreur publique transformée en apprentissage pour tous.',
        'Can set and uphold group rules: right to make mistakes, no mockery and confidentiality stated at the start and kept, a public mistake turned into learning for all.',
      ],
      [
        'Sait montrer ses propres erreurs et désamorcer la gêne : erreur personnelle liée au sujet racontée, moment de gêne désamorcé, confiance rétablie.',
        'Can show their own mistakes and defuse embarrassment: a personal mistake about the topic told, an awkward moment defused, trust restored.',
      ],
      [
        'Sait rendre l’erreur sans danger, hiérarchie et culture comprises : intervention immédiate si une moquerie ou une pression fait taire quelqu’un, questions spontanées en hausse, enquête anonyme favorable.',
        'Can make mistakes safe, hierarchy and culture included: immediate intervention when mockery or pressure silences someone, spontaneous questions on the rise, favourable anonymous survey.',
      ],
    ],
  ),
  skill(
    'S7',
    tx(
      'Réflexivité : demander, recevoir et utiliser le feedback',
      'Reflection: ask for, take and use feedback',
    ),
    tx(
      'HITS 9 (métacognition), appliqué à sa propre pratique.',
      'HITS 9 (metacognition), applied to one’s own practice.',
    ),
    [
      [
        'Sait recevoir un feedback : feedback écouté sans justification, une action retenue.',
        'Can take feedback: feedback heard without justifying, one action kept.',
      ],
      [
        'Sait analyser sa propre vidéo avec la grille : dix minutes revues, trois moments notés, un point d’action choisi.',
        'Can analyse their own video with the grid: ten minutes reviewed, three moments noted, one action point chosen.',
      ],
      [
        'Sait demander un feedback ciblé et l’appliquer : observation demandée sur un seul point, point travaillé trois séances de suite.',
        'Can ask for targeted feedback and apply it: observation asked on a single point, point worked on three sessions in a row.',
      ],
      [
        'Sait piloter sa progression par les données : carnet de vol, vidéos et résultats des apprenants utilisés, progrès prouvé par deux extraits avant et après.',
        'Can steer their progress with data: logbook, videos and learner results used, progress proven by two clips, before and after.',
      ],
      [
        'Sait conduire sa pratique délibérée : un seul point à la fois, critère mesuré avant et après, cible changée selon les données, méthode partagée avec l’équipe.',
        'Can run their own deliberate practice: one point at a time, criterion measured before and after, target changed from the data, method shared with the team.',
      ],
    ],
  ),
  skill(
    'S8',
    tx('Transmettre : co-animer, observer, coacher', 'Pass it on: co-teach, observe, coach'),
    tx(
      'Coaching individuel ciblé (Kraft et Blazar).',
      'Targeted one-to-one coaching (Kraft and Blazar).',
    ),
    [
      [
        'Sait observer la séance d’un collègue : observation complète, notes prises.',
        'Can observe a colleague’s session: full observation, notes taken.',
      ],
      [
        'Sait donner un feedback factuel : « j’ai vu, j’ai entendu », un point fort et un point d’action.',
        'Can give factual feedback: “I saw, I heard”, one strength and one action point.',
      ],
      [
        'Sait observer avec la grille et transmettre une technique : un seul point d’action proposé, fiche d’instruction TWI écrite pour l’équipe, supports et vidéos versés dans la bibliothèque.',
        'Can observe with the grid and pass on a technique: a single action point suggested, a TWI instruction sheet written for the team, materials and videos added to the library.',
      ],
      [
        'Sait coacher un pair sur un cycle complet : voir, nommer, pratiquer, vérifier, progression du pair mesurée sur la grille.',
        'Can coach a peer through a full cycle: see, name, practise, check, the peer’s progress measured on the grid.',
      ],
      [
        'Sait former un formateur : nouveau formateur amené au grade 2, dose de feedback ajustée à son niveau et à sa confiance, cycles de coaching documentés.',
        'Can train a trainer: a new trainer brought to grade 2, amount of feedback adjusted to their level and confidence, coaching cycles documented.',
      ],
    ],
  ),
];
