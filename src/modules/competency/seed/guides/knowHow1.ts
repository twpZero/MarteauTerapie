import type { GuideRow } from '.';

/**
 * What each level of an ECSF know-how item looks like on the job, Training Within
 * Industry style (see index.ts for the line format). Our text, not ENISA's.
 */
export const KNOW_HOW_1: Record<string, GuideRow[]> = {
  'Analyse and comply with cybersecurity-related laws, regulations and legislations': [
    [
      'Can find which texts apply to a given case with a checklist: GDPR, NIS 2 or sector rules named, the article that matters quoted | List the texts that apply to one situation | start from the data and the sector // quote the article, not a summary // check the text is still in force | You cannot comply with a text you have not identified | A checklist filled for a case, with its sources',
      'Sait repérer les textes applicables à un cas avec une liste de contrôle : RGPD, NIS 2 ou règles sectorielles nommés, article utile cité | Lister les textes applicables à une situation | partir des données et du secteur // citer l’article, pas un résumé // vérifier que le texte est en vigueur | On ne se conforme pas à un texte qu’on n’a pas identifié | Une liste de contrôle remplie pour un cas, avec ses sources',
    ],
    [
      'Can turn an obligation into concrete measures for one process: each requirement linked to a control, an owner and a deadline | Map an obligation to the controls of one process | one requirement per line // a named owner per measure // keep the link to the article | An obligation without a measure stays on paper | A requirement-to-control table for one process',
      'Sait traduire une obligation en mesures concrètes pour un processus : chaque exigence reliée à une mesure, un responsable et une échéance | Rattacher une obligation aux mesures d’un processus | une exigence par ligne // un responsable nommé par mesure // garder le lien vers l’article | Une obligation sans mesure reste sur le papier | Un tableau exigences-mesures pour un processus',
    ],
    [
      'Can run the compliance of a whole organisation on a text: gaps measured, remediation plan agreed, evidence ready for an inspection | Run a compliance review across the organisation | scope agreed with management // evidence kept for each control // gaps ranked by legal risk | Inspections ask for proof, not intentions | A compliance report with ranked gaps and the evidence file',
      'Sait piloter la conformité de toute une organisation à un texte : écarts mesurés, plan d’action validé, preuves prêtes pour un contrôle | Conduire une revue de conformité à l’échelle de l’organisation | périmètre validé par la direction // une preuve conservée par mesure // écarts classés par risque juridique | Un contrôle demande des preuves, pas des intentions | Un rapport de conformité avec écarts classés et dossier de preuves',
    ],
    [
      'Can handle conflicting or new rules: two texts reconciled, a position argued with lawyers, a regulator’s question answered on time | Reconcile overlapping legal requirements | compare texts clause by clause // record the reasoning behind each choice // involve legal counsel early | Real cases mix several regimes and grey zones | A written position accepted by counsel or a regulator',
      'Sait traiter des règles nouvelles ou contradictoires : deux textes conciliés, position argumentée avec les juristes, question d’un régulateur traitée dans les délais | Concilier des exigences juridiques qui se recoupent | comparer les textes clause par clause // consigner le raisonnement de chaque choix // associer les juristes tôt | Les cas réels mêlent plusieurs régimes et des zones grises | Une position écrite acceptée par les juristes ou un régulateur',
    ],
    [
      'Can shape how the sector applies the law: guidance written for peers, comments sent to a consultation, method reused by other organisations | Contribute to how a regulation is applied | write for people who must apply it // back each point with cases // publish and gather feedback | Good guidance spares many organisations the same mistakes | Published guidance or a consultation response cited by others',
      'Sait influencer l’application du droit dans le secteur : guide rédigé pour les pairs, contribution à une consultation, méthode reprise par d’autres organisations | Contribuer à la façon dont une réglementation s’applique | écrire pour ceux qui l’appliquent // appuyer chaque point sur des cas // publier et recueillir les retours | Un bon guide évite la même erreur à beaucoup d’organisations | Un guide publié ou une contribution citée par d’autres',
    ],
  ],

  'Analyse and consolidate organisation’s quality and risk management practices': [
    [
      'Can describe how one team handles risks and quality today: steps listed, documents found, owners named | Map the current risk and quality practice of a team | ask for real documents // note what is done, not what is written // keep it to one team | You improve what you have first described | A one-page map of a team’s practice',
      'Sait décrire comment une équipe gère aujourd’hui risques et qualité : étapes listées, documents retrouvés, responsables nommés | Cartographier la pratique risque et qualité d’une équipe | demander les documents réels // noter ce qui se fait, pas ce qui est écrit // s’en tenir à une équipe | On améliore d’abord ce qu’on a décrit | Une cartographie d’une page de la pratique d’une équipe',
    ],
    [
      'Can compare two teams’ practices and propose one common way: duplicates found, a shared template, owners agreeing | Align two risk or quality practices | compare step by step // keep what works in each // get both owners to agree | Duplicate practices waste effort and hide risks | A shared template adopted by two teams',
      'Sait comparer les pratiques de deux équipes et proposer une façon commune : doublons repérés, modèle partagé, responsables d’accord | Aligner deux pratiques risque ou qualité | comparer étape par étape // garder ce qui marche de chaque côté // obtenir l’accord des deux responsables | Les pratiques en double gaspillent l’effort et masquent des risques | Un modèle commun adopté par deux équipes',
    ],
    [
      'Can consolidate practices across the organisation: one risk register, one quality cycle, indicators reported to management | Build one organisation-wide risk and quality cycle | one register, one scale // indicators management reads // review it on a fixed rhythm | Management decides better from one consistent picture | A single risk register with a reporting rhythm in use',
      'Sait consolider les pratiques de toute l’organisation : un seul registre des risques, un cycle qualité, des indicateurs remontés à la direction | Construire un cycle risque et qualité unique pour l’organisation | un registre, une échelle // des indicateurs que la direction lit // une revue à rythme fixe | La direction décide mieux à partir d’une image cohérente | Un registre des risques unique et un rythme de revue en place',
    ],
    [
      'Can integrate cyber risk with the other risk and quality systems: shared scales with finance and operations, audits combined, maturity rising year on year | Merge cyber risk into enterprise risk management | agree common scales // combine audits where they overlap // measure maturity each year | Cyber risk competes with other risks for the same budget | Joint risk reviews and a measured maturity increase',
      'Sait intégrer le risque cyber aux autres systèmes risque et qualité : échelles partagées avec finance et opérations, audits combinés, maturité qui progresse d’année en année | Intégrer le risque cyber à la gestion globale des risques | convenir d’échelles communes // combiner les audits qui se recoupent // mesurer la maturité chaque année | Le risque cyber se dispute le même budget que les autres risques | Des revues de risques communes et une maturité mesurée en hausse',
    ],
    [
      'Can design risk and quality practices others adopt: framework used by other organisations, taught or published, recognised by auditors | Design a risk and quality method others reuse | keep it simple enough to adopt // test it in several organisations // document the reasons | A method that spreads raises the level of the whole sector | A method used outside the organisation or cited by auditors',
      'Sait concevoir des pratiques risque et qualité que d’autres adoptent : cadre repris par d’autres organisations, enseigné ou publié, reconnu par les auditeurs | Concevoir une méthode risque et qualité réutilisable | rester assez simple pour être adoptée // la tester dans plusieurs organisations // documenter les raisons | Une méthode qui se diffuse élève le niveau du secteur | Une méthode utilisée hors de l’organisation ou citée par des auditeurs',
    ],
  ],

  'Analyse and implement cybersecurity policies, certifications, standards, methodologies and frameworks':
    [
      [
        'Can find in a standard the requirements that apply to one asset, with help: ISO 27001 annex control or CIS benchmark item quoted for it | Read a standard for one asset | use the table of contents // quote the control number // ask what “shall” means | Standards are long: knowing how to read them comes first | A short list of controls that apply to one asset',
        'Sait trouver dans une norme les exigences qui s’appliquent à un actif, avec de l’aide : mesure de l’annexe ISO 27001 ou point de référentiel CIS citée | Lire une norme pour un actif | passer par le sommaire // citer le numéro de la mesure // demander ce que signifie « doit » | Les normes sont longues : savoir les lire vient d’abord | Une courte liste de mesures applicables à un actif',
      ],
      [
        'Can implement the controls of a standard on one system: configuration changed, procedure written, gap list closed | Apply a standard’s controls to one system | one control at a time // test after each change // record what was done | A control only counts once it is in place and checked | A closed gap list for one system',
        'Sait mettre en œuvre les mesures d’une norme sur un système : configuration modifiée, procédure écrite, liste d’écarts soldée | Appliquer les mesures d’une norme à un système | une mesure à la fois // tester après chaque changement // consigner ce qui a été fait | Une mesure ne compte qu’en place et vérifiée | Une liste d’écarts soldée pour un système',
      ],
      [
        'Can lead an organisation to a certification: scope chosen, statement of applicability written, internal audit passed, certificate obtained | Prepare an organisation for a certification audit | choose a scope you can hold // justify every exclusion // rehearse with an internal audit | Certification proves the practice to clients and partners | A certificate obtained or an audit passed without major finding',
        'Sait mener une organisation jusqu’à une certification : périmètre choisi, déclaration d’applicabilité rédigée, audit interne passé, certificat obtenu | Préparer une organisation à un audit de certification | choisir un périmètre tenable // justifier chaque exclusion // répéter avec un audit interne | La certification prouve la pratique aux clients et partenaires | Un certificat obtenu ou un audit sans écart majeur',
      ],
      [
        'Can combine several frameworks without duplicate work: one control set mapped to ISO 27001, NIS 2 and SOC 2, evidence reused across audits | Map several frameworks onto one control set | build the mapping once // collect evidence once // keep the mapping current | Teams drown when each framework has its own controls | A unified control set used in several audits',
        'Sait combiner plusieurs référentiels sans double travail : un jeu de mesures relié à ISO 27001, NIS 2 et SOC 2, preuves réutilisées d’un audit à l’autre | Relier plusieurs référentiels à un seul jeu de mesures | construire la correspondance une fois // collecter chaque preuve une fois // tenir la correspondance à jour | Les équipes se noient quand chaque référentiel a ses mesures | Un jeu de mesures unifié utilisé dans plusieurs audits',
      ],
      [
        'Can shape standards themselves: member of a standards committee, comments adopted, implementation guides others follow | Contribute to writing a standard or its guidance | bring field cases // write requirements that can be audited // follow the ballot through | Standards are better when practitioners write them | Contributions adopted in a published standard or guide',
        'Sait faire évoluer les normes elles-mêmes : membre d’un comité de normalisation, commentaires retenus, guides d’application suivis par d’autres | Contribuer à la rédaction d’une norme ou de son guide | apporter des cas de terrain // écrire des exigences auditables // suivre le vote jusqu’au bout | Les normes sont meilleures quand des praticiens les écrivent | Des contributions retenues dans une norme ou un guide publié',
      ],
    ],

  'Analyse business processes, assess and review software or hardware security, as well as technical and organisational controls':
    [
      [
        'Can walk through one business process with its owner and list the controls along it: steps drawn, systems named, controls marked | Draw a process with its controls | follow one real transaction // name each system it touches // mark where a control exists | Controls only make sense in the process they protect | A process diagram with its controls marked',
        'Sait parcourir un processus métier avec son responsable et lister les mesures en chemin : étapes dessinées, systèmes nommés, mesures repérées | Dessiner un processus avec ses mesures | suivre une transaction réelle // nommer chaque système traversé // marquer où une mesure existe | Une mesure n’a de sens que dans le processus qu’elle protège | Un schéma de processus avec ses mesures repérées',
      ],
      [
        'Can test whether the controls of a process work: samples taken, a test per control, failures recorded with evidence | Test the controls of one process | test on samples, not on claims // one test per control // keep screenshots and records | A control on paper may not run in practice | A control test sheet with evidence for one process',
        'Sait vérifier que les mesures d’un processus fonctionnent : échantillons prélevés, un test par mesure, défaillances consignées avec preuves | Tester les mesures d’un processus | tester sur échantillon, pas sur déclaration // un test par mesure // garder captures et enregistrements | Une mesure écrite peut ne pas fonctionner en pratique | Une fiche de test des mesures avec preuves pour un processus',
      ],
      [
        'Can assess a whole system, software and hardware included: design reviewed, configuration checked, organisational controls tested, findings ranked | Review the security of a system end to end | cover technical and organisational sides // rank findings by impact // agree facts with the owner | Weaknesses often sit between the technical and the human | An assessment report accepted by the system owner',
        'Sait évaluer un système entier, logiciel et matériel compris : conception revue, configuration vérifiée, mesures organisationnelles testées, constats classés | Revoir la sécurité d’un système de bout en bout | couvrir le technique et l’organisationnel // classer les constats par impact // valider les faits avec le responsable | Les faiblesses se logent souvent entre le technique et l’humain | Un rapport d’évaluation accepté par le responsable du système',
      ],
      [
        'Can assess complex or unusual systems: embedded or industrial devices, chains of suppliers, findings that change a purchase or a design | Assess a complex or unfamiliar system | build a test plan for the unknown // bring in a specialist when needed // tie findings to business impact | The riskiest systems are often the least standard | Findings that led to a design or purchase decision',
        'Sait évaluer des systèmes complexes ou inhabituels : équipements embarqués ou industriels, chaînes de fournisseurs, constats qui changent un achat ou une conception | Évaluer un système complexe ou inconnu | bâtir un plan de test pour l’inconnu // faire appel à un spécialiste au besoin // relier les constats à l’impact métier | Les systèmes les plus risqués sont souvent les moins standards | Des constats à l’origine d’une décision de conception ou d’achat',
      ],
      [
        'Can set how assessments are done: review method used by other teams, test catalogue maintained, assessors trained and coached | Design the organisation’s assessment method | make it repeatable // keep a catalogue of tests // train and review other assessors | A shared method makes results comparable | A method and test catalogue used by other assessors',
        'Sait fixer la façon dont les évaluations se font : méthode reprise par d’autres équipes, catalogue de tests tenu à jour, évaluateurs formés et accompagnés | Concevoir la méthode d’évaluation de l’organisation | la rendre reproductible // tenir un catalogue de tests // former et relire d’autres évaluateurs | Une méthode partagée rend les résultats comparables | Une méthode et un catalogue de tests utilisés par d’autres évaluateurs',
      ],
    ],

  'Anticipate cybersecurity threats, needs and upcoming challenges': [
    [
      'Can follow a few reliable sources and say what is new each week: CERT-FR or ENISA bulletins read, three items summarised | Keep a weekly watch on reliable sources | pick three sources at most // note the date and the source // say why it matters here | Anticipation starts with a steady watch | A weekly watch note',
      'Sait suivre quelques sources fiables et dire ce qui est nouveau chaque semaine : bulletins CERT-FR ou ENISA lus, trois sujets résumés | Tenir une veille hebdomadaire sur des sources fiables | trois sources au plus // noter date et source // dire pourquoi c’est important ici | Anticiper commence par une veille régulière | Une note de veille hebdomadaire',
    ],
    [
      'Can link a trend to the organisation: which assets it threatens, which projects it affects, a recommendation to the team | Assess what a trend means for the organisation | name the assets concerned // estimate how likely it is here // end with one recommendation | A trend matters only through what it changes here | A short impact note with a recommendation',
      'Sait relier une tendance à l’organisation : actifs menacés, projets concernés, recommandation à l’équipe | Évaluer ce qu’une tendance signifie pour l’organisation | nommer les actifs concernés // estimer la vraisemblance ici // conclure par une recommandation | Une tendance ne compte que par ce qu’elle change ici | Une courte note d’impact avec recommandation',
    ],
    [
      'Can build a yearly outlook of threats and needs: scenarios for the next 12 to 24 months, budget and skills needs derived, reviewed with management | Write a threat and needs outlook | two or three scenarios, not one // derive needs from each // review it twice a year | Budgets and hires take a year to land | An outlook used in the budget or hiring plan',
      'Sait construire une projection annuelle des menaces et des besoins : scénarios à 12 ou 24 mois, besoins en budget et compétences déduits, revue avec la direction | Rédiger une projection menaces et besoins | deux ou trois scénarios, pas un seul // en déduire les besoins // la revoir deux fois par an | Budgets et recrutements mettent un an à aboutir | Une projection reprise dans le budget ou le plan de recrutement',
    ],
    [
      'Can spot weak signals before peers: a new technique or regulation flagged early, measures in place when it hits, others asking for the analysis | Detect and act on weak signals | cross technical, legal and business sources // test the signal with peers // prepare a measure before it hits | Acting early costs less than reacting | Measures in place before a threat or rule became common',
      'Sait repérer les signaux faibles avant les pairs : technique ou réglementation signalée tôt, mesures en place à son arrivée, d’autres qui demandent l’analyse | Détecter les signaux faibles et agir | croiser sources techniques, juridiques et métier // éprouver le signal auprès de pairs // préparer une mesure avant l’impact | Agir tôt coûte moins que réagir | Des mesures en place avant qu’une menace ou une règle se généralise',
    ],
    [
      'Can shape how a sector sees what is coming: outlook published or presented at conferences, used by authorities or peers in their planning | Share a forward view with the sector | publish with sources and limits // update it as facts arrive // invite contradiction | A shared outlook helps a whole sector prepare | A published outlook cited by peers or authorities',
      'Sait orienter la façon dont un secteur voit l’avenir : projection publiée ou présentée en conférence, reprise par des autorités ou des pairs dans leur planification | Partager une vision prospective avec le secteur | publier avec sources et limites // mettre à jour selon les faits // accepter la contradiction | Une vision partagée aide tout un secteur à se préparer | Une projection publiée citée par des pairs ou des autorités',
    ],
  ],

  'Anticipate required changes to the organisation’s information security strategy and formulate new plans':
    [
      [
        'Can read the security strategy and say which goals concern their team: goals quoted, current actions linked to them | Read the strategy for one team | quote the goals, do not paraphrase // link each current action to a goal // ask about what is unclear | You cannot adapt a strategy you have not read | A list of goals with the team’s actions linked',
        'Sait lire la stratégie de sécurité et dire quels objectifs concernent son équipe : objectifs cités, actions en cours rattachées | Lire la stratégie pour une équipe | citer les objectifs, sans paraphraser // rattacher chaque action en cours à un objectif // poser les questions sur le flou | On n’adapte pas une stratégie qu’on n’a pas lue | Une liste d’objectifs avec les actions de l’équipe rattachées',
      ],
      [
        'Can notice when an event makes a plan outdated and propose an update: trigger named, plan item changed, owner informed | Propose an update to a plan after a change | name what changed // change only what it affects // inform the owner of the plan | Plans age quickly after mergers, incidents or new rules | An accepted change request to a plan',
        'Sait repérer qu’un événement rend un plan caduc et proposer une mise à jour : déclencheur nommé, point du plan modifié, responsable informé | Proposer une mise à jour d’un plan après un changement | nommer ce qui a changé // ne modifier que ce qui est touché // informer le responsable du plan | Les plans vieillissent vite après fusion, incident ou nouvelle règle | Une demande de modification de plan acceptée',
      ],
      [
        'Can rewrite a part of the strategy after a major change: new plan with goals, budget and milestones, approved by management | Formulate a new plan after a major change | start from the business change // set measurable milestones // secure approval and budget | A plan without approval or budget does not start | A new plan approved with its budget',
        'Sait réécrire une partie de la stratégie après un changement majeur : nouveau plan avec objectifs, budget et jalons, approuvé par la direction | Formuler un nouveau plan après un changement majeur | partir du changement métier // fixer des jalons mesurables // obtenir validation et budget | Un plan sans validation ni budget ne démarre pas | Un nouveau plan approuvé avec son budget',
      ],
      [
        'Can steer strategy through uncertainty: scenarios prepared, the plan switched in weeks when one occurs, lessons fed back | Keep alternative plans ready | prepare plans for two or three scenarios // agree triggers in advance // review after each switch | Organisations that prepared switch fast when the world changes | A plan switched on a trigger, with a review afterwards',
        'Sait piloter la stratégie dans l’incertitude : scénarios préparés, plan basculé en quelques semaines quand l’un survient, enseignements réinjectés | Tenir des plans alternatifs prêts | préparer des plans pour deux ou trois scénarios // convenir des déclencheurs à l’avance // faire un retour après chaque bascule | Les organisations préparées basculent vite quand le monde change | Un plan basculé sur déclencheur, avec un retour d’expérience',
      ],
      [
        'Can set the strategic direction others follow: strategy model adopted by other organisations, invited to advise boards or authorities | Lead strategic thinking beyond the organisation | explain the reasoning, not only the plan // share failures as well // mentor other leaders | Good strategic thinking spreads through people | Boards or peers adopting the strategy model',
        'Sait donner la direction stratégique que d’autres suivent : modèle de stratégie repris par d’autres organisations, sollicité par des conseils d’administration ou des autorités | Porter la réflexion stratégique au-delà de l’organisation | expliquer le raisonnement, pas seulement le plan // partager aussi les échecs // accompagner d’autres dirigeants | Une bonne réflexion stratégique se diffuse par les personnes | Des conseils ou des pairs qui reprennent le modèle de stratégie',
      ],
    ],

  'Apply auditing tools and techniques': [
    [
      'Can use one audit tool on a prepared scope with a procedure: a configuration checker or sampling sheet run, results exported | Run an audit tool on a set scope | follow the procedure step by step // check the scope before running // keep the raw output | Tools give facts an auditor can rely on | Raw results from a tool run, with the scope noted',
      'Sait utiliser un outil d’audit sur un périmètre préparé avec une procédure : vérificateur de configuration ou fiche d’échantillonnage lancé, résultats exportés | Lancer un outil d’audit sur un périmètre défini | suivre la procédure pas à pas // vérifier le périmètre avant de lancer // garder la sortie brute | Les outils donnent des faits sur lesquels l’auditeur s’appuie | Des résultats bruts d’outil, avec le périmètre noté',
    ],
    [
      'Can pick the technique for a test and apply it alone: interview, inspection, sampling or re-performance chosen, sample sized, results recorded | Choose and apply an audit technique | match the technique to the control // size the sample with a rule // record what was seen | The wrong technique gives the wrong assurance | Working papers for several controls with techniques stated',
      'Sait choisir la technique d’un test et l’appliquer seul : entretien, inspection, échantillonnage ou ré-exécution choisi, échantillon dimensionné, résultats consignés | Choisir et appliquer une technique d’audit | adapter la technique à la mesure // dimensionner l’échantillon selon une règle // consigner ce qui a été constaté | La mauvaise technique donne une fausse assurance | Des feuilles de travail sur plusieurs mesures, techniques indiquées',
    ],
    [
      'Can run the audit fieldwork of a full engagement: tools and techniques combined, results cross-checked, evidence that holds in a review | Carry out the fieldwork of an audit | combine at least two techniques per key control // cross-check tool results by hand // file evidence as you go | Audit opinions stand on the strength of evidence | Fieldwork files that pass a quality review',
      'Sait mener le travail de terrain d’une mission complète : outils et techniques combinés, résultats recoupés, preuves qui tiennent en revue | Réaliser le travail de terrain d’un audit | au moins deux techniques par mesure clé // recouper à la main les résultats d’outils // classer les preuves au fil de l’eau | L’opinion d’audit tient à la solidité des preuves | Des dossiers de terrain qui passent une revue qualité',
    ],
    [
      'Can audit with data at scale: full populations analysed with scripts or audit analytics, anomalies found that sampling would miss | Use data analytics on full populations | get data straight from the source // document every script // review anomalies with the owner | Analysing everything finds what sampling misses | An analytics-based finding confirmed by the owner',
      'Sait auditer par la donnée à grande échelle : populations entières analysées par scripts ou outils d’analytique d’audit, anomalies trouvées qu’un échantillon aurait manquées | Analyser des populations entières | prendre les données à la source // documenter chaque script // revoir les anomalies avec le responsable | Tout analyser trouve ce que l’échantillon manque | Un constat issu de l’analytique confirmé par le responsable',
    ],
    [
      'Can build audit tools and techniques others use: scripts or test libraries shared, method taught to audit teams, adopted by a firm or a body | Create audit tools for others | make them reproducible // document limits // train others to use them | Shared tools raise audit quality everywhere | Tools or techniques used by other audit teams',
      'Sait créer des outils et techniques d’audit utilisés par d’autres : scripts ou bibliothèques de tests partagés, méthode enseignée à des équipes d’audit, reprise par un cabinet ou un organisme | Créer des outils d’audit pour les autres | les rendre reproductibles // documenter leurs limites // former d’autres à s’en servir | Des outils partagés améliorent la qualité d’audit partout | Des outils ou techniques utilisés par d’autres équipes d’audit',
    ],
  ],

  'Assess and enhance an organisation’s cybersecurity posture': [
    [
      'Can fill in a posture questionnaire for one team with help: CIS controls or ANSSI hygiene guide items answered with evidence | Answer a posture questionnaire for one team | answer from evidence, not memory // mark unknowns as unknown // note who confirmed each answer | A posture is only as true as its evidence | A completed questionnaire with sources',
      'Sait remplir un questionnaire de posture pour une équipe, accompagné : points des contrôles CIS ou du guide d’hygiène ANSSI renseignés avec preuves | Répondre à un questionnaire de posture pour une équipe | répondre sur preuve, pas de mémoire // marquer l’inconnu comme inconnu // noter qui a confirmé chaque réponse | Une posture n’est vraie que par ses preuves | Un questionnaire rempli avec ses sources',
    ],
    [
      'Can measure the posture of a site or department and propose quick wins: scores per area, five quick wins with cost and owner | Assess the posture of one department | use one recognised grid // score each area // propose fixes that fit the budget | Quick wins build momentum and trust | A scored assessment with quick wins adopted',
      'Sait mesurer la posture d’un site ou d’un service et proposer des gains rapides : score par domaine, cinq gains rapides avec coût et responsable | Évaluer la posture d’un service | utiliser une grille reconnue // noter chaque domaine // proposer des correctifs à la mesure du budget | Les gains rapides créent l’élan et la confiance | Une évaluation notée avec des gains rapides adoptés',
    ],
    [
      'Can run a posture programme for the organisation: baseline, target, yearly plan, measured progress reported to management | Run a posture improvement programme | set a baseline before acting // set a target per area // measure again each year | Progress is only real when measured the same way twice | Two measurements a year apart showing progress',
      'Sait piloter un programme de posture pour l’organisation : état initial, cible, plan annuel, progrès mesurés remontés à la direction | Piloter un programme d’amélioration de la posture | mesurer avant d’agir // fixer une cible par domaine // remesurer chaque année | Un progrès n’est réel que mesuré deux fois de la même façon | Deux mesures à un an d’écart montrant un progrès',
    ],
    [
      'Can prove posture against real attacks: red team or attack simulation results used, posture adjusted to what attackers actually do | Test the posture against realistic attacks | commission simulations on likely scenarios // fix the paths, not only the findings // retest | Questionnaires miss what attackers exploit | A retest showing attack paths closed',
      'Sait éprouver la posture face à des attaques réelles : résultats d’exercices red team ou de simulations exploités, posture ajustée à ce que font réellement les attaquants | Tester la posture contre des attaques réalistes | commander des simulations sur les scénarios probables // corriger les chemins, pas seulement les constats // retester | Les questionnaires manquent ce que les attaquants exploitent | Un nouveau test montrant des chemins d’attaque fermés',
    ],
    [
      'Can lead posture beyond one organisation: group or supply chain programme, benchmark shared with peers, method adopted by others | Raise the posture of a group or supply chain | share a common grid // benchmark without shaming // help the weakest first | An organisation is as strong as its weakest partner | A posture programme adopted across several organisations',
      'Sait faire progresser la posture au-delà d’une organisation : programme de groupe ou de chaîne d’approvisionnement, comparaison partagée avec les pairs, méthode reprise par d’autres | Élever la posture d’un groupe ou d’une chaîne d’approvisionnement | partager une grille commune // comparer sans stigmatiser // aider d’abord les plus faibles | Une organisation vaut ce que vaut son partenaire le plus faible | Un programme de posture adopté par plusieurs organisations',
    ],
  ],

  'Assess the security and performance of solutions': [
    [
      'Can run a prepared test plan on a security solution in a lab: tests executed, results recorded, failures reported | Run a test plan on a solution | follow the plan as written // record each result // report failures with steps to reproduce | Results only count when someone else can reproduce them | A filled test plan with results',
      'Sait dérouler un plan de test préparé sur une solution de sécurité en labo : tests exécutés, résultats consignés, échecs signalés | Exécuter un plan de test sur une solution | suivre le plan tel qu’écrit // consigner chaque résultat // signaler les échecs avec les étapes pour les reproduire | Un résultat ne compte que s’il est reproductible | Un plan de test rempli avec ses résultats',
    ],
    [
      'Can design the tests for one solution: detection rate, false positives and load measured against criteria agreed beforehand | Design tests for a solution | agree criteria before testing // test security and load // use realistic data | A solution that blocks business or misses attacks fails either way | A test report against agreed criteria',
      'Sait concevoir les tests d’une solution : taux de détection, faux positifs et tenue en charge mesurés selon des critères fixés d’avance | Concevoir les tests d’une solution | fixer les critères avant de tester // tester sécurité et charge // utiliser des données réalistes | Une solution qui bloque le métier ou rate les attaques échoue dans les deux cas | Un rapport de test selon des critères convenus',
    ],
    [
      'Can compare solutions for a purchase: proof of concept run on the real environment, scored grid, a recommendation decision makers follow | Run a proof of concept to choose a solution | test on the real environment // score with a weighted grid // state risks of each option | Purchases last years: the test must reflect real use | A recommendation followed in a purchase decision',
      'Sait comparer des solutions pour un achat : preuve de concept sur l’environnement réel, grille notée, recommandation suivie par les décideurs | Mener une preuve de concept pour choisir une solution | tester sur l’environnement réel // noter avec une grille pondérée // dire les risques de chaque option | Un achat engage pour des années : le test doit refléter l’usage réel | Une recommandation suivie dans une décision d’achat',
    ],
    [
      'Can assess solutions in production over time: detection and performance tracked, regressions caught after updates, tuning that measurably reduces noise | Monitor the effectiveness of solutions in production | track a few indicators continuously // retest after each major update // tune and measure the effect | Solutions drift as threats and systems change | Indicators showing an effect of tuning over months',
      'Sait évaluer les solutions en production dans la durée : détection et performances suivies, régressions repérées après mise à jour, réglages qui réduisent le bruit de façon mesurée | Suivre l’efficacité des solutions en production | suivre quelques indicateurs en continu // retester après chaque mise à jour majeure // régler et mesurer l’effet | Les solutions dérivent quand menaces et systèmes changent | Des indicateurs montrant l’effet des réglages sur plusieurs mois',
    ],
    [
      'Can set how solutions are evaluated: test bench or method shared publicly or with peers, results trusted by buyers, vendors improving because of it | Build an evaluation method others trust | publish the method // make tests reproducible // stay independent from vendors | Independent evaluation improves the whole market | A test method or results used by other buyers',
      'Sait fixer la façon dont on évalue les solutions : banc ou méthode de test partagé avec les pairs ou publiquement, résultats qui font foi pour les acheteurs, éditeurs qui s’améliorent en conséquence | Construire une méthode d’évaluation de confiance | publier la méthode // rendre les tests reproductibles // rester indépendant des éditeurs | Une évaluation indépendante améliore tout le marché | Une méthode ou des résultats de test utilisés par d’autres acheteurs',
    ],
  ],

  'Automate threat intelligence management procedures': [
    [
      'Can run an existing script or playbook that imports a threat feed and check the result: indicators imported, errors noted | Run an existing intelligence automation | read what it does before running // check counts after import // report errors | Automation you do not check spreads bad data | A run log with counts and errors checked',
      'Sait lancer un script ou un playbook existant qui importe un flux de menace et vérifier le résultat : indicateurs importés, erreurs relevées | Lancer une automatisation existante de renseignement | lire ce qu’elle fait avant de la lancer // vérifier les volumes après import // signaler les erreurs | Une automatisation non vérifiée propage des données fausses | Un journal d’exécution avec volumes et erreurs vérifiés',
    ],
    [
      'Can automate one repetitive step: feed parsed, duplicates removed, indicators pushed to the platform with a schedule | Automate one intelligence task | start with the most repeated task // handle errors explicitly // log every run | Automating the dull work frees analysts for analysis | A scheduled job running without manual help',
      'Sait automatiser une étape répétitive : flux analysé, doublons supprimés, indicateurs poussés vers la plateforme selon un calendrier | Automatiser une tâche de renseignement | commencer par la tâche la plus répétée // traiter les erreurs explicitement // journaliser chaque exécution | Automatiser le travail fastidieux libère les analystes pour l’analyse | Une tâche planifiée qui tourne sans intervention',
    ],
    [
      'Can automate the intelligence cycle of a team: feeds scored and aged out, enrichment, distribution to detection tools, with monitoring | Automate the intelligence pipeline end to end | score and expire indicators // send only what tools can use // alert when the pipeline fails | Stale indicators cause false alerts and hide real ones | A monitored pipeline feeding detection tools',
      'Sait automatiser le cycle du renseignement d’une équipe : flux notés et expirés, enrichissement, diffusion vers les outils de détection, avec supervision | Automatiser la chaîne de renseignement de bout en bout | noter et faire expirer les indicateurs // n’envoyer que ce que les outils exploitent // alerter quand la chaîne tombe | Des indicateurs périmés créent de fausses alertes et masquent les vraies | Une chaîne supervisée qui alimente les outils de détection',
    ],
    [
      'Can measure and tune automation by its value: which feeds lead to detections, sources cut or added, analyst time saved shown | Measure the value of each intelligence source | trace detections back to sources // cut sources that bring nothing // show the time saved | Volume is not value | A source review showing sources cut and time saved',
      'Sait mesurer et régler l’automatisation par sa valeur : flux qui mènent à des détections, sources coupées ou ajoutées, temps d’analyste gagné montré | Mesurer la valeur de chaque source de renseignement | remonter des détections aux sources // couper les sources sans apport // montrer le temps gagné | Le volume n’est pas la valeur | Une revue des sources avec sources coupées et temps gagné',
    ],
    [
      'Can build automation the community reuses: open-source connectors or playbooks, standards such as STIX/TAXII applied, maintained with others | Share intelligence automation with the community | follow open standards // document and version it // accept contributions | Shared tooling helps every defender | Tooling reused or contributed to by other teams',
      'Sait créer des automatisations reprises par la communauté : connecteurs ou playbooks open source, standards comme STIX/TAXII appliqués, maintenus avec d’autres | Partager des automatisations de renseignement avec la communauté | suivre les standards ouverts // documenter et versionner // accepter les contributions | Des outils partagés aident tous les défenseurs | Des outils repris ou enrichis par d’autres équipes',
    ],
  ],

  'Build a cybersecurity risk-aware environment': [
    [
      'Can explain to colleagues why one everyday risk matters, with a prepared message: phishing or password reuse explained with an example | Explain one everyday risk to colleagues | use a real, local example // give one action to take // keep it under five minutes | People act on risks they understand | A short talk or message delivered to a team',
      'Sait expliquer à des collègues pourquoi un risque du quotidien compte, avec un message préparé : hameçonnage ou réutilisation de mot de passe illustrés par un exemple | Expliquer un risque du quotidien à des collègues | prendre un exemple réel et local // donner une action à faire // tenir en moins de cinq minutes | On agit sur les risques qu’on comprend | Une courte intervention ou un message diffusé à une équipe',
    ],
    [
      'Can bring risk into a team’s routine: a risk point in team meetings, a way to report concerns, questions answered | Add risk to a team’s routine | a short fixed slot // an easy way to report // answer every report | Risk awareness lasts when it is part of the routine | Risk raised in team meetings over several months',
      'Sait installer le risque dans la routine d’une équipe : un point risque en réunion d’équipe, un moyen de signaler, questions traitées | Intégrer le risque à la routine d’une équipe | un créneau court et fixe // un moyen simple de signaler // répondre à chaque signalement | La vigilance dure quand elle fait partie de la routine | Le risque abordé en réunion d’équipe pendant plusieurs mois',
    ],
    [
      'Can make managers own their risks: risk owners named, risks discussed in business decisions, reports rising without fear | Make business managers own their risks | name an owner per risk // bring risk into decisions // thank people who report | Risks belong to those who run the business | Risk owners named and active in decisions',
      'Sait faire porter leurs risques par les managers : propriétaires de risques nommés, risques discutés dans les décisions métier, signalements qui remontent sans crainte | Faire porter leurs risques aux responsables métier | un propriétaire par risque // intégrer le risque aux décisions // remercier ceux qui signalent | Les risques appartiennent à ceux qui pilotent le métier | Des propriétaires de risques nommés et actifs dans les décisions',
    ],
    [
      'Can change the risk culture measurably: survey or behaviour indicators improving, near misses reported more, incidents handled without blame | Change risk culture and measure it | measure culture before and after // reward reporting // run blameless reviews | Culture shows in what people do when no one watches | Culture indicators improving over a year',
      'Sait faire évoluer la culture du risque de façon mesurable : indicateurs d’enquête ou de comportement en hausse, quasi-incidents plus signalés, incidents traités sans recherche de coupable | Faire évoluer la culture du risque et la mesurer | mesurer la culture avant et après // valoriser le signalement // conduire des retours sans recherche de coupable | La culture se voit dans ce qu’on fait quand personne ne regarde | Des indicateurs de culture en progrès sur un an',
    ],
    [
      'Can spread a risk-aware culture beyond the organisation: approach adopted by partners or the sector, invited to share it, people trained by them leading it elsewhere | Spread a risk culture approach | share what worked and what failed // equip others to lead it // keep in touch with them | Culture spreads through people who carry it | Other organisations running the approach',
      'Sait diffuser une culture du risque au-delà de l’organisation : approche reprise par des partenaires ou le secteur, sollicité pour la partager, personnes formées qui la portent ailleurs | Diffuser une approche de culture du risque | partager réussites et échecs // outiller d’autres pour la porter // garder le lien avec eux | La culture se diffuse par les personnes qui la portent | D’autres organisations qui mettent en œuvre l’approche',
    ],
  ],

  'Build resilience against points of failure across the architecture': [
    [
      'Can spot single points of failure on a simple diagram with help: one server, one link or one admin account marked | Mark single points of failure on a diagram | follow each critical flow // ask what happens if this stops // include people and accounts | You cannot protect against a failure you have not seen | A diagram with points of failure marked',
      'Sait repérer les points uniques de défaillance sur un schéma simple, accompagné : un serveur, un lien ou un compte d’administration repéré | Repérer les points uniques de défaillance sur un schéma | suivre chaque flux critique // se demander ce qui se passe si cela s’arrête // inclure personnes et comptes | On ne se protège pas d’une panne qu’on n’a pas vue | Un schéma avec les points de défaillance repérés',
    ],
    [
      'Can remove a point of failure on one system: redundancy or backup set up, failover tested, recovery time measured | Remove a point of failure on one system | choose the cheapest effective fix // test the failover for real // measure the recovery time | Untested redundancy fails when needed | A failover test with the recovery time measured',
      'Sait supprimer un point de défaillance sur un système : redondance ou sauvegarde mise en place, bascule testée, temps de reprise mesuré | Supprimer un point de défaillance sur un système | choisir le correctif efficace le moins cher // tester la bascule pour de vrai // mesurer le temps de reprise | Une redondance non testée lâche quand on en a besoin | Un test de bascule avec temps de reprise mesuré',
    ],
    [
      'Can design resilience for a service: recovery objectives agreed with the business, architecture built to meet them, restore tested yearly | Design a service to meet recovery objectives | agree RTO and RPO with the business // design to meet them // test restores every year | Resilience is a promise to the business, so it must be tested | A restore test that meets agreed objectives',
      'Sait concevoir la résilience d’un service : objectifs de reprise convenus avec le métier, architecture construite pour les tenir, restauration testée chaque année | Concevoir un service pour tenir des objectifs de reprise | convenir des DMIA et PDMA avec le métier // concevoir pour les tenir // tester la restauration chaque année | La résilience est une promesse au métier : elle doit être testée | Un test de restauration qui tient les objectifs convenus',
    ],
    [
      'Can keep the whole architecture resilient under attack: ransomware-proof backups, isolated recovery, crisis exercise passed with business restored | Make recovery survive a cyber-attack | keep backups offline or immutable // rebuild from a clean base // rehearse in a crisis exercise | Attackers target backups first | A crisis exercise where business restarted within targets',
      'Sait garder toute l’architecture résiliente face à une attaque : sauvegardes à l’épreuve des rançongiciels, reprise isolée, exercice de crise réussi avec activité rétablie | Rendre la reprise résistante à une cyberattaque | sauvegardes hors ligne ou immuables // reconstruire depuis une base saine // répéter en exercice de crise | Les attaquants visent d’abord les sauvegardes | Un exercice de crise où l’activité a repris dans les objectifs',
    ],
    [
      'Can shape resilience practice beyond the organisation: reference architecture shared, lessons from real crises published, adopted by peers or authorities | Share resilience patterns with others | publish what held and what broke // give reusable patterns // help others test theirs | Every organisation learns from crises it did not have to live | Reference patterns reused by other organisations',
      'Sait faire évoluer la pratique de résilience au-delà de l’organisation : architecture de référence partagée, enseignements de crises réelles publiés, repris par des pairs ou des autorités | Partager des modèles de résilience | publier ce qui a tenu et ce qui a cédé // donner des modèles réutilisables // aider les autres à tester les leurs | Chaque organisation apprend des crises qu’elle n’a pas eu à vivre | Des modèles de référence repris par d’autres organisations',
    ],
  ],

  'Carry out working-life practices of the data protection and privacy issues involved in the implementation of the organisational processes, finance and business strategy':
    [
      [
        'Can spot personal data in a business process with a checklist: data listed, purpose and legal basis noted with help | List the personal data of a process | follow the data from collection to deletion // ask why each item is needed // note the legal basis | Privacy work starts with knowing what data is processed | A record of one processing activity',
        'Sait repérer les données personnelles d’un processus métier avec une liste de contrôle : données listées, finalité et base légale notées, accompagné | Lister les données personnelles d’un processus | suivre la donnée de la collecte à la suppression // demander pourquoi chaque donnée est utile // noter la base légale | Le travail de protection commence par savoir quelles données sont traitées | Une fiche de registre pour un traitement',
      ],
      [
        'Can apply privacy rules in daily work of a team: retention set, access limited, notices updated, requests from people handled on time | Apply privacy rules in a team’s daily work | set retention per data type // limit access to need // answer requests within the legal delay | Privacy is lived in daily decisions, not only in policies | Requests answered on time and retention applied',
        'Sait appliquer les règles de protection des données au quotidien d’une équipe : durées de conservation fixées, accès limités, mentions mises à jour, demandes des personnes traitées dans les délais | Appliquer les règles de protection dans le travail d’une équipe | une durée par type de données // limiter l’accès au besoin // répondre aux demandes dans le délai légal | La protection des données se vit dans les décisions quotidiennes | Des demandes traitées à temps et des durées appliquées',
      ],
      [
        'Can embed privacy in business projects and finance: privacy by design in new projects, costs and risks weighed with the business, decisions documented | Build privacy into business projects | join projects at the start // weigh cost and risk with the business // document every trade-off | Fixing privacy late costs far more | Projects launched with documented privacy decisions',
        'Sait intégrer la protection des données aux projets métier et aux finances : protection dès la conception des nouveaux projets, coûts et risques pesés avec le métier, décisions documentées | Intégrer la protection des données aux projets métier | entrer dans les projets dès le début // peser coût et risque avec le métier // documenter chaque arbitrage | Corriger la protection des données tard coûte bien plus cher | Des projets lancés avec des décisions de protection documentées',
      ],
      [
        'Can align privacy with business strategy: new products or markets assessed early, data strategy shaped, regulators’ expectations anticipated | Shape business strategy with privacy in mind | assess new markets and products early // turn privacy into trust for clients // anticipate regulators | Privacy can be a business strength, not only a constraint | Strategic decisions shaped by privacy advice',
        'Sait aligner la protection des données sur la stratégie : nouveaux produits ou marchés évalués tôt, stratégie data orientée, attentes des régulateurs anticipées | Orienter la stratégie métier en intégrant la protection des données | évaluer tôt nouveaux marchés et produits // faire de la protection un argument de confiance // anticiper les régulateurs | La protection des données peut être une force, pas seulement une contrainte | Des décisions stratégiques orientées par le conseil en protection des données',
      ],
      [
        'Can set privacy practice for a sector: practices adopted by peers, codes of conduct or guidance co-written, regulators consulting them | Shape privacy practice in a sector | co-write codes or guidance // share field cases // engage with regulators | Sector practice shapes how the law is applied | Codes or guidance adopted by peers or regulators',
        'Sait fixer la pratique de protection des données d’un secteur : pratiques reprises par les pairs, codes de conduite ou guides co-écrits, consulté par les régulateurs | Orienter la pratique de protection des données d’un secteur | co-écrire codes ou guides // partager des cas de terrain // dialoguer avec les régulateurs | La pratique d’un secteur façonne l’application du droit | Des codes ou guides adoptés par des pairs ou des régulateurs',
      ],
    ],

  'Collect information while preserving its integrity': [
    [
      'Can collect a file or a log by following a procedure: hash computed before and after, collection noted in a log | Collect a piece of data with its hash | hash before moving anything // copy, never move // write down time and tool | Evidence whose integrity cannot be shown is worth little | A collected file with matching hashes and a log entry',
      'Sait collecter un fichier ou un journal en suivant une procédure : empreinte calculée avant et après, collecte notée dans un journal | Collecter une donnée avec son empreinte | calculer l’empreinte avant tout déplacement // copier, ne jamais déplacer // noter heure et outil | Une preuve dont on ne montre pas l’intégrité vaut peu | Un fichier collecté avec empreintes concordantes et une ligne de journal',
    ],
    [
      'Can image a disk or a memory alone with write protection: write blocker used, image verified, chain of custody form filled | Image a device without changing it | use a write blocker // verify the image hash // fill the chain of custody at once | A single change can make evidence inadmissible | A verified image with a chain of custody form',
      'Sait faire seul l’image d’un disque ou d’une mémoire sans la modifier : bloqueur d’écriture utilisé, image vérifiée, fiche de traçabilité remplie | Faire l’image d’un support sans le modifier | utiliser un bloqueur d’écriture // vérifier l’empreinte de l’image // remplir la traçabilité tout de suite | Un seul changement peut rendre une preuve irrecevable | Une image vérifiée avec sa fiche de traçabilité',
    ],
    [
      'Can collect on live and varied systems: volatile data captured in the right order, cloud and mobile sources preserved, each choice justified | Collect evidence from live and cloud systems | follow the order of volatility // record every command run // justify each trade-off | Live collection changes the system, so choices must be explained | A collection report defended in a review',
      'Sait collecter sur des systèmes en fonctionnement et variés : données volatiles capturées dans le bon ordre, sources cloud et mobiles préservées, chaque choix justifié | Collecter des preuves sur des systèmes actifs et dans le cloud | suivre l’ordre de volatilité // consigner chaque commande lancée // justifier chaque arbitrage | Une collecte à chaud modifie le système : les choix doivent s’expliquer | Un rapport de collecte défendu en revue',
    ],
    [
      'Can lead collection on large or contested cases: many sites or systems at once, legal constraints respected, evidence accepted in court or by a regulator | Lead a large evidence collection | plan sites, people and tools // respect legal limits per country // centralise custody records | Large cases fail on organisation, not technique | Evidence accepted by a court or a regulator',
      'Sait diriger la collecte sur des affaires vastes ou contestées : nombreux sites ou systèmes à la fois, contraintes juridiques respectées, preuves acceptées par un tribunal ou un régulateur | Diriger une collecte de preuves d’ampleur | planifier sites, personnes et outils // respecter les limites légales de chaque pays // centraliser la traçabilité | Les grandes affaires échouent sur l’organisation, pas la technique | Des preuves acceptées par un tribunal ou un régulateur',
    ],
    [
      'Can set collection standards: procedures or tools adopted by other teams or labs, testimony as an expert, method cited in guidance | Define evidence collection standards | test tools for integrity // write procedures others can follow // testify on the method | Courts trust methods that are known and tested | Procedures adopted by other labs or cited as reference',
      'Sait fixer les standards de collecte : procédures ou outils adoptés par d’autres équipes ou laboratoires, témoignage comme expert, méthode citée dans des guides | Définir les standards de collecte de preuves | éprouver l’intégrité des outils // écrire des procédures que d’autres suivent // témoigner sur la méthode | Les tribunaux font confiance aux méthodes connues et éprouvées | Des procédures adoptées par d’autres laboratoires ou citées en référence',
    ],
  ],

  'Collect, analyse and correlate cyber threat information originating from multiple sources': [
    [
      'Can gather information on one threat from given sources: vendor report, CERT bulletin and indicators listed in a template | Gather information on one threat | note the source and date of each fact // separate facts from opinions // use the team template | Correlation needs clean, sourced facts | A filled threat template with sources',
      'Sait rassembler des informations sur une menace à partir de sources données : rapport d’éditeur, bulletin de CERT et indicateurs listés dans un modèle | Rassembler des informations sur une menace | noter source et date de chaque fait // séparer faits et opinions // utiliser le modèle de l’équipe | Corréler demande des faits propres et sourcés | Un modèle de menace rempli avec ses sources',
    ],
    [
      'Can correlate two or three sources on an alert: indicators matched across logs and feeds, a link confirmed or ruled out, confidence stated | Correlate an alert with other sources | search the same indicator everywhere // state the confidence // record what was ruled out | One source alone rarely tells the whole story | An alert enriched with correlated sources and confidence',
      'Sait corréler deux ou trois sources sur une alerte : indicateurs rapprochés entre journaux et flux, lien confirmé ou écarté, niveau de confiance indiqué | Corréler une alerte avec d’autres sources | chercher le même indicateur partout // indiquer la confiance // consigner ce qui a été écarté | Une seule source dit rarement toute l’histoire | Une alerte enrichie de sources corrélées et d’un niveau de confiance',
    ],
    [
      'Can build a picture of a campaign from many sources: internal telemetry, feeds and open sources combined, timeline and actors established, reported to responders | Build a campaign picture from many sources | build a timeline first // weigh each source’s reliability // give responders actions | Responders act faster on a clear picture | A campaign analysis used by responders',
      'Sait reconstituer une campagne à partir de nombreuses sources : télémétrie interne, flux et sources ouvertes combinés, chronologie et acteurs établis, transmis aux équipes de réponse | Reconstituer une campagne à partir de nombreuses sources | établir d’abord une chronologie // pondérer la fiabilité de chaque source // donner des actions aux équipes de réponse | Les équipes de réponse agissent plus vite sur une image claire | Une analyse de campagne utilisée par les équipes de réponse',
    ],
    [
      'Can correlate at scale and under doubt: contradictory sources resolved, deception spotted, analytic methods such as competing hypotheses applied | Analyse conflicting threat information | list competing hypotheses // look for evidence against each // say what would change the view | Attackers plant false flags; analysis must resist them | An assessment that held when new facts arrived',
      'Sait corréler à grande échelle et dans le doute : sources contradictoires départagées, leurres repérés, méthodes analytiques comme les hypothèses concurrentes appliquées | Analyser des informations de menace contradictoires | lister des hypothèses concurrentes // chercher ce qui contredit chacune // dire ce qui ferait changer d’avis | Les attaquants posent de faux drapeaux : l’analyse doit y résister | Une évaluation qui a tenu à l’arrivée de faits nouveaux',
    ],
    [
      'Can shape how the community correlates threats: sharing groups led, analysis methods published, attributions trusted by peers | Lead threat information sharing | set rules for sharing // publish methods with the analyses // credit sources | Defenders correlate better together than alone | Sharing groups or methods others rely on',
      'Sait orienter la façon dont la communauté corrèle les menaces : groupes de partage animés, méthodes d’analyse publiées, analyses reconnues par les pairs | Animer le partage d’informations sur les menaces | fixer les règles de partage // publier les méthodes avec les analyses // citer les sources | Les défenseurs corrèlent mieux ensemble que seuls | Des groupes de partage ou des méthodes sur lesquels d’autres s’appuient',
    ],
  ],

  'Collect, evaluate, maintain and protect auditing information': [
    [
      'Can file audit evidence in the right place with the right label: document named, linked to the control, access restricted | File audit evidence | one file per test // link it to the control tested // store it where access is limited | Lost or mislabelled evidence weakens the whole audit | Evidence filed and traceable to controls',
      'Sait classer une preuve d’audit au bon endroit avec le bon libellé : document nommé, rattaché à la mesure, accès restreint | Classer une preuve d’audit | un fichier par test // le rattacher à la mesure testée // le stocker là où l’accès est limité | Une preuve perdue ou mal libellée affaiblit tout l’audit | Des preuves classées et rattachées aux mesures',
    ],
    [
      'Can judge whether evidence is sufficient and reliable: source, date and completeness checked, weak evidence replaced | Evaluate the quality of audit evidence | prefer evidence from systems over statements // check dates against the period // ask for more when weak | Conclusions are only as strong as their evidence | Working papers with evidence quality assessed',
      'Sait juger si une preuve est suffisante et fiable : source, date et exhaustivité vérifiées, preuves faibles remplacées | Évaluer la qualité d’une preuve d’audit | préférer les preuves issues des systèmes aux déclarations // vérifier les dates par rapport à la période // en demander plus si elles sont faibles | Une conclusion ne vaut que par ses preuves | Des feuilles de travail où la qualité des preuves est évaluée',
    ],
    [
      'Can run the evidence management of an engagement: retention and confidentiality rules applied, files reviewable by a third party, kept for the legal period | Manage the evidence of a whole audit | apply retention rules // protect confidential data // make the file reviewable by others | Audits are reviewed years later | An audit file that passed an external review',
      'Sait gérer les preuves d’une mission complète : règles de conservation et de confidentialité appliquées, dossier relisible par un tiers, conservé la durée légale | Gérer les preuves d’un audit complet | appliquer les règles de conservation // protéger les données confidentielles // rendre le dossier relisible par d’autres | Les audits sont revus des années plus tard | Un dossier d’audit qui a passé une revue externe',
    ],
    [
      'Can protect audit information in sensitive cases: evidence holding personal or secret data handled, legal holds managed, disputes over evidence settled | Handle audit information in sensitive cases | minimise sensitive data kept // manage legal holds // record every access | Sensitive evidence can become a liability itself | A sensitive engagement closed without data incident or dispute',
      'Sait protéger l’information d’audit dans les cas sensibles : preuves contenant des données personnelles ou secrètes traitées, gels juridiques gérés, contestations sur les preuves réglées | Traiter l’information d’audit dans les cas sensibles | réduire les données sensibles conservées // gérer les gels juridiques // tracer chaque accès | Une preuve sensible peut devenir elle-même un risque | Une mission sensible close sans incident de données ni contestation',
    ],
    [
      'Can define how audit information is managed for a firm or a sector: evidence standards and tools adopted by others, cited by oversight bodies | Define audit information standards | align with professional standards // make them practical // train teams to apply them | Consistent evidence practice builds trust in audits | Standards adopted by other audit teams or bodies',
      'Sait définir la gestion de l’information d’audit pour un cabinet ou un secteur : standards et outils de preuve repris par d’autres, cités par des organes de supervision | Définir des standards d’information d’audit | s’aligner sur les normes professionnelles // les rendre praticables // former les équipes à les appliquer | Une pratique cohérente des preuves fonde la confiance dans les audits | Des standards adoptés par d’autres équipes ou organismes d’audit',
    ],
  ],

  'Comprehensive understanding of the business strategy, models and products and ability to factor into legal, regulatory and standards’ requirements':
    [
      [
        'Can map what the organisation sells to the rules that apply, with help: products, clients and countries listed, each product’s rules named | Map products to their rules | start from the product list // name clients and countries // ask legal which rules apply | Requirements depend on what is sold and where | A product-to-rules table checked by legal',
        'Sait relier ce que vend l’organisation aux règles applicables, accompagné : produits, clients et pays listés, règles de chaque produit nommées | Relier les produits à leurs règles | partir de la liste des produits // nommer clients et pays // demander au juridique les règles applicables | Les exigences dépendent de ce qui est vendu et où | Un tableau produits-règles validé par le juridique',
      ],
      [
        'Can explain how a rule affects a product line: cost, delay or design change estimated, explained to its manager | Assess how a rule affects a product | translate the rule into product changes // estimate cost and delay // present it to the manager | Business people act on impact, not articles | An impact note discussed with a product manager',
        'Sait expliquer comment une règle touche une gamme de produits : coût, délai ou changement de conception estimés, expliqués à son responsable | Évaluer l’effet d’une règle sur un produit | traduire la règle en changements produit // estimer coût et délai // le présenter au responsable | Le métier agit sur l’impact, pas sur les articles | Une note d’impact discutée avec un responsable produit',
      ],
      [
        'Can factor requirements into business plans: new offers or markets assessed for regulatory fit, requirements built into product roadmaps | Build requirements into product and business plans | join planning early // put requirements in the roadmap // track them like features | Requirements met by design cost less than retrofits | Requirements present in product roadmaps',
        'Sait intégrer les exigences aux plans métier : nouvelles offres ou nouveaux marchés évalués sur le plan réglementaire, exigences inscrites dans les feuilles de route produit | Intégrer les exigences aux plans produit et métier | entrer tôt dans la planification // inscrire les exigences dans la feuille de route // les suivre comme des fonctionnalités | Une exigence tenue dès la conception coûte moins qu’une mise à niveau | Des exigences présentes dans les feuilles de route produit',
      ],
      [
        'Can turn compliance into a business advantage: certification or compliance used to win markets, business model adjusted to new rules ahead of competitors | Use compliance to support the business model | spot where compliance opens markets // adjust offers ahead of rules // measure the business effect | Early compliance can win deals others cannot bid on | Deals or markets won thanks to compliance',
        'Sait faire de la conformité un avantage métier : certification ou conformité utilisées pour gagner des marchés, modèle économique ajusté aux nouvelles règles avant les concurrents | S’appuyer sur la conformité pour le modèle économique | repérer où la conformité ouvre des marchés // ajuster les offres avant les règles // mesurer l’effet métier | Une conformité précoce permet de gagner des marchés inaccessibles aux autres | Des contrats ou marchés gagnés grâce à la conformité',
      ],
      [
        'Can influence how rules fit business realities: advice sought by industry bodies or regulators, positions that shaped a rule or standard | Bring business reality into rule-making | explain business impact with facts // propose workable alternatives // work through industry bodies | Rules that fit business realities are applied better | Positions taken up by regulators or standard bodies',
        'Sait faire entrer la réalité métier dans l’élaboration des règles : avis sollicité par des organisations professionnelles ou des régulateurs, positions qui ont façonné une règle ou une norme | Porter la réalité métier dans l’élaboration des règles | expliquer l’impact métier par les faits // proposer des alternatives réalistes // passer par les organisations professionnelles | Une règle adaptée au métier est mieux appliquée | Des positions reprises par des régulateurs ou des normalisateurs',
      ],
    ],

  'Conduct ethical hacking': [
    [
      'Can follow a guided lab to attack a practice machine within its rules: scope read, scan run, one weakness exploited, notes kept | Attack a practice machine within its rules | read the rules of engagement first // take notes as you go // stop at the edge of scope | Ethics is the line between testing and attacking | A lab write-up with steps and notes',
      'Sait suivre un labo guidé pour attaquer une machine d’entraînement dans ses règles : périmètre lu, scan lancé, une faiblesse exploitée, notes tenues | Attaquer une machine d’entraînement dans ses règles | lire d’abord les règles d’engagement // prendre des notes au fil de l’eau // s’arrêter à la limite du périmètre | L’éthique fait la différence entre tester et attaquer | Un compte rendu de labo avec étapes et notes',
    ],
    [
      'Can test a known type of target alone on a training range or a small authorised scope: written authorisation, methodical steps, findings reported | Run a small authorised test | get written authorisation // follow a method such as PTES // report every finding | Authorisation and method protect the tester and the client | A short report of an authorised test',
      'Sait tester seul un type de cible connu sur un cyber range ou un petit périmètre autorisé : autorisation écrite, étapes méthodiques, constats rapportés | Mener un petit test autorisé | obtenir une autorisation écrite // suivre une méthode comme PTES // rapporter chaque constat | Autorisation et méthode protègent le testeur et le client | Un court rapport de test autorisé',
    ],
    [
      'Can lead a real engagement: scope and rules agreed with the client, tests run without disruption, critical finding escalated at once | Lead a penetration test engagement | agree scope and contacts before starting // avoid harm to production // escalate critical findings immediately | Clients trust testers who never surprise them | A completed engagement with client sign-off',
      'Sait mener une mission réelle : périmètre et règles convenus avec le client, tests réalisés sans perturbation, constat critique remonté aussitôt | Mener une mission de test d’intrusion | convenir du périmètre et des contacts avant de commencer // ne pas nuire à la production // remonter aussitôt les constats critiques | Les clients font confiance aux testeurs qui ne les surprennent jamais | Une mission achevée avec validation du client',
    ],
    [
      'Can run complex or adversary-like engagements: red team with stealth goals, chained techniques, defenders’ detection measured, ethics kept under pressure | Run an adversary simulation | agree objectives and limits with leadership // measure what defenders saw // keep a precise action log | Realistic simulations show what real attackers would achieve | A red team report with detection results',
      'Sait mener des missions complexes ou proches d’un attaquant réel : red team avec objectifs de discrétion, techniques enchaînées, détection des défenseurs mesurée, éthique tenue sous pression | Mener une simulation d’attaquant | convenir des objectifs et limites avec la direction // mesurer ce que les défenseurs ont vu // tenir un journal d’actions précis | Une simulation réaliste montre ce qu’un vrai attaquant obtiendrait | Un rapport red team avec les résultats de détection',
    ],
    [
      'Can shape the profession: new techniques published responsibly, methodology or code of conduct adopted by others, testers trained and mentored | Advance ethical hacking practice | disclose responsibly // publish methods, not only exploits // mentor other testers | The profession lives on its ethics and shared methods | Published research or methods adopted by other testers',
      'Sait faire évoluer le métier : techniques nouvelles publiées de façon responsable, méthodologie ou code de conduite repris par d’autres, testeurs formés et accompagnés | Faire progresser la pratique du test d’intrusion éthique | divulguer de façon responsable // publier des méthodes, pas seulement des exploits // accompagner d’autres testeurs | Le métier vit de son éthique et de ses méthodes partagées | Des travaux publiés ou des méthodes reprises par d’autres testeurs',
    ],
  ],

  'Conduct technical analysis and reporting': [
    [
      'Can write up what they did and saw on a lab or ticket with a template: steps, commands, screenshots, result | Write up a technical finding | write while you work // include commands and outputs // say what you concluded | Work no one can read is work lost | A template write-up someone else can follow',
      'Sait rédiger ce qu’il a fait et constaté sur un labo ou un ticket avec un modèle : étapes, commandes, captures, résultat | Rédiger un constat technique | écrire pendant le travail // inclure commandes et sorties // dire ce qu’on en conclut | Un travail que personne ne peut lire est perdu | Un compte rendu sur modèle que quelqu’un d’autre peut suivre',
    ],
    [
      'Can analyse a sample, a finding or an indicator alone and report it: facts, interpretation and recommendation separated, severity rated | Analyse and report one technical issue | separate facts from interpretation // rate severity with a known scale // end with a recommendation | Readers must see what is proven and what is judged | A report on one issue accepted by a reviewer',
      'Sait analyser seul un échantillon, un constat ou un indicateur et en rendre compte : faits, interprétation et recommandation séparés, gravité cotée | Analyser et rapporter un problème technique | séparer faits et interprétation // coter la gravité sur une échelle connue // conclure par une recommandation | Le lecteur doit voir ce qui est prouvé et ce qui est jugé | Un rapport sur un problème accepté par un relecteur',
    ],
    [
      'Can deliver a full report to two audiences: executive summary for managers, technical detail for engineers, every finding reproducible | Write a report for managers and engineers | one summary page for decisions // reproducible detail for each finding // review before sending | Each reader needs different things from the same work | A full report used by both managers and engineers',
      'Sait remettre un rapport complet à deux publics : synthèse pour les dirigeants, détail technique pour les ingénieurs, chaque constat reproductible | Rédiger un rapport pour dirigeants et ingénieurs | une page de synthèse pour décider // un détail reproductible par constat // relire avant d’envoyer | Chaque lecteur attend autre chose du même travail | Un rapport complet utilisé par les dirigeants et les ingénieurs',
    ],
    [
      'Can analyse novel or complex cases and defend the report: unknown malware or chained flaws analysed, conclusions defended before a client or a board | Analyse a novel case and defend the conclusions | document each analysis step // test alternative explanations // prepare for challenge | Unusual cases are where analysis is questioned | A report defended successfully under challenge',
      'Sait analyser des cas inédits ou complexes et défendre le rapport : maliciel inconnu ou failles enchaînées analysés, conclusions défendues devant un client ou un conseil | Analyser un cas inédit et défendre ses conclusions | documenter chaque étape d’analyse // tester d’autres explications // se préparer à la contradiction | Les cas inhabituels sont ceux où l’analyse est contestée | Un rapport défendu avec succès face à la contradiction',
    ],
    [
      'Can set analysis and reporting standards: report templates, severity scales or analysis methods used by other teams, reviews of others’ reports | Define analysis and reporting standards | build templates from real reports // calibrate severity with peers // review others’ reports | Consistent reports make results comparable and trusted | Templates or methods used by other teams',
      'Sait fixer les standards d’analyse et de restitution : modèles de rapport, échelles de gravité ou méthodes d’analyse repris par d’autres équipes, relecture des rapports des autres | Définir les standards d’analyse et de restitution | bâtir les modèles à partir de vrais rapports // calibrer la gravité avec les pairs // relire les rapports des autres | Des rapports cohérents rendent les résultats comparables et crédibles | Des modèles ou méthodes utilisés par d’autres équipes',
    ],
  ],

  'Conduct user and business security requirements analysis': [
    [
      'Can interview a user about a system with a question guide and note their security needs: data, users, availability | Interview a user about security needs | use the question guide // ask for examples // read the notes back to them | Requirements start with what users actually need | Interview notes validated by the user',
      'Sait interroger un utilisateur sur un système avec un guide d’entretien et noter ses besoins de sécurité : données, utilisateurs, disponibilité | Interroger un utilisateur sur ses besoins de sécurité | suivre le guide d’entretien // demander des exemples // relire les notes avec lui | Les exigences partent de ce dont les utilisateurs ont réellement besoin | Des notes d’entretien validées par l’utilisateur',
    ],
    [
      'Can turn needs into testable requirements for a small project: each requirement clear, testable, linked to a need, prioritised | Write testable security requirements | one requirement per sentence // say how it will be tested // link it to the need | Untestable requirements are never really met | A requirement list accepted by the project',
      'Sait traduire des besoins en exigences testables pour un petit projet : chaque exigence claire, testable, reliée à un besoin, priorisée | Rédiger des exigences de sécurité testables | une exigence par phrase // dire comment elle sera testée // la relier au besoin | Une exigence non testable n’est jamais vraiment tenue | Une liste d’exigences acceptée par le projet',
    ],
    [
      'Can lead requirements analysis for a business system: stakeholders and threats analysed, risk-based requirements agreed, traced into design and tests | Lead security requirements for a system | involve every stakeholder // derive requirements from risks // trace them to tests | Traceability shows every risk is covered | A traceability matrix from needs to tests',
      'Sait conduire l’analyse des exigences d’un système métier : parties prenantes et menaces analysées, exigences fondées sur les risques convenues, tracées jusqu’à la conception et aux tests | Conduire les exigences de sécurité d’un système | associer toutes les parties prenantes // déduire les exigences des risques // les tracer jusqu’aux tests | La traçabilité montre que chaque risque est couvert | Une matrice de traçabilité des besoins aux tests',
    ],
    [
      'Can reconcile conflicting needs on large programmes: security, usability, cost and law balanced, trade-offs accepted by sponsors | Arbitrate conflicting requirements | make each trade-off explicit // quantify cost and risk // get sponsors to decide | Hidden trade-offs come back as incidents | Documented trade-offs accepted by sponsors',
      'Sait concilier des besoins contradictoires sur de grands programmes : sécurité, ergonomie, coût et droit équilibrés, arbitrages acceptés par les commanditaires | Arbitrer des exigences contradictoires | rendre chaque arbitrage explicite // chiffrer coût et risque // faire décider les commanditaires | Un arbitrage caché revient sous forme d’incident | Des arbitrages documentés acceptés par les commanditaires',
    ],
    [
      'Can set how requirements are analysed: requirement catalogue or method used across projects, others trained, cited by peers | Build a reusable requirements method | catalogue requirements by risk // keep it updated from projects // train analysts | Reuse spares every project from starting over | A requirements catalogue used across projects',
      'Sait fixer la façon d’analyser les exigences : catalogue d’exigences ou méthode utilisés dans tous les projets, autres analystes formés, cité par des pairs | Construire une méthode d’exigences réutilisable | cataloguer les exigences par risque // l’enrichir à partir des projets // former les analystes | La réutilisation évite à chaque projet de repartir de zéro | Un catalogue d’exigences utilisé dans plusieurs projets',
    ],
  ],

  'Conduct, monitor and review privacy impact assessments using standards, frameworks, acknowledged methodologies and tools':
    [
      [
        'Can fill in parts of a privacy impact assessment with a tool such as the CNIL PIA software: processing described, data and flows listed | Describe a processing in an impact assessment | describe the purpose precisely // list data and recipients // use the tool’s guidance | The assessment rests on a precise description | The description part of an assessment, reviewed',
        'Sait remplir des parties d’une analyse d’impact avec un outil comme le logiciel PIA de la CNIL : traitement décrit, données et flux listés | Décrire un traitement dans une analyse d’impact | décrire précisément la finalité // lister données et destinataires // suivre l’aide de l’outil | L’analyse repose sur une description précise | La partie description d’une analyse, relue',
      ],
      [
        'Can carry out a full assessment for a common processing: necessity checked, risks to people assessed, measures proposed, opinion of the DPO sought | Carry out an impact assessment | assess risks for people, not the company // propose proportionate measures // seek the DPO’s opinion | The law asks for risks to the people concerned | A completed assessment with the DPO’s opinion',
        'Sait réaliser une analyse complète pour un traitement courant : nécessité vérifiée, risques pour les personnes évalués, mesures proposées, avis du DPO recueilli | Réaliser une analyse d’impact | évaluer les risques pour les personnes, pas pour l’entreprise // proposer des mesures proportionnées // recueillir l’avis du DPO | Le droit demande les risques pour les personnes concernées | Une analyse complète avec l’avis du DPO',
      ],
      [
        'Can run the assessment programme of an organisation: which processing needs one decided, assessments reviewed when things change, results followed up | Run the impact assessment programme | screen every new processing // review on any major change // follow up on measures | An assessment ages with the processing | A register of assessments with reviews done',
        'Sait piloter le programme d’analyses d’impact d’une organisation : traitements concernés identifiés, analyses revues à chaque changement, résultats suivis | Piloter le programme d’analyses d’impact | examiner chaque nouveau traitement // revoir à chaque changement majeur // suivre les mesures | Une analyse vieillit avec le traitement | Un registre des analyses avec revues réalisées',
      ],
      [
        'Can assess high-risk or novel processing: AI, large-scale monitoring or sensitive data assessed, regulator consulted when needed, residual risk accepted at the right level | Assess high-risk or new processing | involve technical and legal experts // consult the regulator when required // get residual risk accepted formally | New technologies bring risks the templates do not cover | An assessment of high-risk processing accepted by the regulator or management',
        'Sait évaluer des traitements à haut risque ou inédits : IA, surveillance à grande échelle ou données sensibles évaluées, autorité consultée si nécessaire, risque résiduel accepté au bon niveau | Évaluer un traitement à haut risque ou nouveau | associer experts techniques et juridiques // consulter l’autorité quand c’est requis // faire accepter formellement le risque résiduel | Les technologies nouvelles portent des risques que les modèles ne couvrent pas | Une analyse d’un traitement à haut risque acceptée par l’autorité ou la direction',
      ],
      [
        'Can shape assessment methods: method or template adopted by a sector, contributions to regulator guidance, assessors trained | Improve impact assessment methods | build from many real assessments // share templates // train assessors | Good methods make assessments useful, not paperwork | A method or template adopted beyond the organisation',
        'Sait faire évoluer les méthodes d’analyse d’impact : méthode ou modèle repris par un secteur, contributions aux lignes directrices d’une autorité, évaluateurs formés | Améliorer les méthodes d’analyse d’impact | s’appuyer sur de nombreuses analyses réelles // partager des modèles // former les évaluateurs | Une bonne méthode rend l’analyse utile, pas administrative | Une méthode ou un modèle repris au-delà de l’organisation',
      ],
    ],

  'Configure solutions according to the organisation’s security policy': [
    [
      'Can apply a given hardening guide to a test machine step by step: settings changed, each one checked, deviations noted | Apply a hardening guide to one machine | change one setting at a time // check it took effect // note what could not be applied | A configuration follows the policy only once checked | A test machine passing the guide’s checks',
      'Sait appliquer pas à pas un guide de durcissement donné sur une machine de test : paramètres modifiés, chacun vérifié, écarts notés | Appliquer un guide de durcissement à une machine | un paramètre à la fois // vérifier qu’il a pris effet // noter ce qui n’a pas pu s’appliquer | Une configuration ne suit la politique qu’une fois vérifiée | Une machine de test qui passe les contrôles du guide',
    ],
    [
      'Can configure a common solution in production alone: firewall rules, VPN or endpoint settings set from the policy, change ticket and rollback ready | Configure a solution from the policy | translate each policy rule into a setting // go through change management // prepare the rollback | Undocumented changes break systems and audits | A change ticket with settings, test and rollback',
      'Sait configurer seul une solution courante en production : règles de pare-feu, VPN ou poste de travail réglés selon la politique, ticket de changement et retour arrière prêts | Configurer une solution à partir de la politique | traduire chaque règle de politique en paramètre // passer par la gestion des changements // préparer le retour arrière | Un changement non documenté casse les systèmes et les audits | Un ticket de changement avec paramètres, test et retour arrière',
    ],
    [
      'Can keep a fleet configured to policy: baselines as code, drift detected and fixed, exceptions approved and dated | Keep many systems compliant with a baseline | write the baseline as code // detect drift automatically // date every exception | Systems drift away from policy over time | A compliance dashboard with drift fixed and dated exceptions',
      'Sait maintenir un parc configuré selon la politique : référentiels sous forme de code, dérives détectées et corrigées, exceptions approuvées et datées | Maintenir de nombreux systèmes conformes à un référentiel | écrire le référentiel sous forme de code // détecter les dérives automatiquement // dater chaque exception | Les systèmes s’éloignent de la politique avec le temps | Un tableau de conformité avec dérives corrigées et exceptions datées',
    ],
    [
      'Can configure complex or conflicting environments: policy fitted to legacy, cloud and industrial systems, compensating controls designed when a rule cannot apply | Fit the policy to unusual environments | understand why each rule exists // design compensating controls // get exceptions accepted by risk owners | Rigid rules fail on systems they were not written for | Compensating controls accepted for systems that could not follow the rule',
      'Sait configurer des environnements complexes ou contradictoires : politique adaptée à l’existant ancien, au cloud et aux systèmes industriels, mesures compensatoires conçues quand une règle ne peut s’appliquer | Adapter la politique à des environnements atypiques | comprendre pourquoi chaque règle existe // concevoir des mesures compensatoires // faire accepter les exceptions par les propriétaires de risques | Une règle rigide échoue sur les systèmes pour lesquels elle n’a pas été écrite | Des mesures compensatoires acceptées pour des systèmes qui ne pouvaient suivre la règle',
    ],
    [
      'Can shape secure configuration beyond the organisation: hardening baselines published or contributed to CIS or vendors, adopted by other teams | Contribute secure configuration baselines | base them on tested settings // explain the impact of each // maintain them with others | Shared baselines spare everyone the same research | Baselines adopted by others or merged in a public benchmark',
      'Sait faire évoluer la configuration sécurisée au-delà de l’organisation : référentiels de durcissement publiés ou proposés au CIS ou aux éditeurs, repris par d’autres équipes | Contribuer à des référentiels de configuration sécurisée | s’appuyer sur des réglages testés // expliquer l’effet de chacun // les maintenir avec d’autres | Des référentiels partagés évitent à chacun la même recherche | Des référentiels repris par d’autres ou intégrés à un référentiel public',
    ],
  ],
};
