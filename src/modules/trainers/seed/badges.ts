import type { MicroBadge, Validation, Where } from '../types';
import { tx } from './skills';

type Pair = [string, string];

const badge = (
  id: string,
  where: Where,
  validation: Validation,
  target: number,
  title: Pair,
  step: Pair,
  keyPoints: Pair,
  why: Pair,
  evidence: Pair,
): MicroBadge => ({
  id,
  skill: id.split('.')[0]!,
  title: tx(...title),
  step: tx(...step),
  keyPoints: tx(...keyPoints),
  why: tx(...why),
  where,
  validation,
  evidence: tx(...evidence),
  target,
});

/** The first micro-badges, kept with their ids: trainers may already hold them. */
const FIRST: MicroBadge[] = [
  badge(
    'H1.1',
    'doc',
    'auto',
    2,
    ['Verbe d’action', 'Action verb'],
    ['Écrire les objectifs d’une séance.', 'Write the objectives of a session.'],
    [
      'Un verbe observable (identifier, configurer, expliquer) ; une condition ; un critère de réussite.',
      'An observable verb (identify, configure, explain); a condition; a success criterion.',
    ],
    [
      'Un objectif observable se vérifie en séance.',
      'An observable objective can be checked in the session.',
    ],
    [
      'Fiche module avec des objectifs au bon format',
      'Module sheet with objectives in the right format',
    ],
  ),
  badge(
    'H1.2',
    'doc',
    'coach',
    3,
    ['Entretien commanditaire', 'Sponsor interview'],
    [
      'Mener un entretien de besoin de 30 minutes avec le manager des apprenants.',
      'Hold a 30-minute needs interview with the learners’ manager.',
    ],
    [
      'Partir d’un problème observé au poste ; demander un exemple récent ; noter le comportement attendu.',
      'Start from a problem seen on the job; ask for a recent example; write down the expected behaviour.',
    ],
    [
      'Le besoin exprimé n’est pas toujours le problème réel.',
      'The stated need is not always the real problem.',
    ],
    ['Compte rendu dans la fiche besoin', 'Notes in the needs sheet'],
  ),
  badge(
    'H1.3',
    'doc',
    'auto',
    4,
    ['Hors périmètre', 'Out of scope'],
    [
      'Écrire ce que le module ne traite pas, et pourquoi.',
      'Write what the module does not cover, and why.',
    ],
    [
      'Une à trois exclusions ; la raison de chacune ; où trouver la suite.',
      'One to three exclusions; the reason for each; where to go next.',
    ],
    ['Dire non protège le temps des notions clés.', 'Saying no protects the time for key ideas.'],
    ['Section « Hors périmètre » remplie', '“Out of scope” section filled in'],
  ),
  badge(
    'H2.1',
    'doc',
    'peer',
    2,
    ['Arc complet', 'Full arc'],
    ['Construire une séance en six temps.', 'Build a session in six parts.'],
    [
      'Accroche, objectif, explication, pratique guidée, pratique autonome, synthèse ; chaque temps visible dans le déroulé.',
      'Hook, objective, explanation, guided practice, independent practice, summary; each part visible in the plan.',
    ],
    [
      'Une structure claire libère l’attention pour le contenu.',
      'A clear structure frees attention for the content.',
    ],
    ['Déroulé de séance', 'Session plan'],
  ),
  badge(
    'H2.2',
    'doc',
    'auto',
    3,
    ['Tranches de 15', '15-minute slices'],
    [
      'Découper un module en séquences de 15 minutes au plus.',
      'Split a module into sequences of 15 minutes at most.',
    ],
    [
      'Alterner explication et activité ; une seule notion nouvelle par séquence ; une durée écrite pour chaque séquence.',
      'Alternate explanation and activity; one new idea per sequence; a duration written for each sequence.',
    ],
    ['La mémoire de travail sature vite.', 'Working memory fills up quickly.'],
    ['Déroulé minuté', 'Timed session plan'],
  ),
  badge(
    'H2.3',
    'mooc',
    'auto',
    4,
    ['Avant / après', 'Before / after'],
    [
      'Ajouter une préparation et un prolongement au module dans le MOOC.',
      'Add a preparation and a follow-up to the module in the MOOC.',
    ],
    [
      '10 minutes avant, au plus ; un exercice après, au poste ; un lien depuis la séance.',
      'At most 10 minutes before; one exercise after, on the job; a link from the session.',
    ],
    [
      'L’apprentissage ne s’arrête pas à la salle.',
      'Learning does not stop at the classroom door.',
    ],
    ['Deux activités liées au module', 'Two activities linked to the module'],
  ),
  badge(
    'H3.1',
    'doc',
    'peer',
    2,
    ['Exemple travaillé', 'Worked example'],
    [
      'Rédiger un exemple résolu pas à pas pour une notion clé.',
      'Write a step-by-step solved example for a key idea.',
    ],
    [
      'Chaque étape écrite ; le raisonnement à côté de l’action ; une capture pour chaque étape délicate.',
      'Every step written; the reasoning next to the action; a screenshot for each tricky step.',
    ],
    [
      'Un exemple résolu allège la charge du novice.',
      'A solved example lightens the novice’s load.',
    ],
    ['Page d’exemple dans la doc du module', 'Example page in the module docs'],
  ),
  badge(
    'H3.2',
    'session',
    'peer',
    3,
    ['Je fais, on fait, vous faites', 'I do, we do, you do'],
    ['Enchaîner les trois temps sur une notion.', 'Run the three stages on one idea.'],
    [
      'Verbaliser son raisonnement ; refaire avec le groupe ; laisser faire seul.',
      'Say your reasoning out loud; do it again with the group; let them do it alone.',
    ],
    ['Le guidage s’efface au rythme du groupe.', 'Guidance fades at the group’s pace.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'H3.3',
    'session',
    'peer',
    5,
    ['Contre-exemple', 'Counter-example'],
    [
      'Montrer un contre-exemple juste après l’exemple.',
      'Show a counter-example right after the example.',
    ],
    [
      'Même contexte ; une seule différence ; demander au groupe ce qui change.',
      'Same context; a single difference; ask the group what changes.',
    ],
    ['Le contraste fixe la limite de la notion.', 'Contrast sets the boundary of the idea.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'H4.1',
    'doc',
    'peer',
    2,
    ['Étape invisible', 'Invisible step'],
    [
      'Lister les étapes qu’un expert fait sans y penser.',
      'List the steps an expert takes without thinking.',
    ],
    [
      'Faire la tâche en se filmant ; noter chaque micro-décision ; faire relire par un novice.',
      'Do the task while filming yourself; note every micro-decision; have a novice read it.',
    ],
    ['L’expert oublie ce qui est devenu automatique.', 'Experts forget what has become automatic.'],
    [
      'Fiche de décomposition : étapes, points clés, raisons',
      'Breakdown sheet: steps, key points, reasons',
    ],
  ),
  badge(
    'H4.2',
    'doc',
    'peer',
    3,
    ['Modèle mental', 'Mental model'],
    [
      'Dessiner le schéma d’une notion et écrire sa limite.',
      'Draw the diagram of an idea and write down its limit.',
    ],
    [
      'Un seul schéma ; trois à cinq éléments ; une phrase « ce modèle ne marche plus quand… ».',
      'A single diagram; three to five elements; one sentence “this model stops working when…”.',
    ],
    [
      'Un modèle sans limite devient une idée fausse.',
      'A model without a limit becomes a misconception.',
    ],
    ['Schéma et limite dans la doc du module', 'Diagram and limit in the module docs'],
  ),
  badge(
    'H4.3',
    'session',
    'peer',
    4,
    ['Réexplication croisée', 'Cross-role explain-back'],
    [
      'Faire réexpliquer une notion par un apprenant d’un autre rôle.',
      'Have a learner from another role explain an idea back.',
    ],
    [
      'Un TAM ou un PO pour une notion de dev, ou l’inverse ; ne pas aider ; noter les écarts.',
      'A TAM or a PO for a dev idea, or the other way round; don’t help; note the gaps.',
    ],
    [
      'Si l’apprenant n’a pas appris, le formateur n’a pas enseigné.',
      'If the learner hasn’t learned, the trainer hasn’t taught.',
    ],
    ['Note des écarts et de leur correction', 'Note of the gaps and how they were fixed'],
  ),
  badge(
    'H5.1',
    'lab',
    'auto',
    2,
    ['Plan B', 'Plan B'],
    [
      'Tester le lab la veille et écrire le plan B.',
      'Test the lab the day before and write plan B.',
    ],
    [
      'Lancer le lab de bout en bout ; noter la panne la plus probable ; préparer une version hors ligne ou une vidéo.',
      'Run the lab end to end; note the most likely failure; prepare an offline version or a video.',
    ],
    ['Une panne sans plan B coûte la séance.', 'A breakdown without a plan B costs the session.'],
    ['Test du lab daté et plan B rempli', 'Dated lab test and plan B filled in'],
  ),
  badge(
    'H5.2',
    'lab',
    'auto',
    3,
    ['Trois paliers', 'Three tiers'],
    ['Proposer le lab en trois niveaux de guidage.', 'Offer the lab at three levels of guidance.'],
    [
      'Pas à pas, puis indices, puis scénario ouvert ; même objectif aux trois niveaux ; l’apprenant choisit et peut changer.',
      'Step by step, then hints, then an open scenario; the same objective at all three levels; learners choose and can switch.',
    ],
    [
      'Le bon niveau de guidage dépend de l’expertise.',
      'The right level of guidance depends on expertise.',
    ],
    ['Les trois versions publiées', 'All three versions published'],
  ),
  badge(
    'H5.3',
    'session',
    'peer',
    4,
    ['Débrief en trois questions', 'Three-question debrief'],
    ['Animer un débriefing après le lab.', 'Run a debrief after the lab.'],
    [
      'Qu’avez-vous observé ? Pourquoi ? Que ferez-vous au poste ?',
      'What did you see? Why? What will you do on the job?',
    ],
    [
      'Sans débriefing, le lab reste une manipulation.',
      'Without a debrief, a lab is just button-pushing.',
    ],
    ['Extrait vidéo ou notes du débriefing', 'Video clip or debrief notes'],
  ),
  badge(
    'H6.1',
    'mooc',
    'auto',
    1,
    ['Diagnostic d’entrée', 'Entry check'],
    ['Ouvrir la séance par un quiz de positionnement.', 'Open the session with a placement quiz.'],
    [
      'Trois questions ; une par prérequis ; lire les résultats avant d’expliquer.',
      'Three questions; one per prerequisite; read the results before explaining.',
    ],
    [
      'On enseigne mieux quand on sait ce que le groupe ignore.',
      'You teach better when you know what the group doesn’t know.',
    ],
    ['Résultats du quiz', 'Quiz results'],
  ),
  badge(
    'H6.2',
    'lab',
    'peer',
    3,
    ['Deux voies', 'Two tracks'],
    ['Préparer une activité en deux variantes.', 'Prepare an activity in two variants.'],
    [
      'Exemple travaillé pour les novices ; problème d’abord pour les experts ; même objectif.',
      'Worked example for novices; problem first for experts; same objective.',
    ],
    ['Ce qui aide un novice freine un expert.', 'What helps a novice slows an expert down.'],
    ['Les deux variantes publiées', 'Both variants published'],
  ),
  badge(
    'H6.3',
    'session',
    'peer',
    4,
    ['Expert de la salle', 'Expert in the room'],
    [
      'Faire intervenir un participant expert sur un point.',
      'Bring in an expert participant on one point.',
    ],
    [
      'Lui demander son accord ; cadrer à deux minutes ; reprendre la main par un résumé.',
      'Ask for their agreement; frame it at two minutes; take back control with a summary.',
    ],
    [
      'L’expertise de la salle enrichit la séance.',
      'The expertise in the room enriches the session.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'H7.1',
    'session',
    'peer',
    2,
    ['Trois secondes', 'Three seconds'],
    ['Attendre trois secondes après chaque question.', 'Wait three seconds after every question.'],
    [
      'Compter mentalement ; ne pas répondre soi-même ; relancer sans changer la question.',
      'Count in your head; don’t answer yourself; prompt again without changing the question.',
    ],
    [
      'Le silence laisse réfléchir ceux qui ne répondent pas les premiers.',
      'Silence gives those who don’t answer first time to think.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'H7.2',
    'mooc',
    'auto',
    4,
    ['Question-charnière', 'Hinge question'],
    [
      'Écrire une question à choix dont chaque mauvaise réponse révèle une idée fausse.',
      'Write a multiple-choice question where each wrong answer reveals a misconception.',
    ],
    [
      'Une idée fausse par distracteur ; une réponse en moins d’une minute ; une décision prévue pour chaque résultat.',
      'One misconception per distractor; an answer in under a minute; a planned decision for each result.',
    ],
    ['La réponse dit si l’on peut avancer.', 'The answer tells you whether you can move on.'],
    ['Question étiquetée dans la banque du module', 'Tagged question in the module’s bank'],
  ),
  badge(
    'H7.3',
    'session',
    'auto',
    3,
    ['Tout le monde répond', 'Everyone answers'],
    [
      'Faire répondre tout le groupe trois fois par séance.',
      'Get the whole group to answer three times per session.',
    ],
    [
      'Sondage, chat ou ardoise ; jamais « des questions ? » ; lire les réponses avant d’avancer.',
      'Poll, chat or mini whiteboard; never “any questions?”; read the answers before moving on.',
    ],
    [
      'Une main levée ne dit rien des silencieux.',
      'A raised hand tells you nothing about the quiet ones.',
    ],
    ['Trois sondages enregistrés', 'Three recorded polls'],
  ),
  badge(
    'H8.1',
    'mooc',
    'auto',
    3,
    ['J+7', 'Day 7'],
    ['Programmer un rappel à J+7 dans le MOOC.', 'Schedule a day-7 reminder in the MOOC.'],
    [
      'Trois questions de récupération ; sans support ; une correction expliquée.',
      'Three retrieval questions; no notes; an explained correction.',
    ],
    [
      'Se rappeler renforce la mémoire mieux que relire.',
      'Recalling strengthens memory better than rereading.',
    ],
    ['Rappel publié et envoyé', 'Reminder published and sent'],
  ),
  badge(
    'H8.2',
    'mooc',
    'auto',
    5,
    ['J+30', 'Day 30'],
    ['Mesurer la rétention à J+30.', 'Measure retention at day 30.'],
    [
      'Les mêmes notions qu’à J+7 ; un taux de réussite par question ; la comparaison avec la séance.',
      'The same ideas as at day 7; a success rate per question; the comparison with the session.',
    ],
    ['Ce qui reste à un mois est ce qui compte.', 'What is left after a month is what counts.'],
    ['Résultats à J+30 du module', 'Day-30 results for the module'],
  ),
  badge(
    'H8.3',
    'doc',
    'coach',
    4,
    ['Retour terrain', 'On-the-job check'],
    [
      'Relever un indicateur au poste avec le manager des apprenants.',
      'Track one on-the-job indicator with the learners’ manager.',
    ],
    [
      'Un seul indicateur ; avant et après ; une source vérifiable (revue de code, tickets).',
      'A single indicator; before and after; a verifiable source (code review, tickets).',
    ],
    ['Le transfert au poste est le vrai but.', 'Transfer to the job is the real goal.'],
    [
      'Indicateur avant et après dans la fiche module',
      'Before-and-after indicator in the module sheet',
    ],
  ),
  badge(
    'S1.1',
    'session',
    'peer',
    2,
    ['Regard', 'Eye contact'],
    [
      'Regarder le groupe ou la caméra au moins 80 % du temps d’exposé.',
      'Look at the group or the camera at least 80% of the talk.',
    ],
    [
      'Notes en mots-clés ; diapos derrière soi ; caméra à hauteur des yeux à distance.',
      'Keyword notes; slides behind you; camera at eye level when remote.',
    ],
    [
      'Le regard tient l’attention et permet de lire la salle.',
      'Eye contact holds attention and lets you read the room.',
    ],
    ['Extrait vidéo de 5 minutes', '5-minute video clip'],
  ),
  badge(
    'S1.2',
    'session',
    'peer',
    3,
    ['Pause clé', 'Key pause'],
    [
      'Marquer une pause de deux secondes avant chaque notion clé.',
      'Pause for two seconds before each key idea.',
    ],
    [
      'Annoncer le point important ; se taire ; reprendre plus lentement.',
      'Announce the important point; go quiet; resume more slowly.',
    ],
    ['Le silence signale ce qui compte.', 'Silence signals what matters.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S1.3',
    'logbook',
    'peer',
    1,
    ['Moitié moins de tics', 'Half the tics'],
    [
      'Diviser par deux ses tics de langage sur dix minutes.',
      'Halve your verbal tics over ten minutes.',
    ],
    [
      'Les compter sur une vidéo ; les remplacer par une pause ; recompter à la séance suivante.',
      'Count them on a video; replace them with a pause; count again at the next session.',
    ],
    ['Les tics brouillent le message.', 'Tics blur the message.'],
    ['Deux comptages, avant et après', 'Two counts, before and after'],
  ),
  badge(
    'S2.1',
    'session',
    'peer',
    2,
    ['Accroche', 'Hook'],
    [
      'Ouvrir la séance sur un cas, une question ou un chiffre.',
      'Open the session with a case, a question or a figure.',
    ],
    [
      'Liée à l’objectif ; moins d’une minute ; vraie et vérifiable.',
      'Tied to the objective; under a minute; true and verifiable.',
    ],
    ['L’accroche crée le besoin d’apprendre.', 'A hook creates the need to learn.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S2.2',
    'session',
    'peer',
    3,
    ['Histoire en cinq temps', 'Five-beat story'],
    ['Raconter un incident en cinq temps.', 'Tell an incident in five beats.'],
    [
      'Contexte, tension, décision, conséquence, leçon ; moins de trois minutes ; une notion par histoire.',
      'Context, tension, decision, consequence, lesson; under three minutes; one idea per story.',
    ],
    ['Un récit se retient mieux qu’une liste.', 'A story is remembered better than a list.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S2.3',
    'doc',
    'auto',
    5,
    ['Bibliothèque d’incidents', 'Incident library'],
    [
      'Verser une histoire anonymisée dans la doc de l’équipe.',
      'Add an anonymised story to the team docs.',
    ],
    [
      'Client et personnes anonymisés ; les cinq temps ; la notion qu’elle illustre.',
      'Customer and people anonymised; the five beats; the idea it illustrates.',
    ],
    ['Une bonne histoire sert à toute l’équipe.', 'A good story serves the whole team.'],
    ['Page publiée au gabarit', 'Page published from the template'],
  ),
  badge(
    'S3.1',
    'session',
    'peer',
    2,
    ['Reformulation', 'Rephrasing'],
    ['Reformuler la question avant d’y répondre.', 'Rephrase the question before answering it.'],
    [
      '« Si je comprends bien… » ; vérifier d’un regard ; répondre au groupe, pas seulement à la personne.',
      '“If I understand correctly…”; check with a glance; answer the group, not only the person.',
    ],
    [
      'On répond souvent à une autre question que celle posée.',
      'We often answer a different question from the one asked.',
    ],
    ['Trois reformulations sur une vidéo', 'Three rephrasings on a video'],
  ),
  badge(
    'S3.2',
    'session',
    'auto',
    3,
    ['Prise de pouls', 'Pulse check'],
    [
      'Prendre le pouls du groupe à mi-séance et ajuster.',
      'Take the group’s pulse halfway through and adjust.',
    ],
    [
      'Une question sur le rythme ou la clarté ; réponse anonyme ; annoncer ce qui change.',
      'One question on pace or clarity; anonymous answer; say what changes.',
    ],
    [
      'Un groupe ne dit pas toujours qu’il décroche.',
      'A group doesn’t always say it is losing track.',
    ],
    ['Sondage et ajustement noté', 'Poll and adjustment noted'],
  ),
  badge(
    'S3.3',
    'logbook',
    'coach',
    4,
    ['Changement de cap', 'Change of course'],
    [
      'Noter dans le carnet une adaptation faite en direct, et sa raison.',
      'Write a live adaptation, and its reason, in the logbook.',
    ],
    [
      'Le signal vu ; la décision prise ; l’effet observé.',
      'The signal seen; the decision taken; the effect observed.',
    ],
    ['Une adaptation notée devient une compétence.', 'An adaptation written down becomes a skill.'],
    ['Entrée du carnet de vol', 'Logbook entry'],
  ),
  badge(
    'S4.1',
    'session',
    'peer',
    2,
    ['Binômes', 'Pairs'],
    [
      'Lancer une activité en binôme avec consigne écrite et minuteur.',
      'Launch a pair activity with written instructions and a timer.',
    ],
    [
      'Consigne à l’écran ; minuteur visible ; un livrable attendu.',
      'Instructions on screen; visible timer; one expected output.',
    ],
    ['Une consigne orale se perd.', 'Spoken instructions get lost.'],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S4.2',
    'session',
    'peer',
    3,
    ['Sous-groupes à distance', 'Remote breakouts'],
    ['Animer une activité en salles de sous-groupe.', 'Run an activity in breakout rooms.'],
    [
      'Consigne copiée dans chaque salle ; passage dans chaque salle ; restitution d’une phrase par groupe.',
      'Instructions pasted in every room; a visit to every room; one-sentence report-back per group.',
    ],
    [
      'À distance, la parole se concentre sur quelques-uns.',
      'Remotely, a few people do all the talking.',
    ],
    ['Enregistrement de la séance', 'Session recording'],
  ),
  badge(
    'S4.3',
    'session',
    'peer',
    4,
    ['Sous 40 %', 'Under 40%'],
    [
      'Parler moins de 40 % du temps sur une phase active.',
      'Talk less than 40% of the time in an active phase.',
    ],
    [
      'Questions ouvertes ; travail en groupe ; mesure sur la vidéo.',
      'Open questions; group work; measured on the video.',
    ],
    ['Celui qui travaille est celui qui apprend.', 'Whoever does the work does the learning.'],
    ['Mesure du temps de parole', 'Talking-time measure'],
  ),
  badge(
    'S5.1',
    'logbook',
    'coach',
    2,
    ['Je reviens vers vous', 'I’ll get back to you'],
    [
      'Répondre sous 48 heures à chaque question restée ouverte.',
      'Answer every open question within 48 hours.',
    ],
    [
      'Noter la question en séance ; chercher la source ; répondre à tout le groupe.',
      'Write the question down in the session; find the source; answer the whole group.',
    ],
    [
      'Une promesse tenue vaut plus qu’une réponse improvisée.',
      'A promise kept is worth more than an improvised answer.',
    ],
    ['Liste des questions bouclées', 'List of closed questions'],
  ),
  badge(
    'S5.2',
    'session',
    'peer',
    3,
    ['Sait, suppose, ignore', 'Know, assume, don’t know'],
    [
      'Distinguer dans une réponse ce que l’on sait, suppose ou ignore.',
      'In an answer, separate what you know, assume or don’t know.',
    ],
    [
      'Le dire explicitement ; donner sa source ; proposer de vérifier ensemble.',
      'Say it explicitly; give your source; offer to check together.',
    ],
    [
      'Être clair sur ses limites renforce la crédibilité.',
      'Being clear about your limits builds credibility.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S5.3',
    'session',
    'peer',
    4,
    ['Preuve à l’écran', 'Proof on screen'],
    [
      'Répondre à une objection par une démonstration ou une source montrée.',
      'Answer an objection with a demonstration or a source on screen.',
    ],
    [
      'Rester calme ; montrer plutôt qu’affirmer ; revenir à l’objectif.',
      'Stay calm; show rather than assert; get back to the objective.',
    ],
    [
      'Devant des experts, la preuve vaut mieux que l’autorité.',
      'With experts, proof beats authority.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S6.1',
    'session',
    'peer',
    3,
    ['Règles du jeu', 'Ground rules'],
    ['Poser les règles en ouverture de séance.', 'Set the rules at the start of the session.'],
    [
      'Droit à l’erreur ; pas de moquerie ; confidentialité des cas.',
      'Right to make mistakes; no mockery; cases stay confidential.',
    ],
    [
      'Un cadre dit à voix haute rend la prise de risque possible.',
      'A frame said out loud makes risk-taking possible.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S6.2',
    'session',
    'peer',
    2,
    ['Merci pour l’erreur', 'Thanks for the mistake'],
    [
      'Transformer une erreur publique en apprentissage pour tous.',
      'Turn a public mistake into learning for everyone.',
    ],
    [
      'Remercier ; montrer ce que l’erreur révèle ; ne plus nommer la personne.',
      'Say thank you; show what the mistake reveals; stop naming the person.',
    ],
    [
      'Chaque erreur bien traitée en fait oser d’autres.',
      'Every mistake handled well makes others dare.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S6.3',
    'session',
    'peer',
    4,
    ['Ma propre erreur', 'My own mistake'],
    [
      'Raconter une erreur personnelle liée au sujet.',
      'Tell a personal mistake related to the topic.',
    ],
    ['Vraie ; courte ; avec ce qu’elle a appris.', 'True; short; with what it taught you.'],
    [
      'Le formateur montre qu’on peut se tromper et progresser.',
      'The trainer shows that you can get it wrong and improve.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S7.1',
    'logbook',
    'auto',
    2,
    ['Revue vidéo', 'Video review'],
    [
      'Revoir dix minutes de sa séance avec la grille.',
      'Review ten minutes of your session with the grid.',
    ],
    [
      'Une seule compétence observée ; trois moments notés ; un point d’action choisi.',
      'A single skill observed; three moments noted; one action point chosen.',
    ],
    ['On ne se voit pas enseigner sans vidéo.', 'You can’t see yourself teach without video.'],
    ['Fiche de revue remplie', 'Review sheet filled in'],
  ),
  badge(
    'S7.2',
    'logbook',
    'coach',
    3,
    ['Un point à la fois', 'One point at a time'],
    [
      'Travailler le même point d’action trois séances de suite.',
      'Work on the same action point three sessions in a row.',
    ],
    [
      'Écrit avant la séance ; vérifié après ; changé seulement une fois acquis.',
      'Written before the session; checked after; changed only once acquired.',
    ],
    [
      'La pratique délibérée vise un seul point à la fois.',
      'Deliberate practice targets one point at a time.',
    ],
    ['Trois entrées liées dans le carnet', 'Three linked logbook entries'],
  ),
  badge(
    'S7.3',
    'logbook',
    'peer',
    4,
    ['Avant / après vidéo', 'Before / after video'],
    [
      'Montrer deux extraits vidéo qui prouvent un progrès.',
      'Show two video clips that prove progress.',
    ],
    [
      'Même compétence ; même durée ; le critère mesuré sur les deux.',
      'Same skill; same length; the criterion measured on both.',
    ],
    ['Un progrès visible entretient la motivation.', 'Visible progress keeps motivation going.'],
    ['Les deux extraits et la mesure', 'Both clips and the measure'],
  ),
  badge(
    'S8.1',
    'session',
    'coach',
    2,
    ['J’ai vu, j’ai entendu', 'I saw, I heard'],
    [
      'Donner un feedback factuel à un pair après une observation.',
      'Give a peer factual feedback after an observation.',
    ],
    [
      'Des faits, pas des jugements ; un point fort ; un point d’action.',
      'Facts, not judgements; one strength; one action point.',
    ],
    [
      'Un fait se discute, un jugement se défend.',
      'A fact gets discussed; a judgement gets defended.',
    ],
    ['Fiche d’observation', 'Observation sheet'],
  ),
  badge(
    'S8.2',
    'doc',
    'peer',
    3,
    ['Fiche d’instruction', 'Instruction sheet'],
    [
      'Écrire la fiche de décomposition TWI d’une technique d’animation.',
      'Write the TWI breakdown sheet of a facilitation technique.',
    ],
    [
      'Étapes importantes qui commencent par un verbe ; points clés ; raisons.',
      'Important steps that start with a verb; key points; reasons.',
    ],
    [
      'Une technique écrite se transmet sans perte.',
      'A technique written down is passed on without loss.',
    ],
    ['Fiche publiée dans la doc de l’équipe', 'Sheet published in the team docs'],
  ),
  badge(
    'S8.3',
    'session',
    'coach',
    4,
    ['Cycle complet', 'Full cycle'],
    [
      'Coacher un pair sur un cycle : voir, nommer, pratiquer, vérifier.',
      'Coach a peer through a cycle: see, name, practise, check.',
    ],
    [
      'Un seul point ; répétition immédiate ; vérification à la séance suivante.',
      'A single point; immediate rehearsal; check at the next session.',
    ],
    [
      'Le coaching ciblé fait progresser plus vite que l’expérience seule.',
      'Targeted coaching brings faster progress than experience alone.',
    ],
    ['Cycle documenté dans le carnet de vol', 'Cycle documented in the logbook'],
  ),
];

/** Badges added so that every star of every skill has its own: ids .4 and .5. */
const ADDED: MicroBadge[] = [
  badge(
    'H1.4',
    'session',
    'peer',
    1,
    ['Boucle d’objectifs', 'Objective loop'],
    [
      'Rappeler les objectifs du module en synthèse et les vérifier avec le groupe.',
      'Recall the module’s objectives in the summary and check each one with the group.',
    ],
    [
      'Les objectifs de l’ouverture, mot pour mot ; une vérification rapide par objectif ; ce qui reste pour la suite.',
      'The objectives from the opening, word for word; a quick check per objective; what is left for next time.',
    ],
    [
      'Finir sur les objectifs montre aux apprenants ce qu’ils ont acquis.',
      'Ending on the objectives shows learners what they have gained.',
    ],
    [
      'Extrait vidéo ou diapositives d’ouverture et de synthèse',
      'Video clip or opening and summary slides',
    ],
  ),
  badge(
    'H1.5',
    'doc',
    'coach',
    5,
    ['Recadrage', 'Reframing'],
    [
      'Renégocier une demande de formation avec le commanditaire quand elle passe à côté du problème.',
      'Renegotiate a training request with the sponsor when it misses the problem.',
    ],
    [
      'Montrer le problème observé au poste ; proposer un autre périmètre ou un autre remède que la formation ; écrire ce qui est convenu.',
      'Show the problem seen on the job; offer another scope, or a remedy other than training; write down what is agreed.',
    ],
    [
      'Une formation qui répond au mauvais problème ne change rien au poste.',
      'Training that answers the wrong problem changes nothing on the job.',
    ],
    ['Note de recadrage validée par le commanditaire', 'Reframing note approved by the sponsor'],
  ),
  badge(
    'H2.4',
    'session',
    'peer',
    1,
    ['Dans les temps', 'On time'],
    [
      'Dérouler un module existant selon son plan, à 10 % près du minutage.',
      'Run an existing module as planned, within 10% of the timing.',
    ],
    [
      'Noter l’heure prévue de chaque étape ; regarder l’horloge à chaque transition ; couper une partie optionnelle plutôt que la synthèse.',
      'Write down the planned time of each step; check the clock at each transition; cut an optional part rather than the summary.',
    ],
    [
      'Tenir le temps protège la pratique et la synthèse de fin.',
      'Keeping time protects the practice and the closing summary.',
    ],
    ['Déroulé avec heures prévues et réelles', 'Plan with planned and actual times'],
  ),
  badge(
    'H2.5',
    'doc',
    'peer',
    5,
    ['Déroulé modèle', 'Model plan'],
    [
      'Publier un déroulé de séance que l’équipe reprend comme modèle.',
      'Publish a session plan the team takes up as a model.',
    ],
    [
      'Les six temps et leur durée ; les points de décision où réordonner ; ce qu’on coupe si une étape n’est pas acquise.',
      'The six parts and their timing; the decision points where you reorder; what to cut if a step is not acquired.',
    ],
    [
      'Un déroulé que d’autres peuvent animer diffuse une bonne conception au-delà d’un formateur.',
      'A plan others can run spreads good design beyond a single trainer.',
    ],
    [
      'Déroulé dans la bibliothèque de l’équipe, repris par un autre formateur',
      'Plan in the team library, taken up by another trainer',
    ],
  ),
  badge(
    'H3.4',
    'doc',
    'auto',
    1,
    ['Mots justes', 'Right words'],
    [
      'Écrire le glossaire des termes clés du module et s’y tenir.',
      'Write a glossary of the module’s key terms and stick to it.',
    ],
    [
      'Dix termes au plus ; une définition chacun, vérifiée dans les supports ; le même mot à chaque fois en séance.',
      'Ten terms at most; one definition each, checked against the materials; the same word every time in the session.',
    ],
    [
      'Changer de mot pour la même notion fait croire à une autre notion.',
      'Using another word for the same idea makes learners think it is another idea.',
    ],
    ['Glossaire dans la doc du module', 'Glossary in the module docs'],
  ),
  badge(
    'H3.5',
    'session',
    'peer',
    4,
    ['Deuxième explication', 'Second explanation'],
    [
      'Préparer deux autres explications de la notion la plus difficile et en utiliser une quand la première échoue.',
      'Prepare two other explanations of the hardest idea and use one when the first fails.',
    ],
    [
      'Repérer la notion où le groupe bute ; une analogie, un schéma ou un cas réel préparés à l’avance ; changer dès que la vérification échoue.',
      'Find the idea where the group stumbles; an analogy, a diagram or a real case prepared in advance; switch as soon as the check fails.',
    ],
    [
      'Une notion manquée d’une façon est souvent comprise d’une autre.',
      'An idea missed one way is often understood another way.',
    ],
    ['Extrait vidéo du changement d’explication', 'Video clip of the switch'],
  ),
  badge(
    'H4.4',
    'doc',
    'peer',
    1,
    ['Relecture d’expert', 'Expert review'],
    [
      'Faire relire le contenu technique d’un module par un expert du domaine.',
      'Have an expert in the field review the technical content of a module.',
    ],
    [
      'Un seul module ; erreurs et imprécisions notées ; chaque correction faite avant la séance.',
      'A single module; errors and imprecisions noted; every correction made before the session.',
    ],
    [
      'Une seule erreur coûte sa crédibilité au formateur face aux experts.',
      'A single error costs the trainer their credibility with experts.',
    ],
    ['Notes de relecture et supports corrigés', 'Review notes and corrected materials'],
  ),
  badge(
    'H4.5',
    'doc',
    'peer',
    5,
    ['Pratique d’expert', 'Expert practice'],
    [
      'Publier la fiche pédagogique d’une pratique d’expert : attaque, détection ou investigation.',
      'Publish the teaching sheet of an expert practice: attack, detection or investigation.',
    ],
    [
      'Étapes, modèles mentaux et critères de décision ; chaque simplification signalée avec sa limite ; relue par un expert.',
      'Steps, mental models and decision criteria; every simplification flagged with its limit; reviewed by an expert.',
    ],
    [
      'Le savoir-faire d’un expert devient celui de l’équipe une fois écrit pour être enseigné.',
      'An expert’s know-how becomes the team’s once it is written to be taught.',
    ],
    [
      'Fiche dans la doc de l’équipe, reprise par un autre formateur',
      'Sheet in the team docs, taken up by another trainer',
    ],
  ),
  badge(
    'H5.4',
    'lab',
    'auto',
    1,
    ['Incidents courants', 'Common incidents'],
    [
      'Écrire la fiche de dépannage des incidents courants d’un lab.',
      'Write the troubleshooting sheet for a lab’s common incidents.',
    ],
    [
      'Les trois blocages les plus fréquents ; le symptôme ; la solution en une ou deux étapes.',
      'The three most frequent blockers; the symptom; the fix in one or two steps.',
    ],
    [
      'Débloquer vite garde le groupe dans le lab au lieu de le faire attendre.',
      'Unblocking quickly keeps the group in the lab instead of waiting.',
    ],
    ['Fiche de dépannage jointe au lab', 'Troubleshooting sheet attached to the lab'],
  ),
  badge(
    'H5.5',
    'lab',
    'coach',
    5,
    ['Démo ciblée', 'Targeted demo'],
    [
      'Arrêter le lab pour une courte démonstration quand un tiers du groupe bloque à la même étape.',
      'Pause the lab for a short demonstration when a third of the group is stuck at the same step.',
    ],
    [
      'Suivre l’avancée de chacun ; à un tiers bloqué, deux minutes de démonstration sur cette étape seulement ; retour au lab.',
      'Follow everyone’s progress; at a third stuck, two minutes of demonstration on that step only; back to the lab.',
    ],
    [
      'Lever une fois un blocage commun fait gagner du temps sans donner la suite.',
      'Clearing a shared block once saves time without giving the rest away.',
    ],
    ['Extrait vidéo ou note du coach', 'Video clip or coach’s note'],
  ),
  badge(
    'H6.4',
    'doc',
    'auto',
    2,
    ['Un exemple par rôle', 'One example per role'],
    [
      'Écrire un exemple dev, un exemple TAM et un exemple PO pour la même notion.',
      'Write a dev, a TAM and a PO example for the same idea.',
    ],
    [
      'La même notion ; une situation que chaque rôle rencontre ; ses mots à lui.',
      'The same idea; a situation each role meets; that role’s own words.',
    ],
    [
      'Chacun voit à quoi sert la notion dans son propre métier.',
      'Everyone sees what the idea is for in their own job.',
    ],
    ['Trois exemples dans la doc du module', 'Three examples in the module docs'],
  ),
  badge(
    'H6.5',
    'session',
    'coach',
    5,
    ['Changement de voie', 'Switching tracks'],
    [
      'Faire changer de voie un sous-groupe quand la pratique montre qu’il n’est pas dans la bonne.',
      'Move a subgroup to the other track when practice shows it is on the wrong one.',
    ],
    [
      'Décider sur ce que les apprenants font, pas sur le quiz seul ; dire pourquoi ; mesurer l’écart en fin de séance.',
      'Decide on what learners do, not on the quiz alone; say why; measure the gap at the end of the session.',
    ],
    [
      'La bonne voie au bon moment resserre l’écart de niveau.',
      'The right track at the right time narrows the level gap.',
    ],
    [
      'Note du carnet de vol : signal observé et résultat',
      'Logbook note: the signal seen and the result',
    ],
  ),
  badge(
    'H7.4',
    'session',
    'peer',
    1,
    ['Pas de « c’est clair ? »', 'No “is that clear?”'],
    [
      'Vérifier la compréhension par une question ouverte à la fin de chaque séquence.',
      'Check understanding with an open question at the end of each sequence.',
    ],
    [
      'Faire expliquer, appliquer ou donner un exemple ; jamais « c’est clair ? » ; écouter la réponse jusqu’au bout.',
      'Ask learners to explain, apply or give an example; never “is that clear?”; listen to the whole answer.',
    ],
    [
      '« C’est clair ? » obtient un oui de ceux qui n’ont pas compris.',
      '“Is that clear?” gets a yes from those who did not understand.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'H7.5',
    'mooc',
    'peer',
    5,
    ['Banque partagée', 'Shared bank'],
    [
      'Partager avec l’équipe une banque de questions-charnières et leurs résultats.',
      'Share a bank of hinge questions and their results with the team.',
    ],
    [
      'Dix questions au moins ; l’idée fausse derrière chaque distracteur ; les taux de réussite de vos séances.',
      'At least ten questions; the misconception behind each distractor; the success rates from your sessions.',
    ],
    [
      'Les bonnes questions de diagnostic sont rares : partagées, elles servent tous les modules.',
      'Good diagnostic questions are rare: shared, they serve every module.',
    ],
    ['Banque publiée, utilisée par un autre formateur', 'Bank published, used by another trainer'],
  ),
  badge(
    'H8.4',
    'mooc',
    'auto',
    1,
    ['Avis lus', 'Feedback read'],
    [
      'Envoyer l’enquête de satisfaction et noter ce que vous changez.',
      'Send the satisfaction survey and write down what you change.',
    ],
    [
      'Envoyée en fin de formation ; lue dans la semaine ; un changement décidé et noté.',
      'Sent at the end of the training; read within a week; one change decided and noted.',
    ],
    [
      'Lire les avis est le premier pas pour apprendre de ses apprenants.',
      'Reading feedback is the first step to learning from your learners.',
    ],
    ['Résultats de l’enquête et changement noté', 'Survey results and the change noted'],
  ),
  badge(
    'H8.5',
    'mooc',
    'auto',
    2,
    ['Quiz aligné', 'Aligned quiz'],
    [
      'Écrire un quiz final avec au moins une question par objectif.',
      'Write a final quiz with at least one question per objective.',
    ],
    [
      'Chaque question rattachée à son objectif ; le même verbe que l’objectif ; un seuil de réussite.',
      'Each question tagged with its objective; the same verb as the objective; a pass mark.',
    ],
    [
      'Un quiz calé sur les objectifs dit ce qui a été appris.',
      'A quiz matched to the objectives tells you what was learned.',
    ],
    ['Quiz étiqueté dans le MOOC', 'Tagged quiz in the MOOC'],
  ),
  badge(
    'S1.4',
    'session',
    'peer',
    4,
    ['Sous pression', 'Under pressure'],
    [
      'Garder la même posture et la même voix pendant un incident : panne, question hostile, groupe fatigué.',
      'Keep the same posture and voice through an incident: a breakdown, a hostile question, a tired group.',
    ],
    [
      'Respirer avant de répondre ; même volume et même débit ; dire ce qui se passe ensuite.',
      'Breathe before answering; same volume and pace; say what happens next.',
    ],
    [
      'Le groupe prend son calme sur celui du formateur.',
      'The group takes its calm from the trainer’s.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S1.5',
    'session',
    'peer',
    5,
    ['Relance d’attention', 'Attention reset'],
    [
      'Changer de rythme dès que l’attention du groupe baisse.',
      'Change pace as soon as the group’s attention drops.',
    ],
    [
      'Regarder les visages ou les caméras ; une question, un déplacement ou une activité dans la minute ; pareil en salle et à distance.',
      'Watch faces or cameras; a question, a move or an activity within a minute; the same in the room and remotely.',
    ],
    [
      'Dix minutes d’attention perdue, c’est une notion perdue.',
      'Ten minutes of lost attention is an idea lost.',
    ],
    ['Extrait vidéo, moment noté', 'Video clip, with the moment noted'],
  ),
  badge(
    'S2.4',
    'session',
    'peer',
    1,
    ['Plan annoncé', 'Outline stated'],
    [
      'Ouvrir la séance en annonçant le plan et l’objectif.',
      'Open the session by stating its outline and objective.',
    ],
    [
      'Trois ou quatre parties au plus ; l’objectif en une phrase ; retour au plan à chaque nouvelle partie.',
      'Three or four parts at most; the objective in one sentence; back to the outline at each new part.',
    ],
    ['On suit mieux quand on connaît le chemin.', 'People follow better when they know the way.'],
    ['Extrait vidéo ou diapositive d’ouverture', 'Video clip or opening slide'],
  ),
  badge(
    'S2.5',
    'session',
    'peer',
    4,
    ['Votre enjeu', 'Your stakes'],
    [
      'Raconter le même incident à deux publics, en adaptant l’enjeu au rôle.',
      'Tell the same incident to two audiences, adapting the stakes to the role.',
    ],
    [
      'La conséquence pour ce rôle (« votre code », « votre client ») ; couper ce qui ne le concerne pas ; moins de trois minutes.',
      'The consequence for that role (“your code”, “your customer”); cut what does not concern them; under three minutes.',
    ],
    ['Un enjeu personnel retient l’attention.', 'Personal stakes hold attention.'],
    ['Deux extraits vidéo', 'Two video clips'],
  ),
  badge(
    'S3.4',
    'logbook',
    'auto',
    1,
    ['Signaux notés', 'Signals noted'],
    [
      'Après la séance, noter les signaux du groupe dans le carnet de vol.',
      'After the session, note the group’s signals in the logbook.',
    ],
    [
      'Silences, apartés, décrochages ; à quel moment ; une hypothèse sur la cause.',
      'Silences, side talk, disengagement; when they appeared; a guess at the cause.',
    ],
    ['Remarquer vient avant s’adapter.', 'Noticing comes before adapting.'],
    ['Entrée du carnet de vol', 'Logbook entry'],
  ),
  badge(
    'S3.5',
    'session',
    'coach',
    5,
    ['Lecture continue', 'Continuous reading'],
    [
      'Changer de plan quand les signaux du groupe contredisent la prévision, et vérifier l’effet.',
      'Change the plan when the group’s signals contradict the forecast, and check the effect.',
    ],
    [
      'Le signal et sa lecture, différences culturelles comprises ; le changement ; la preuve qu’il a marché.',
      'The signal and how you read it, cultural differences included; the change; proof that it worked.',
    ],
    [
      'Le plan sert le groupe, pas l’inverse.',
      'The plan serves the group, not the other way round.',
    ],
    [
      'Entrée du carnet de vol et observation du coach',
      'Logbook entry and the coach’s observation',
    ],
  ),
  badge(
    'S4.4',
    'session',
    'peer',
    1,
    ['Questions bienvenues', 'Questions welcome'],
    [
      'Prévoir un temps pour les questions dans un exposé, et finir à l’heure.',
      'Plan time for questions in a talk, and finish on time.',
    ],
    [
      'Un temps de questions par partie ; accueillir chaque question ; tenir l’heure de fin.',
      'A question slot in each part; welcome every question; keep to the planned end time.',
    ],
    [
      'Les questions montrent ce dont le groupe a besoin ; l’heure tenue montre du respect.',
      'Questions show what the group needs; keeping time shows respect.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S4.5',
    'session',
    'coach',
    5,
    ['Le groupe travaille', 'The group does the work'],
    [
      'Animer une séance où les apprenants tiennent de courts rôles : gardien du temps, scribe, porte-parole.',
      'Run a session where learners hold short roles: timekeeper, scribe, spokesperson.',
    ],
    [
      'Rôles qui tournent ; créneaux courts ; hiérarchie et contraintes du distanciel prises en compte.',
      'Roles that rotate; short slots; hierarchy and remote constraints taken into account.',
    ],
    ['Celui qui travaille est celui qui apprend.', 'Whoever does the work does the learning.'],
    [
      'Enregistrement de la séance avec le temps de parole mesuré',
      'Session recording with talking time measured',
    ],
  ),
  badge(
    'S5.4',
    'doc',
    'auto',
    1,
    ['FAQ du module', 'Module FAQ'],
    [
      'Écrire les réponses aux dix questions habituelles sur votre module.',
      'Write the answers to the ten usual questions about your module.',
    ],
    [
      'Questions recueillies lors des séances passées ; une réponse vérifiée avec sa source ; relue avant chaque séance.',
      'Questions gathered from past sessions; a checked answer with its source; reread before each session.',
    ],
    [
      'Des réponses exactes aux questions habituelles fondent la crédibilité.',
      'Accurate answers to the usual questions build credibility.',
    ],
    ['FAQ dans la doc du module', 'FAQ in the module docs'],
  ),
  badge(
    'S5.5',
    'session',
    'coach',
    5,
    ['L’avis des experts', 'Experts’ verdict'],
    [
      'Demander aux participants experts leur avis sur l’échange technique.',
      'Ask the expert participants for their view of the technical exchange.',
    ],
    [
      'Deux questions : était-ce exact, l’objectif a-t-il été tenu ; lire les réponses ; un changement décidé.',
      'Two questions: was it accurate, was the objective kept; read the answers; one change decided.',
    ],
    [
      'La confiance des experts se gagne et se vérifie, elle ne se suppose pas.',
      'Experts’ trust is earned and checked, never assumed.',
    ],
    ['Retours des participants experts', 'Feedback from the expert participants'],
  ),
  badge(
    'S6.4',
    'session',
    'peer',
    1,
    ['Correction factuelle', 'Factual correction'],
    [
      'Corriger une erreur en donnant la bonne réponse, sans ironie.',
      'Correct a mistake by giving the right answer, without irony.',
    ],
    [
      'Nommer la bonne réponse, pas la personne ; un ton neutre ; passer à la suite.',
      'Name the right answer, not the person; a neutral tone; move on.',
    ],
    [
      'Une correction qui blesse arrête les questions suivantes.',
      'A correction that hurts stops the next questions.',
    ],
    ['Extrait vidéo', 'Video clip'],
  ),
  badge(
    'S6.5',
    'mooc',
    'coach',
    5,
    ['Sécurité mesurée', 'Safety measured'],
    [
      'Mener une enquête anonyme de sécurité psychologique et agir sur ses résultats.',
      'Run an anonymous psychological-safety survey and act on its results.',
    ],
    [
      'Trois questions (je peux demander, je peux me tromper, je suis respecté) ; comparées sur deux séances ; une action décidée.',
      'Three questions (I can ask, I can make mistakes, I am respected); compared over two sessions; one action decided.',
    ],
    [
      'Ce que les apprenants osent dire montre s’ils osent apprendre.',
      'What learners dare to say shows whether they dare to learn.',
    ],
    ['Résultats de l’enquête sur deux séances', 'Survey results over two sessions'],
  ),
  badge(
    'S7.4',
    'logbook',
    'auto',
    1,
    ['Une action retenue', 'One action kept'],
    [
      'Après un retour, écrire une action dans le carnet de vol, sans se justifier.',
      'After feedback, write one action in the logbook, without justifying yourself.',
    ],
    [
      'Écouter jusqu’au bout ; dire merci ; écrire une seule action.',
      'Listen to the end; say thank you; write a single action.',
    ],
    [
      'Un retour bien reçu, c’est un retour qu’on continue de recevoir.',
      'Feedback taken well is feedback you keep getting.',
    ],
    ['Entrée du carnet de vol', 'Logbook entry'],
  ),
  badge(
    'S7.5',
    'doc',
    'coach',
    5,
    ['Méthode partagée', 'Method shared'],
    [
      'Partager avec l’équipe votre méthode de pratique délibérée, données à l’appui.',
      'Share your deliberate practice method with the team, backed by your data.',
    ],
    [
      'Le point travaillé ; le critère mesuré avant et après ; comment vous avez changé de cible.',
      'The point worked on; the criterion measured before and after; how you changed target.',
    ],
    [
      'Une méthode qui a marché pour l’un peut être essayée par tous.',
      'A method that worked for one can be tried by all.',
    ],
    ['Présentation ou page dans la doc de l’équipe', 'Talk or page in the team docs'],
  ),
  badge(
    'S8.4',
    'session',
    'peer',
    1,
    ['Observation complète', 'Full observation'],
    [
      'Observer une séance entière d’un collègue et prendre des notes.',
      'Observe a colleague’s whole session and take notes.',
    ],
    [
      'Du début à la fin ; des faits avec l’heure ; aucun conseil pendant la séance.',
      'From start to finish; facts with the time; no advice during the session.',
    ],
    [
      'Regarder les autres enseigner est la première école du formateur.',
      'Watching others teach is a trainer’s first school.',
    ],
    ['Notes d’observation', 'Observation notes'],
  ),
  badge(
    'S8.5',
    'logbook',
    'coach',
    5,
    ['Nouveau formateur', 'New trainer'],
    ['Accompagner un nouveau formateur jusqu’au grade 2.', 'Coach a new trainer up to grade 2.'],
    [
      'Cycles de coaching documentés ; retours ajustés à son niveau et à sa confiance ; grade 2 confirmé par un coach.',
      'Coaching cycles documented; feedback adjusted to their level and confidence; grade 2 confirmed by a coach.',
    ],
    [
      'Un formateur qui forme des formateurs multiplie l’impact de l’équipe.',
      'A trainer who trains trainers multiplies the team’s impact.',
    ],
    [
      'Cycles de coaching dans le carnet de vol et grade obtenu',
      'Coaching cycles in the logbook and the grade reached',
    ],
  ),
];

const SKILL_ORDER = [...new Set(FIRST.map((b) => b.skill))];

/**
 * Five micro-badges per skill, one for each star: 80 small wins, each within reach of a
 * session or a week. Listed by skill, then by the star they prepare for.
 */
export const BADGES: MicroBadge[] = [...FIRST, ...ADDED].sort(
  (a, b) => SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill) || a.target - b.target,
);
