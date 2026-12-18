import type { GuideRow } from '.';

/** Level guides of the starter skills, by skill id. Same format as the ECSF guides. */
export const STARTER_GUIDES: Record<string, GuideRow[]> = {
  networking: [
    [
      'Can read a simple packet capture with a guide: IP addresses, ports and protocols of a web request named | Follow one web request in a capture | filter on one conversation // name each layer // compare with the guide | Every attack and defence crosses the network | An annotated capture of one request',
      'Sait lire une capture réseau simple avec un guide : adresses IP, ports et protocoles d’une requête web nommés | Suivre une requête web dans une capture | filtrer sur une conversation // nommer chaque couche // comparer au guide | Chaque attaque et chaque défense passe par le réseau | Une capture annotée d’une requête',
    ],
    [
      'Can diagnose a common network problem alone: DNS, routing or firewall cause found with ping, traceroute and captures | Diagnose a network problem layer by layer | start from the lowest layer // test one hypothesis at a time // note what each test showed | Method finds causes faster than guessing | A ticket with the cause and the tests that found it',
      'Sait diagnostiquer seul un problème réseau courant : cause DNS, routage ou pare-feu trouvée avec ping, traceroute et captures | Diagnostiquer un problème réseau couche par couche | partir de la couche la plus basse // tester une hypothèse à la fois // noter ce que chaque test a montré | La méthode trouve les causes plus vite que le tâtonnement | Un ticket avec la cause et les tests qui l’ont trouvée',
    ],
    [
      'Can analyse real traffic for security: unusual flows spotted, segmentation checked, findings explained to the network team | Analyse traffic for suspicious activity | know what normal looks like first // look for unusual flows and volumes // explain findings to the network team | Attackers hide in traffic that looks ordinary | Suspicious flows found and confirmed',
      'Sait analyser du trafic réel sous l’angle sécurité : flux inhabituels repérés, segmentation vérifiée, constats expliqués à l’équipe réseau | Analyser le trafic pour repérer une activité suspecte | connaître d’abord le trafic normal // chercher flux et volumes inhabituels // expliquer les constats à l’équipe réseau | Les attaquants se cachent dans un trafic d’apparence ordinaire | Des flux suspects trouvés et confirmés',
    ],
    [
      'Can solve hard network security cases: encrypted or covert channels found, complex segmentation designed, others ask for help on captures | Find covert or encrypted channels | use metadata when content is encrypted // compare against baselines // confirm with a second source | Advanced attackers avoid obvious traffic | Covert channels found or segmentation designs adopted',
      'Sait résoudre des cas réseau difficiles : canaux chiffrés ou dissimulés trouvés, segmentation complexe conçue, sollicité par d’autres sur les captures | Trouver des canaux dissimulés ou chiffrés | s’appuyer sur les métadonnées quand le contenu est chiffré // comparer à une référence // confirmer par une seconde source | Les attaquants avancés évitent le trafic visible | Des canaux dissimulés trouvés ou des conceptions de segmentation adoptées',
    ],
    [
      'Can advance network security practice: detection methods, tools or protocols analyses published, used by others | Share network analysis methods | publish methods and tools // contribute to open detection projects // teach analysts | Shared methods help every network team | Methods or tools used by other teams',
      'Sait faire progresser la pratique de sécurité réseau : méthodes de détection, outils ou analyses de protocoles publiés, utilisés par d’autres | Partager des méthodes d’analyse réseau | publier méthodes et outils // contribuer aux projets ouverts de détection // former des analystes | Des méthodes partagées aident chaque équipe réseau | Des méthodes ou outils utilisés par d’autres équipes',
    ],
  ],

  linux: [
    [
      'Can do everyday tasks in a Linux shell with a guide: files, permissions, services and logs handled on a lab machine | Manage files and services from the shell | read the man page // check the result after each command // never run as root without need | The shell is where most security work happens | A lab sheet completed from the shell',
      'Sait réaliser les tâches courantes dans un shell Linux avec un guide : fichiers, droits, services et journaux manipulés sur une machine de labo | Gérer fichiers et services en ligne de commande | lire la page de manuel // vérifier le résultat après chaque commande // ne pas utiliser root sans besoin | Le shell est le lieu de la plupart du travail de sécurité | Une fiche de labo réalisée en ligne de commande',
    ],
    [
      'Can administer a Linux server alone: users, updates, firewall and SSH configured, a problem solved from the logs | Administer and secure a Linux server | update before anything else // restrict SSH and sudo // read logs when something fails | A well-kept server resists most attacks | A server passing a hardening check',
      'Sait administrer seul un serveur Linux : utilisateurs, mises à jour, pare-feu et SSH configurés, un problème résolu à partir des journaux | Administrer et sécuriser un serveur Linux | mettre à jour avant tout // restreindre SSH et sudo // lire les journaux quand quelque chose échoue | Un serveur bien tenu résiste à la plupart des attaques | Un serveur qui passe un contrôle de durcissement',
    ],
    [
      'Can run Linux systems in production securely: configuration managed as code, hardening baseline applied, suspicious activity investigated | Run a Linux fleet with code | write configuration as code // apply a baseline everywhere // investigate unusual processes | Manual changes drift and hide intrusions | A fleet managed as code with a baseline in place',
      'Sait exploiter des systèmes Linux en production de façon sûre : configuration gérée sous forme de code, socle de durcissement appliqué, activité suspecte investiguée | Exploiter un parc Linux par le code | écrire la configuration sous forme de code // appliquer un socle partout // investiguer les processus inhabituels | Les changements manuels dérivent et masquent les intrusions | Un parc géré par le code avec un socle en place',
    ],
    [
      'Can handle Linux internals: kernel, namespaces and SELinux or AppArmor used to contain threats, rootkits or escapes investigated | Use Linux internals for defence | understand namespaces and capabilities // write confinement policies // investigate at kernel level | Deep knowledge finds what tools miss | Confinement policies in use or a deep investigation solved',
      'Sait exploiter le fonctionnement interne de Linux : noyau, espaces de noms et SELinux ou AppArmor utilisés pour contenir les menaces, rootkits ou évasions investigués | Utiliser le fonctionnement interne de Linux pour défendre | comprendre espaces de noms et capacités // écrire des politiques de confinement // investiguer au niveau du noyau | Une connaissance profonde trouve ce que les outils manquent | Des politiques de confinement en service ou une investigation profonde résolue',
    ],
    [
      'Can shape Linux security beyond the organisation: hardening guides, tools or kernel and distribution contributions used by others | Contribute to Linux security | contribute to distributions or projects // publish hardening guidance // mentor administrators | Linux runs most servers: improving it protects many | Contributions merged upstream or guides used by others',
      'Sait faire évoluer la sécurité Linux au-delà de l’organisation : guides de durcissement, outils ou contributions aux distributions et au noyau utilisés par d’autres | Contribuer à la sécurité de Linux | contribuer aux distributions ou projets // publier des guides de durcissement // accompagner des administrateurs | Linux fait tourner la plupart des serveurs : l’améliorer en protège beaucoup | Des contributions intégrées en amont ou des guides utilisés par d’autres',
    ],
  ],

  windows: [
    [
      'Can find users, groups and policies in a lab Active Directory with a guide: accounts listed, group membership read | Explore a lab Active Directory | use the console and PowerShell // note who is in admin groups // change nothing in production | Most companies run on Active Directory | A lab sheet with accounts and groups listed',
      'Sait retrouver utilisateurs, groupes et stratégies dans un Active Directory de labo avec un guide : comptes listés, appartenance aux groupes lue | Explorer un Active Directory de labo | utiliser la console et PowerShell // noter qui est dans les groupes d’administration // ne rien modifier en production | La plupart des entreprises reposent sur Active Directory | Une fiche de labo avec comptes et groupes listés',
    ],
    [
      'Can administer and secure Windows systems alone: group policies applied, local admin rights removed, event logs read for a problem | Secure Windows systems with group policy | test a policy on a small group // remove unneeded admin rights // read event logs | Admin rights everywhere make attacks easy | Policies applied and admin rights reduced',
      'Sait administrer et sécuriser seul des systèmes Windows : stratégies de groupe appliquées, droits d’administration locaux retirés, journaux d’événements lus pour un problème | Sécuriser Windows par les stratégies de groupe | tester une stratégie sur un petit groupe // retirer les droits d’administration inutiles // lire les journaux d’événements | Des droits d’administration partout facilitent les attaques | Des stratégies appliquées et des droits d’administration réduits',
    ],
    [
      'Can secure an Active Directory in production: tiering model, attack paths found with BloodHound and closed, Kerberos abuse detected | Close attack paths in Active Directory | map attack paths // apply an admin tiering model // monitor Kerberos events | Attackers take the domain through paths no one mapped | Attack paths closed and checked again',
      'Sait sécuriser un Active Directory en production : modèle en tiers, chemins d’attaque trouvés avec BloodHound et fermés, abus de Kerberos détectés | Fermer les chemins d’attaque dans Active Directory | cartographier les chemins d’attaque // appliquer un modèle d’administration en tiers // surveiller les événements Kerberos | Les attaquants prennent le domaine par des chemins que personne n’a cartographiés | Des chemins d’attaque fermés et vérifiés à nouveau',
    ],
    [
      'Can handle compromised or complex Windows estates: domain recovered after compromise, multi-forest or hybrid identity secured | Recover a compromised Active Directory | plan recovery from a clean state // reset secrets in the right order // monitor for return | A compromised domain must be rebuilt with care | A domain recovered without reinfection',
      'Sait traiter des parcs Windows compromis ou complexes : domaine rétabli après compromission, multi-forêts ou identité hybride sécurisés | Rétablir un Active Directory compromis | planifier la reprise depuis un état sain // renouveler les secrets dans le bon ordre // surveiller un éventuel retour | Un domaine compromis doit être reconstruit avec soin | Un domaine rétabli sans réinfection',
    ],
    [
      'Can shape Windows security practice: research, tools or hardening guidance on Windows and Active Directory used widely | Share Windows security research | publish tools and findings // work with vendors on fixes // train administrators | Shared research protects many domains | Research or tools used by other teams',
      'Sait faire évoluer la pratique de sécurité Windows : travaux, outils ou guides de durcissement Windows et Active Directory largement utilisés | Partager des travaux de sécurité Windows | publier outils et résultats // travailler avec l’éditeur sur les correctifs // former des administrateurs | Des travaux partagés protègent de nombreux domaines | Des travaux ou outils utilisés par d’autres équipes',
    ],
  ],

  cryptography: [
    [
      'Can use common cryptographic tools with a guide: file hashed, file encrypted and decrypted, certificate read | Hash and encrypt a file with standard tools | use recommended algorithms // keep keys apart from data // check the result | Using tools correctly comes before choosing them | Lab results with algorithms noted',
      'Sait utiliser des outils cryptographiques courants avec un guide : fichier haché, fichier chiffré puis déchiffré, certificat lu | Hacher et chiffrer un fichier avec des outils standards | utiliser les algorithmes recommandés // garder les clés à part des données // vérifier le résultat | Bien utiliser les outils précède leur choix | Des résultats de labo avec les algorithmes notés',
    ],
    [
      'Can configure cryptography correctly for a common case: TLS set up with a good configuration, certificates managed, weak settings removed | Configure TLS correctly | follow a recognised configuration guide // test with a scanner // track certificate expiry | Most crypto failures are configuration errors | A service with a TLS configuration rated good',
      'Sait configurer correctement la cryptographie pour un cas courant : TLS mis en place avec une bonne configuration, certificats gérés, réglages faibles supprimés | Configurer TLS correctement | suivre un guide de configuration reconnu // tester avec un scanner // suivre l’expiration des certificats | La plupart des défaillances cryptographiques sont des erreurs de configuration | Un service dont la configuration TLS est bien notée',
    ],
    [
      'Can choose cryptography for real systems: algorithms, key management and protocols chosen for a design, misuse found in reviews | Choose cryptography for a system | use proven libraries, never home-made crypto // design key management first // review for misuse | Key management is where systems fail | A design review where crypto choices were accepted',
      'Sait choisir la cryptographie de systèmes réels : algorithmes, gestion des clés et protocoles choisis pour une conception, mauvais usages repérés en revue | Choisir la cryptographie d’un système | utiliser des bibliothèques éprouvées, jamais de crypto maison // concevoir d’abord la gestion des clés // relire pour repérer les mauvais usages | C’est la gestion des clés qui fait céder les systèmes | Une revue de conception où les choix cryptographiques ont été acceptés',
    ],
    [
      'Can handle advanced cryptography: PKI or HSM architectures designed, post-quantum migration planned, subtle protocol flaws found | Plan advanced crypto architecture | inventory all crypto in use // design for algorithm agility // test protocols for subtle flaws | Crypto must change over years without breaking systems | A PKI design or post-quantum plan adopted',
      'Sait traiter la cryptographie avancée : architectures d’IGC ou de HSM conçues, migration post-quantique planifiée, défauts subtils de protocole trouvés | Planifier une architecture cryptographique avancée | inventorier toute la crypto en usage // concevoir pour pouvoir changer d’algorithme // tester les protocoles pour leurs défauts subtils | La crypto doit évoluer sur des années sans casser les systèmes | Une conception d’IGC ou un plan post-quantique adopté',
    ],
    [
      'Can advance applied cryptography: research or audits of libraries published, contributions to standards or major libraries | Contribute to applied cryptography | audit and contribute to libraries // take part in standards work // explain crypto to engineers | Few people can do this well, so sharing matters | Published research or contributions to standards or libraries',
      'Sait faire progresser la cryptographie appliquée : travaux ou audits de bibliothèques publiés, contributions aux normes ou aux bibliothèques majeures | Contribuer à la cryptographie appliquée | auditer et contribuer aux bibliothèques // participer à la normalisation // expliquer la crypto aux ingénieurs | Peu savent bien le faire : partager compte | Des travaux publiés ou des contributions à des normes ou bibliothèques',
    ],
  ],

  recon: [
    [
      'Can run basic reconnaissance on a lab scope with a guide: hosts found, ports scanned, services listed | Map hosts and services in a lab | stay inside the scope // save every output // list services per host | You cannot test what you have not found | A list of hosts and services for a lab',
      'Sait mener une reconnaissance de base sur un périmètre de labo avec un guide : hôtes trouvés, ports scannés, services listés | Cartographier hôtes et services dans un labo | rester dans le périmètre // sauvegarder chaque sortie // lister les services par hôte | On ne teste pas ce qu’on n’a pas trouvé | Une liste d’hôtes et de services pour un labo',
    ],
    [
      'Can map the attack surface of an authorised scope alone: DNS, subdomains, exposed services and technologies found and sorted by interest | Map an attack surface | combine passive and active sources // note versions and technologies // rank targets by interest | Good recon decides where testing time goes | An attack surface map with ranked targets',
      'Sait cartographier seul la surface d’attaque d’un périmètre autorisé : DNS, sous-domaines, services exposés et technologies trouvés et triés par intérêt | Cartographier une surface d’attaque | combiner sources passives et actives // noter versions et technologies // classer les cibles par intérêt | Une bonne reconnaissance oriente le temps de test | Une carte de surface d’attaque avec cibles classées',
    ],
    [
      'Can run reconnaissance on real organisations: forgotten assets found, cloud and third parties included, results that change the client’s view of its exposure | Find forgotten assets of an organisation | look at certificates, DNS history and cloud // include subsidiaries and providers // confirm ownership before testing | Forgotten assets are the easiest way in | Unknown assets found and confirmed by the client',
      'Sait mener une reconnaissance sur des organisations réelles : actifs oubliés trouvés, cloud et tiers inclus, résultats qui changent la vision du client sur son exposition | Trouver les actifs oubliés d’une organisation | regarder certificats, historique DNS et cloud // inclure filiales et prestataires // confirmer la propriété avant de tester | Les actifs oubliés sont l’entrée la plus facile | Des actifs inconnus trouvés et confirmés par le client',
    ],
    [
      'Can run stealthy or large-scale reconnaissance: red team recon without triggering defences, continuous monitoring of exposure for large estates | Run stealthy or continuous reconnaissance | pace and spread requests // automate continuous discovery // report changes, not only snapshots | Exposure changes daily; recon must keep up | Continuous exposure monitoring or stealthy recon in a red team',
      'Sait mener une reconnaissance discrète ou à grande échelle : reconnaissance red team sans déclencher les défenses, surveillance continue de l’exposition de grands parcs | Mener une reconnaissance discrète ou continue | espacer et répartir les requêtes // automatiser la découverte continue // signaler les changements, pas seulement des instantanés | L’exposition change chaque jour : la reconnaissance doit suivre | Une surveillance continue de l’exposition ou une reconnaissance discrète en red team',
    ],
    [
      'Can shape reconnaissance practice: tools or techniques published and widely used, methods taught | Share reconnaissance tools and methods | publish tools // document techniques // teach testers | Better recon helps attackers and defenders see the same surface | Tools or techniques used by other testers',
      'Sait faire évoluer la pratique de reconnaissance : outils ou techniques publiés et largement utilisés, méthodes enseignées | Partager outils et méthodes de reconnaissance | publier des outils // documenter les techniques // former des testeurs | Une meilleure reconnaissance aide défenseurs et testeurs à voir la même surface | Des outils ou techniques utilisés par d’autres testeurs',
    ],
  ],

  'web-testing': [
    [
      'Can find a classic web flaw on a practice application with a guide: SQL injection or XSS shown with a proxy | Find a classic web flaw in a practice app | send requests through a proxy // change one parameter at a time // note the payload that worked | Most web attacks use a few classic flaws | A practice flaw found with request and response saved',
      'Sait trouver une faille web classique sur une application d’entraînement avec un guide : injection SQL ou XSS démontrée avec un proxy | Trouver une faille web classique sur une application d’entraînement | faire passer les requêtes par un proxy // changer un paramètre à la fois // noter la charge qui a fonctionné | La plupart des attaques web exploitent quelques failles classiques | Une faille trouvée avec requête et réponse sauvegardées',
    ],
    [
      'Can test a web application alone against the OWASP testing guide: authentication, access control, sessions and injections covered, findings reproducible | Test a web app with the OWASP guide | follow the guide’s categories // test access control with two accounts // write reproducible steps | Access control flaws are the most common and the most missed | A test report covering the guide’s categories',
      'Sait tester seul une application web selon le guide de test OWASP : authentification, contrôle d’accès, sessions et injections couverts, constats reproductibles | Tester une application web avec le guide OWASP | suivre les catégories du guide // tester le contrôle d’accès avec deux comptes // écrire des étapes reproductibles | Les défauts de contrôle d’accès sont les plus fréquents et les plus manqués | Un rapport de test couvrant les catégories du guide',
    ],
    [
      'Can test real web applications and APIs: business logic flaws found, chained issues shown, fixes explained to developers | Test business logic and APIs | understand what the app is for // abuse workflows, not only inputs // explain fixes to developers | Logic flaws escape scanners and hurt the business | Logic flaws found and fixed by developers',
      'Sait tester des applications web et API réelles : défauts de logique métier trouvés, enchaînements démontrés, correctifs expliqués aux développeurs | Tester la logique métier et les API | comprendre à quoi sert l’application // détourner les parcours, pas seulement les entrées // expliquer les correctifs aux développeurs | Les défauts de logique échappent aux scanners et nuisent au métier | Des défauts de logique trouvés et corrigés par les développeurs',
    ],
    [
      'Can find advanced web flaws: request smuggling, deserialisation or complex authentication flaws in hardened applications | Find advanced web flaws | study the frameworks in use // look for flaws between components // confirm safely | Hardened apps fall to flaws between components | Advanced flaws found in hardened applications',
      'Sait trouver des failles web avancées : désynchronisation de requêtes, désérialisation ou défauts d’authentification complexes dans des applications durcies | Trouver des failles web avancées | étudier les frameworks utilisés // chercher les défauts entre composants // confirmer sans risque | Les applications durcies cèdent aux défauts entre composants | Des failles avancées trouvées dans des applications durcies',
    ],
    [
      'Can advance web security testing: new techniques published, contributions to OWASP projects or tools, testers trained | Contribute to web security testing | publish new techniques // contribute to OWASP projects // teach testers | Web testing evolves with every new framework | Techniques or contributions used by other testers',
      'Sait faire progresser le test de sécurité web : nouvelles techniques publiées, contributions aux projets ou outils OWASP, testeurs formés | Contribuer au test de sécurité web | publier de nouvelles techniques // contribuer aux projets OWASP // former des testeurs | Le test web évolue avec chaque nouveau framework | Des techniques ou contributions utilisées par d’autres testeurs',
    ],
  ],

  exploitation: [
    [
      'Can gain access and escalate privileges on a lab machine with a guide: shell obtained, a known escalation path used | Escalate privileges on a lab machine | enumerate before exploiting // try the known paths in order // note each command | Access is only the start of an attack | A lab write-up from first shell to root',
      'Sait obtenir un accès et élever ses privilèges sur une machine de labo avec un guide : shell obtenu, un chemin d’élévation connu utilisé | Élever ses privilèges sur une machine de labo | énumérer avant d’exploiter // essayer les chemins connus dans l’ordre // noter chaque commande | L’accès n’est que le début d’une attaque | Un compte rendu de labo du premier shell à root',
    ],
    [
      'Can exploit and escalate alone on training ranges: misconfigurations and known flaws turned into admin access, steps reproducible | Exploit and escalate on a range | enumerate methodically // prefer stable techniques // keep reproducible notes | Methodical enumeration finds the path | Range machines rooted with reproducible notes',
      'Sait exploiter et élever seul ses privilèges sur des cyber ranges : mauvaises configurations et failles connues transformées en accès administrateur, étapes reproductibles | Exploiter et élever ses privilèges sur un cyber range | énumérer avec méthode // préférer les techniques stables // tenir des notes reproductibles | Une énumération méthodique trouve le chemin | Des machines du range compromises avec des notes reproductibles',
    ],
    [
      'Can move through real networks in authorised tests: lateral movement and escalation to the objective, production kept safe, path explained | Move laterally to an objective | reuse credentials carefully // avoid disruptive techniques // record the full path | Real attacks are paths, not single exploits | An attack path report reaching the agreed objective',
      'Sait progresser dans des réseaux réels lors de tests autorisés : déplacement latéral et élévation jusqu’à l’objectif, production préservée, chemin expliqué | Se déplacer latéralement jusqu’à un objectif | réutiliser les identifiants avec prudence // éviter les techniques perturbatrices // consigner tout le chemin | Les vraies attaques sont des chemins, pas des exploits isolés | Un rapport de chemin d’attaque atteignant l’objectif convenu',
    ],
    [
      'Can exploit hardened environments: defences evaded, custom techniques written, objectives reached unseen in red team work | Exploit hardened environments unseen | study the defences first // adapt or write techniques // measure what was detected | Hardened targets show what real attackers would face | Red team objectives reached with detection results',
      'Sait exploiter des environnements durcis : défenses contournées, techniques sur mesure écrites, objectifs atteints sans être vu en red team | Exploiter des environnements durcis sans être vu | étudier d’abord les défenses // adapter ou écrire des techniques // mesurer ce qui a été détecté | Les cibles durcies montrent ce qu’affronterait un vrai attaquant | Des objectifs red team atteints avec résultats de détection',
    ],
    [
      'Can advance offensive techniques: new escalation or movement techniques published, defences improved from them, others trained | Publish offensive techniques responsibly | share with defenders too // work with vendors // teach | New techniques push defences forward | Published techniques that led to new detections or fixes',
      'Sait faire progresser les techniques offensives : nouvelles techniques d’élévation ou de déplacement publiées, défenses améliorées grâce à elles, autres formés | Publier des techniques offensives de façon responsable | partager aussi avec les défenseurs // travailler avec les éditeurs // enseigner | Les techniques nouvelles font progresser les défenses | Des techniques publiées qui ont conduit à de nouvelles détections ou correctifs',
    ],
  ],

  osint: [
    [
      'Can search public sources with a guide to answer a simple question: company, domain or person facts found and sourced | Answer a question from public sources | note the source of each fact // stay within the law // check dates | Unsourced facts are rumours | A short answer with sources',
      'Sait chercher dans les sources publiques avec un guide pour répondre à une question simple : faits sur une entreprise, un domaine ou une personne trouvés et sourcés | Répondre à une question à partir de sources publiques | noter la source de chaque fait // rester dans la loi // vérifier les dates | Un fait non sourcé est une rumeur | Une courte réponse avec ses sources',
    ],
    [
      'Can run an OSINT investigation alone: several sources crossed, facts verified, privacy and legal limits kept, report written | Run an OSINT investigation | cross at least two sources per fact // keep a log of searches // respect privacy limits | Verification separates intelligence from noise | An investigation report with verified facts',
      'Sait mener seul une enquête OSINT : plusieurs sources croisées, faits vérifiés, limites légales et de vie privée respectées, rapport rédigé | Mener une enquête OSINT | croiser au moins deux sources par fait // tenir un journal des recherches // respecter les limites de vie privée | La vérification distingue le renseignement du bruit | Un rapport d’enquête avec des faits vérifiés',
    ],
    [
      'Can use OSINT for real needs: exposure of the organisation assessed, leaked data found, threat actors profiled, findings acted on | Assess an organisation’s public exposure | look for leaks, staff data and assets // rate what attackers could use // recommend actions | Attackers start with what is public | Exposure findings that led to actions',
      'Sait utiliser l’OSINT pour des besoins réels : exposition de l’organisation évaluée, données fuitées trouvées, acteurs de la menace profilés, constats suivis d’actions | Évaluer l’exposition publique d’une organisation | chercher fuites, données du personnel et actifs // évaluer ce qu’un attaquant pourrait exploiter // recommander des actions | Les attaquants commencent par ce qui est public | Des constats d’exposition qui ont conduit à des actions',
    ],
    [
      'Can run complex OSINT: deceptive or sparse sources handled, geolocation or image verification, results that hold under scrutiny | Verify hard OSINT cases | check images and metadata // look for deception // state confidence | Complex cases attract disinformation | Results confirmed by independent checks',
      'Sait mener une OSINT complexe : sources trompeuses ou rares traitées, géolocalisation ou vérification d’images, résultats qui tiennent à l’examen | Vérifier des cas OSINT difficiles | vérifier images et métadonnées // chercher la tromperie // indiquer la confiance | Les cas complexes attirent la désinformation | Des résultats confirmés par des vérifications indépendantes',
    ],
    [
      'Can shape OSINT practice: methods, tools or ethics guidance published, investigators trained | Share OSINT methods and ethics | publish methods with limits // build or maintain tools // train investigators | Shared methods make OSINT reliable and ethical | Methods or tools used by other investigators',
      'Sait faire évoluer la pratique OSINT : méthodes, outils ou guide éthique publiés, enquêteurs formés | Partager méthodes et éthique OSINT | publier les méthodes avec leurs limites // créer ou maintenir des outils // former des enquêteurs | Des méthodes partagées rendent l’OSINT fiable et éthique | Des méthodes ou outils utilisés par d’autres enquêteurs',
    ],
  ],

  'threat-intel': [
    [
      'Can summarise a threat report with a template: actor, targets, techniques and indicators listed | Summarise a threat report | separate facts and assessments // list indicators exactly // note the source | Intelligence must be clear to be used | A template summary of a report',
      'Sait synthétiser un rapport de menace avec un modèle : acteur, cibles, techniques et indicateurs listés | Synthétiser un rapport de menace | séparer faits et évaluations // lister exactement les indicateurs // noter la source | Le renseignement doit être clair pour servir | Une synthèse sur modèle d’un rapport',
    ],
    [
      'Can produce intelligence for the team: relevant threats chosen, indicators checked against logs, recommendations for defenders | Turn threat reports into actions | pick threats relevant to us // check indicators in our logs // give defenders actions | Intelligence matters when it changes defence | Briefs that led to detections or checks',
      'Sait produire du renseignement pour l’équipe : menaces pertinentes choisies, indicateurs vérifiés dans les journaux, recommandations aux défenseurs | Transformer les rapports de menace en actions | choisir les menaces qui nous concernent // vérifier les indicateurs dans nos journaux // donner des actions aux défenseurs | Le renseignement compte quand il change la défense | Des notes qui ont conduit à des détections ou vérifications',
    ],
    [
      'Can run the intelligence cycle for an organisation: needs collected, sources managed, analyses delivered to SOC, risk and leaders | Run the intelligence cycle | collect needs from consumers // manage sources by value // deliver to each audience | A cycle keeps intelligence tied to needs | Intelligence products used by SOC, risk and leaders',
      'Sait faire tourner le cycle du renseignement d’une organisation : besoins recueillis, sources gérées, analyses livrées au SOC, aux risques et à la direction | Faire tourner le cycle du renseignement | recueillir les besoins des destinataires // gérer les sources selon leur valeur // livrer à chaque public | Un cycle garde le renseignement relié aux besoins | Des produits de renseignement utilisés par le SOC, les risques et la direction',
    ],
    [
      'Can produce strategic and hard analyses: actor intent assessed, campaigns tracked over time, assessments that held | Produce strategic threat assessments | use structured analytic methods // state confidence // revisit past assessments | Leaders decide on assessments, so they must hold | Strategic assessments that proved right',
      'Sait produire des analyses stratégiques et difficiles : intentions des acteurs évaluées, campagnes suivies dans la durée, évaluations qui ont tenu | Produire des évaluations stratégiques de la menace | utiliser des méthodes d’analyse structurées // indiquer la confiance // revoir les évaluations passées | La direction décide sur des évaluations : elles doivent tenir | Des évaluations stratégiques qui se sont vérifiées',
    ],
    [
      'Can shape the intelligence community: sharing groups led, research published, analysts trained | Lead intelligence sharing and research | lead trusted sharing groups // publish research // mentor analysts | Defenders are stronger when they share | Groups or research others rely on',
      'Sait faire évoluer la communauté du renseignement : groupes de partage animés, travaux publiés, analystes formés | Animer le partage et la recherche en renseignement | animer des groupes de partage de confiance // publier des travaux // accompagner des analystes | Les défenseurs sont plus forts quand ils partagent | Des groupes ou travaux sur lesquels d’autres s’appuient',
    ],
  ],

  'log-analysis': [
    [
      'Can search logs for an event with a guide and triage a simple alert: query run, result read, alert closed or escalated | Triage a simple alert from logs | read the whole alert // search around the time and host // write why you decided | Triage is the first line of detection | Triaged alerts with notes',
      'Sait chercher un événement dans les journaux avec un guide et trier une alerte simple : requête lancée, résultat lu, alerte close ou escaladée | Trier une alerte simple à partir des journaux | lire toute l’alerte // chercher autour de l’heure et de l’hôte // écrire pourquoi on a décidé | Le tri est la première ligne de la détection | Des alertes triées avec des notes',
    ],
    [
      'Can write and tune detections alone: a rule for a known technique written, tested on real data, false positives reduced | Write and tune a detection rule | base it on a technique // test on real data // tune until noise is low | Noisy rules get ignored | A rule in production with low false positives',
      'Sait écrire et régler seul des détections : règle pour une technique connue écrite, testée sur des données réelles, faux positifs réduits | Écrire et régler une règle de détection | la fonder sur une technique // la tester sur des données réelles // régler jusqu’à un bruit faible | Les règles bruyantes sont ignorées | Une règle en production avec peu de faux positifs',
    ],
    [
      'Can run detection for an organisation: coverage mapped to ATT&CK, detections maintained as code, alerts handled within targets | Run detection engineering | map coverage to techniques // manage rules as code // track alert handling times | Coverage you cannot measure you cannot improve | Coverage map and rules managed as code',
      'Sait piloter la détection d’une organisation : couverture reliée à ATT&CK, détections maintenues sous forme de code, alertes traitées dans les délais | Piloter l’ingénierie de détection | relier la couverture aux techniques // gérer les règles sous forme de code // suivre les délais de traitement | On n’améliore pas une couverture qu’on ne mesure pas | Une carte de couverture et des règles gérées par le code',
    ],
    [
      'Can detect advanced attackers: hunts on large data, behaviour-based detections, stealthy activity found that rules missed | Hunt and detect advanced attackers | start from hypotheses // use behaviour, not only indicators // turn finds into rules | Advanced attackers avoid known indicators | Hunts that found activity and new rules from them',
      'Sait détecter des attaquants avancés : chasses sur de grands volumes, détections comportementales, activité discrète trouvée que les règles manquaient | Chasser et détecter des attaquants avancés | partir d’hypothèses // s’appuyer sur le comportement, pas seulement les indicateurs // transformer les trouvailles en règles | Les attaquants avancés évitent les indicateurs connus | Des chasses fructueuses et de nouvelles règles qui en sont issues',
    ],
    [
      'Can shape detection practice: rules published in open formats, detection methods taught, adopted by other teams | Share detections with the community | publish in open formats // document tests and noise // teach engineers | Shared detections protect many | Rules or methods adopted by others',
      'Sait faire évoluer la pratique de détection : règles publiées dans des formats ouverts, méthodes de détection enseignées, reprises par d’autres équipes | Partager des détections avec la communauté | publier dans des formats ouverts // documenter tests et bruit // former des ingénieurs | Des détections partagées protègent beaucoup d’organisations | Des règles ou méthodes reprises par d’autres',
    ],
  ],

  'incident-handling': [
    [
      'Can follow the incident procedure on a simple case: incident logged, first actions taken, escalated as written | Follow the incident procedure | log it at once // take the listed first actions // escalate as written | Good first steps limit damage | A ticket with first actions and escalation',
      'Sait suivre la procédure d’incident sur un cas simple : incident enregistré, premières actions prises, escalade comme prévu | Suivre la procédure d’incident | l’enregistrer tout de suite // prendre les premières actions prévues // escalader comme écrit | De bonnes premières étapes limitent les dégâts | Un ticket avec premières actions et escalade',
    ],
    [
      'Can handle common incidents alone: contained, cleaned, recovered and reported, lessons noted | Handle a common incident end to end | contain first // remove the cause // recover and report | Most incidents are common, handled well or badly | Incidents closed with short reports',
      'Sait traiter seul les incidents courants : confinés, nettoyés, rétablis et rapportés, enseignements notés | Traiter un incident courant de bout en bout | confiner d’abord // supprimer la cause // rétablir et rendre compte | La plupart des incidents sont courants, bien ou mal traités | Des incidents clos avec de courts rapports',
    ],
    [
      'Can lead the response to serious incidents: team and business coordinated, legal deadlines met, recovery done, lessons turned into changes | Lead a serious incident | set roles and update rhythm // decide with the business // turn lessons into changes | Serious incidents need one clear lead | A serious incident led to recovery with changes made',
      'Sait diriger la réponse aux incidents graves : équipe et métier coordonnés, délais légaux tenus, reprise faite, enseignements transformés en changements | Diriger un incident grave | fixer rôles et rythme de points // décider avec le métier // transformer les enseignements en changements | Un incident grave a besoin d’un pilote clair | Un incident grave mené jusqu’à la reprise avec changements réalisés',
    ],
    [
      'Can handle major crises: crisis cell supported, authorities and providers coordinated, business restored under pressure | Handle the technical side of a crisis | work with the crisis cell // rebuild from trusted bases // keep a decision log | Crises are won by preparation and calm | A major crisis with business restored',
      'Sait faire face aux crises majeures : cellule de crise appuyée, autorités et prestataires coordonnés, activité rétablie sous pression | Tenir le volet technique d’une crise | travailler avec la cellule de crise // reconstruire depuis des bases de confiance // tenir un journal des décisions | Une crise se gagne par la préparation et le calme | Une crise majeure avec activité rétablie',
    ],
    [
      'Can shape incident response: playbooks shared, lessons published, responders trained, active in CSIRT networks | Share incident response practice | share playbooks // publish lessons // train responders | Responders learn from each other’s incidents | Playbooks or lessons adopted by others',
      'Sait faire évoluer la réponse aux incidents : playbooks partagés, enseignements publiés, intervenants formés, actif dans les réseaux de CSIRT | Partager la pratique de réponse aux incidents | partager des playbooks // publier des enseignements // former des intervenants | Les intervenants apprennent des incidents des autres | Des playbooks ou enseignements repris par d’autres',
    ],
  ],

  forensics: [
    [
      'Can acquire and hash evidence with a procedure: disk or memory image taken in a lab, hashes and custody recorded | Acquire evidence with integrity | hash before and after // use write protection // fill the custody form | Evidence without integrity is worth little | A verified image with custody form',
      'Sait acquérir et hacher des preuves avec une procédure : image disque ou mémoire prise en labo, empreintes et traçabilité consignées | Acquérir des preuves avec intégrité | calculer l’empreinte avant et après // utiliser une protection en écriture // remplir la fiche de traçabilité | Une preuve sans intégrité vaut peu | Une image vérifiée avec sa fiche de traçabilité',
    ],
    [
      'Can analyse a disk or memory image alone on a common case: timeline built, artefacts found, findings written | Analyse an image for a common case | build a timeline // look at known artefacts // separate facts and interpretation | Artefacts tell what happened, when read in order | An analysis report on a common case',
      'Sait analyser seul une image disque ou mémoire sur un cas courant : chronologie construite, artefacts trouvés, constats rédigés | Analyser une image sur un cas courant | construire une chronologie // examiner les artefacts connus // séparer faits et interprétation | Les artefacts racontent ce qui s’est passé, lus dans l’ordre | Un rapport d’analyse sur un cas courant',
    ],
    [
      'Can investigate real cases end to end: disk, memory and network combined, attacker actions reconstructed, report that stands review | Investigate a case across sources | combine disk, memory and network // reconstruct actions in order // write for non-specialists | Cases are solved by combining sources | A case report accepted after review',
      'Sait mener des enquêtes réelles de bout en bout : disque, mémoire et réseau combinés, actions de l’attaquant reconstituées, rapport qui tient en revue | Enquêter en combinant les sources | combiner disque, mémoire et réseau // reconstituer les actions dans l’ordre // écrire pour des non-spécialistes | Les affaires se résolvent en croisant les sources | Un rapport d’affaire accepté après revue',
    ],
    [
      'Can handle difficult forensics: anti-forensics, encrypted or cloud evidence, findings defended as expert | Handle difficult forensic cases | spot anti-forensic traces // adapt to cloud and encrypted sources // defend findings as expert | Hard cases go to court or regulators | Findings defended as expert or upheld',
      'Sait traiter des cas forensiques difficiles : anti-forensique, preuves chiffrées ou cloud, constats défendus en tant qu’expert | Traiter des cas forensiques difficiles | repérer les traces d’anti-forensique // s’adapter aux sources cloud et chiffrées // défendre les constats en expert | Les cas difficiles vont devant les tribunaux ou les régulateurs | Des constats défendus en expert ou retenus',
    ],
    [
      'Can advance forensics: new artefacts or tools published, methods adopted by labs, investigators trained | Advance forensic methods | research new artefacts // publish and validate tools // train investigators | New systems need new forensic knowledge | Artefact research or tools used by other labs',
      'Sait faire progresser la forensique : nouveaux artefacts ou outils publiés, méthodes adoptées par des laboratoires, enquêteurs formés | Faire progresser les méthodes forensiques | rechercher de nouveaux artefacts // publier et valider des outils // former des enquêteurs | Les nouveaux systèmes demandent de nouvelles connaissances forensiques | Des travaux sur les artefacts ou des outils utilisés par d’autres laboratoires',
    ],
  ],

  'cloud-security': [
    [
      'Can review the security settings of a cloud account with a checklist: public buckets, MFA and open ports checked in a lab | Check a cloud account against a checklist | use the provider’s security tools // check identity first // note each misconfiguration | Most cloud breaches come from misconfiguration | A checklist with misconfigurations found',
      'Sait vérifier les réglages de sécurité d’un compte cloud avec une liste : stockages publics, MFA et ports ouverts vérifiés en labo | Vérifier un compte cloud avec une liste de contrôle | utiliser les outils de sécurité du fournisseur // vérifier d’abord l’identité // noter chaque mauvaise configuration | La plupart des incidents cloud viennent de mauvaises configurations | Une liste de contrôle avec mauvaises configurations trouvées',
    ],
    [
      'Can secure a cloud workload alone: least-privilege roles, network rules, encryption and logging set up and checked | Secure a cloud workload | grant least privilege // enable logging everywhere // encrypt data by default | Cloud identities are the new perimeter | A workload passing a cloud security check',
      'Sait sécuriser seul une charge de travail cloud : rôles au moindre privilège, règles réseau, chiffrement et journalisation mis en place et vérifiés | Sécuriser une charge de travail cloud | accorder le moindre privilège // activer la journalisation partout // chiffrer les données par défaut | Les identités cloud sont le nouveau périmètre | Une charge de travail qui passe un contrôle de sécurité cloud',
    ],
    [
      'Can secure cloud estates: guardrails as code, posture monitored across accounts, incidents in the cloud handled | Run cloud security at scale | set guardrails as code // monitor posture across accounts // prepare cloud incident playbooks | Many accounts drift without guardrails | Guardrails in place and posture monitored',
      'Sait sécuriser des parcs cloud : garde-fous sous forme de code, posture surveillée sur tous les comptes, incidents cloud traités | Piloter la sécurité cloud à grande échelle | poser des garde-fous sous forme de code // surveiller la posture sur tous les comptes // préparer des playbooks d’incident cloud | De nombreux comptes dérivent sans garde-fous | Des garde-fous en place et une posture surveillée',
    ],
    [
      'Can handle complex cloud security: multi-cloud or Kubernetes platforms secured, identity attack paths closed, cloud intrusions investigated | Secure complex cloud platforms | map identity attack paths // secure container platforms // investigate with cloud logs | Complex platforms create paths no one sees | Attack paths closed or cloud intrusions resolved',
      'Sait traiter la sécurité cloud complexe : plateformes multi-cloud ou Kubernetes sécurisées, chemins d’attaque par l’identité fermés, intrusions cloud investiguées | Sécuriser des plateformes cloud complexes | cartographier les chemins d’attaque par l’identité // sécuriser les plateformes de conteneurs // investiguer avec les journaux cloud | Les plateformes complexes créent des chemins que personne ne voit | Des chemins d’attaque fermés ou des intrusions cloud résolues',
    ],
    [
      'Can shape cloud security practice: benchmarks, tools or research published, providers improving from feedback | Contribute to cloud security practice | contribute to benchmarks // publish research // report issues to providers | Shared practice keeps up with fast-moving clouds | Contributions used by others or fixed by providers',
      'Sait faire évoluer la pratique de sécurité cloud : référentiels, outils ou travaux publiés, fournisseurs qui progressent grâce aux retours | Contribuer à la pratique de sécurité cloud | contribuer aux référentiels // publier des travaux // signaler les problèmes aux fournisseurs | Une pratique partagée suit le rythme rapide du cloud | Des contributions utilisées par d’autres ou corrigées par les fournisseurs',
    ],
  ],

  'secure-coding': [
    [
      'Can fix a known flaw in a small program with a guide: injection or unsafe input fixed, test added | Fix a known flaw in code | find where input enters // use the safe API // add a test for the flaw | Fixing flaws teaches how they arise | A fixed flaw with its test',
      'Sait corriger une faille connue dans un petit programme avec un guide : injection ou entrée non sûre corrigée, test ajouté | Corriger une faille connue dans du code | trouver où l’entrée arrive // utiliser l’API sûre // ajouter un test pour la faille | Corriger des failles apprend comment elles naissent | Une faille corrigée avec son test',
    ],
    [
      'Can write code that resists common attacks alone: inputs validated, secrets kept out of code, dependencies checked, reviews passed | Write code that resists common attacks | validate inputs and encode outputs // keep secrets out of code // check dependencies | Secure habits prevent most flaws | Code passing review and automated checks',
      'Sait écrire seul du code qui résiste aux attaques courantes : entrées validées, secrets hors du code, dépendances vérifiées, revues passées | Écrire du code qui résiste aux attaques courantes | valider les entrées et encoder les sorties // garder les secrets hors du code // vérifier les dépendances | De bonnes habitudes évitent la plupart des failles | Du code qui passe la revue et les contrôles automatiques',
    ],
    [
      'Can build security into a team’s development: threat modelling, security tests in CI, reviews and fixes on time | Build security into the development cycle | add security tests to CI // review risky changes // track fixes to closure | Security late in the cycle costs more | A pipeline with security checks and fixes tracked',
      'Sait intégrer la sécurité au développement d’une équipe : modélisation des menaces, tests de sécurité en intégration continue, revues et correctifs dans les délais | Intégrer la sécurité au cycle de développement | ajouter des tests de sécurité à l’intégration continue // relire les changements à risque // suivre les correctifs jusqu’à clôture | La sécurité en fin de cycle coûte plus cher | Une chaîne avec contrôles de sécurité et correctifs suivis',
    ],
    [
      'Can secure complex software: subtle flaws prevented by design, secure frameworks or libraries built, teams coached | Design secure building blocks | make the safe way the easy way // build secure libraries // coach developers | Good building blocks prevent flaws everywhere | Secure libraries or frameworks used by teams',
      'Sait sécuriser des logiciels complexes : défauts subtils évités dès la conception, frameworks ou bibliothèques sûrs construits, équipes accompagnées | Concevoir des briques sûres | rendre la voie sûre la plus facile // construire des bibliothèques sûres // accompagner les développeurs | De bonnes briques évitent des failles partout | Des bibliothèques ou frameworks sûrs utilisés par les équipes',
    ],
    [
      'Can shape secure development practice: guidance, tools or standards published, contributions to OWASP or language ecosystems | Shape secure development practice | contribute to OWASP or ecosystems // publish guidance // teach developers | Practice spreads through developers | Guidance or tools adopted by other teams',
      'Sait faire évoluer la pratique de développement sécurisé : guides, outils ou standards publiés, contributions à OWASP ou aux écosystèmes de langages | Faire évoluer la pratique de développement sécurisé | contribuer à OWASP ou aux écosystèmes // publier des guides // former des développeurs | La pratique se diffuse par les développeurs | Des guides ou outils adoptés par d’autres équipes',
    ],
  ],

  'threat-modelling': [
    [
      'Can take part in a threat modelling session: data flow drawn with help, threats listed with STRIDE | List threats on a simple diagram | draw flows and trust boundaries // go through STRIDE per element // note each threat | Naming threats is the first step to handling them | A diagram with listed threats',
      'Sait participer à une séance de modélisation des menaces : flux de données dessinés avec aide, menaces listées avec STRIDE | Lister les menaces sur un schéma simple | dessiner flux et frontières de confiance // passer STRIDE sur chaque élément // noter chaque menace | Nommer les menaces est le premier pas pour les traiter | Un schéma avec les menaces listées',
    ],
    [
      'Can model threats for a feature alone: what can go wrong, what we do about it, and whether we did a good job answered | Model threats for a feature | ask the four key questions // decide a response per threat // check after the build | A small model on every feature beats a big one never done | A feature threat model with decisions recorded',
      'Sait modéliser seul les menaces d’une fonctionnalité : ce qui peut mal tourner, ce qu’on y fait et si c’est bien fait, tranchés | Modéliser les menaces d’une fonctionnalité | poser les quatre questions clés // décider une réponse par menace // vérifier après réalisation | Un petit modèle sur chaque fonctionnalité vaut mieux qu’un grand jamais fait | Un modèle de menace de fonctionnalité avec décisions consignées',
    ],
    [
      'Can lead threat modelling for systems: sessions run with teams, models kept current, findings tracked to fixes | Lead threat modelling with teams | run short sessions with builders // keep models in the repository // track findings to fixes | Models help only when teams own them | Team-owned models with findings fixed',
      'Sait conduire la modélisation des menaces de systèmes : séances animées avec les équipes, modèles tenus à jour, constats suivis jusqu’aux correctifs | Conduire la modélisation des menaces avec les équipes | animer des séances courtes avec ceux qui construisent // garder les modèles dans le dépôt // suivre les constats jusqu’aux correctifs | Les modèles n’aident que si les équipes se les approprient | Des modèles portés par les équipes avec constats corrigés',
    ],
    [
      'Can model complex or novel systems: AI, distributed or industrial systems modelled, non-obvious threats found | Model novel systems | combine methods as needed // involve domain experts // validate with tests | New systems bring threats no list contains | Non-obvious threats found and addressed',
      'Sait modéliser des systèmes complexes ou nouveaux : systèmes d’IA, distribués ou industriels modélisés, menaces non évidentes trouvées | Modéliser des systèmes nouveaux | combiner les méthodes selon le besoin // associer des experts du domaine // valider par des tests | Les nouveaux systèmes apportent des menaces absentes des listes | Des menaces non évidentes trouvées et traitées',
    ],
    [
      'Can shape threat modelling practice: methods, libraries or tools published, practitioners trained across organisations | Share threat modelling methods | publish libraries and examples // teach facilitators // improve methods from use | Threat modelling scales through facilitators | Methods or libraries used by other teams',
      'Sait faire évoluer la pratique de modélisation des menaces : méthodes, bibliothèques ou outils publiés, praticiens formés dans plusieurs organisations | Partager des méthodes de modélisation des menaces | publier bibliothèques et exemples // former des animateurs // améliorer les méthodes à l’usage | La modélisation se démultiplie par les animateurs | Des méthodes ou bibliothèques utilisées par d’autres équipes',
    ],
  ],

  architecture: [
    [
      'Can read an architecture diagram and point out the security controls with help: firewalls, authentication and encryption placed | Find controls on an architecture diagram | follow each flow // mark each control // note flows with no control | Seeing controls in context comes before designing them | An annotated diagram',
      'Sait lire un schéma d’architecture et y repérer les mesures de sécurité, accompagné : pare-feu, authentification et chiffrement placés | Repérer les mesures sur un schéma d’architecture | suivre chaque flux // marquer chaque mesure // noter les flux sans mesure | Voir les mesures en contexte précède leur conception | Un schéma annoté',
    ],
    [
      'Can design the security of a small system alone: segmentation, identity and data protection chosen and justified | Design security for a small system | start from risks // apply layered controls // justify each choice | Layered controls survive single failures | A small design reviewed and accepted',
      'Sait concevoir seul la sécurité d’un petit système : segmentation, identité et protection des données choisies et justifiées | Concevoir la sécurité d’un petit système | partir des risques // appliquer des mesures en couches // justifier chaque choix | Des mesures en couches survivent à une défaillance isolée | Une petite conception relue et acceptée',
    ],
    [
      'Can design security architectures for business systems: zero trust principles applied, controls measurable, built as designed | Design a measurable security architecture | apply zero trust where it pays // make controls measurable // check the build | Unmeasured controls decay unnoticed | An architecture built as designed with measured controls',
      'Sait concevoir des architectures de sécurité pour des systèmes métier : principes zero trust appliqués, mesures mesurables, réalisées comme conçues | Concevoir une architecture de sécurité mesurable | appliquer le zero trust là où il paie // rendre les mesures mesurables // vérifier la réalisation | Des mesures non mesurées se dégradent sans qu’on le voie | Une architecture réalisée comme conçue avec des mesures suivies',
    ],
    [
      'Can design architectures for complex or critical estates: resilience under attack, trade-offs with cost and performance, validated by simulation | Design critical architectures | plan for compromise of any part // balance cost and performance // validate with attack simulation | Critical systems must stay safe when parts fail | A critical architecture validated by simulation',
      'Sait concevoir des architectures pour des parcs complexes ou critiques : résilience face aux attaques, arbitrages coût et performance, validées par simulation | Concevoir des architectures critiques | prévoir la compromission de toute partie // équilibrer coût et performance // valider par simulation d’attaque | Les systèmes critiques doivent rester sûrs quand une partie cède | Une architecture critique validée par simulation',
    ],
    [
      'Can set architecture practice: reference architectures and patterns adopted across the organisation or the sector, architects coached | Publish reference architectures | turn lessons into patterns // publish references // coach architects | Patterns spread good design faster than reviews | Reference architectures adopted by others',
      'Sait fixer la pratique d’architecture : architectures et modèles de référence adoptés dans l’organisation ou le secteur, architectes accompagnés | Publier des architectures de référence | transformer les enseignements en modèles // publier des références // accompagner des architectes | Les modèles diffusent la bonne conception plus vite que les revues | Des architectures de référence adoptées par d’autres',
    ],
  ],

  'risk-management': [
    [
      'Can fill a risk sheet with help: asset, threat, impact and likelihood noted with the method’s scales | Fill a risk sheet | use the method’s scales // describe a concrete scenario // ask the owner about impact | Shared scales make risks comparable | A risk sheet reviewed by the risk manager',
      'Sait remplir une fiche de risque, accompagné : bien, menace, impact et vraisemblance notés avec les échelles de la méthode | Remplir une fiche de risque | utiliser les échelles de la méthode // décrire un scénario concret // demander l’impact au propriétaire | Des échelles partagées rendent les risques comparables | Une fiche de risque relue par le gestionnaire de risques',
    ],
    [
      'Can run a risk assessment for a system with a method such as EBIOS RM or ISO 27005: workshops, rated risks, treatment plan | Run a risk assessment for a system | follow the method // involve business owners // propose treatment | A method makes assessments defensible | A risk assessment with treatment plan accepted',
      'Sait mener une appréciation des risques pour un système avec une méthode comme EBIOS RM ou l’ISO 27005 : ateliers, risques cotés, plan de traitement | Mener une appréciation des risques pour un système | suivre la méthode // associer les responsables métier // proposer un traitement | Une méthode rend les appréciations défendables | Une appréciation des risques avec plan de traitement accepté',
    ],
    [
      'Can run risk management for an organisation: one register, risk owners active, risks reported and decided on regularly | Run organisation-wide risk management | keep one register // make owners decide // report on a rhythm | Risk management works when decisions follow | A register with owners and regular decisions',
      'Sait piloter la gestion des risques d’une organisation : un registre unique, propriétaires de risques actifs, risques présentés et tranchés régulièrement | Piloter la gestion des risques de l’organisation | tenir un registre unique // faire décider les propriétaires // présenter à un rythme fixe | La gestion des risques marche quand des décisions suivent | Un registre avec propriétaires et décisions régulières',
    ],
    [
      'Can manage risk in complex settings: quantified risk for boards, group or supply chain risk, decisions that held | Quantify risk for leaders | quantify in ranges // test assumptions // compare options in money | Boards compare cyber with other risks | Quantified analyses used in board decisions',
      'Sait gérer le risque dans des contextes complexes : risque chiffré pour les conseils, risque de groupe ou de chaîne d’approvisionnement, décisions qui ont tenu | Chiffrer le risque pour les dirigeants | chiffrer en fourchettes // éprouver les hypothèses // comparer les options en argent | Les conseils comparent le cyber aux autres risques | Des analyses chiffrées utilisées dans les décisions du conseil',
    ],
    [
      'Can shape risk practice: methods or guidance adopted by a sector, contributions to risk standards, risk managers trained | Shape risk management methods | contribute to methods and standards // publish guidance // train risk managers | Better methods help every organisation decide | Methods or guidance adopted by others',
      'Sait faire évoluer la pratique du risque : méthodes ou guides adoptés par un secteur, contributions aux normes de risque, gestionnaires de risques formés | Faire évoluer les méthodes de gestion des risques | contribuer aux méthodes et aux normes // publier des guides // former des gestionnaires de risques | De meilleures méthodes aident chaque organisation à décider | Des méthodes ou guides adoptés par d’autres',
    ],
  ],

  audit: [
    [
      'Can test a control from an audit programme with help: sample taken, test done, working paper filled | Test one control as written | follow the programme // keep the evidence // fill the working paper | Audits rest on each test done well | A working paper reviewed by the lead',
      'Sait tester une mesure d’un programme d’audit, accompagné : échantillon prélevé, test réalisé, feuille de travail remplie | Tester une mesure comme écrit | suivre le programme // conserver la preuve // remplir la feuille de travail | Un audit repose sur chaque test bien fait | Une feuille de travail relue par le responsable',
    ],
    [
      'Can audit an area alone against a reference: plan, interviews, tests and findings with criteria and cause | Audit one area against a reference | prepare from the reference // test, don’t just ask // write findings with cause | Findings with causes lead to real fixes | Findings accepted by the auditee',
      'Sait auditer seul un domaine au regard d’un référentiel : plan, entretiens, tests et constats avec critère et cause | Auditer un domaine au regard d’un référentiel | préparer à partir du référentiel // tester, pas seulement demander // rédiger les constats avec leur cause | Un constat avec sa cause mène à un vrai correctif | Des constats acceptés par l’audité',
    ],
    [
      'Can lead a full audit: team led, closing meeting held, report issued and followed up | Lead an audit engagement | plan with the auditee // lead the team // follow up actions | The lead answers for the whole audit | An audit completed with report and follow-up',
      'Sait conduire un audit complet : équipe dirigée, réunion de clôture tenue, rapport remis et suivi | Conduire une mission d’audit | planifier avec l’audité // diriger l’équipe // suivre les actions | Le responsable répond de tout l’audit | Un audit mené avec rapport et suivi',
    ],
    [
      'Can audit complex or contested scopes: multi-site or multi-framework audits, contested findings upheld, independence kept | Audit complex or contested scopes | combine frameworks without gaps // defend findings with facts // keep independence | Contested findings test an auditor’s method | Contested findings upheld after review',
      'Sait auditer des périmètres complexes ou contestés : audits multi-sites ou multi-référentiels, constats contestés maintenus, indépendance préservée | Auditer des périmètres complexes ou contestés | combiner les référentiels sans trou // défendre les constats par les faits // garder son indépendance | Les constats contestés éprouvent la méthode de l’auditeur | Des constats contestés maintenus après revue',
    ],
    [
      'Can shape audit practice: methods or programmes adopted by audit teams, auditors trained, standards contributed to | Shape audit methods | share programmes // train auditors // contribute to standards | Audit quality grows through those who teach | Methods adopted by audit teams',
      'Sait faire évoluer la pratique d’audit : méthodes ou programmes adoptés par des équipes d’audit, auditeurs formés, contributions aux normes | Faire évoluer les méthodes d’audit | partager des programmes // former des auditeurs // contribuer aux normes | La qualité d’audit progresse par ceux qui enseignent | Des méthodes adoptées par des équipes d’audit',
    ],
  ],

  compliance: [
    [
      'Can find which rules apply to a case with a checklist: GDPR, NIS 2 or sector rules named, articles quoted | List the rules that apply to a case | start from data and sector // quote the article // check it is in force | You cannot comply with a rule you have not identified | A filled checklist with sources',
      'Sait repérer les règles applicables à un cas avec une liste de contrôle : RGPD, NIS 2 ou règles sectorielles nommés, articles cités | Lister les règles applicables à un cas | partir des données et du secteur // citer l’article // vérifier qu’il est en vigueur | On ne se conforme pas à une règle qu’on n’a pas identifiée | Une liste de contrôle remplie avec ses sources',
    ],
    [
      'Can turn a rule into practice for a process: requirements mapped to measures, owners and deadlines | Map a rule to the measures of a process | one requirement per line // an owner per measure // keep the link to the article | Obligations without measures stay on paper | A requirement-to-measure table',
      'Sait traduire une règle en pratique pour un processus : exigences reliées à des mesures, responsables et échéances | Relier une règle aux mesures d’un processus | une exigence par ligne // un responsable par mesure // garder le lien vers l’article | Une obligation sans mesure reste sur le papier | Un tableau exigences-mesures',
    ],
    [
      'Can run compliance for an organisation: gaps measured, plan agreed, evidence ready for inspections | Run organisation-wide compliance | agree scope with management // keep evidence per measure // rank gaps by legal risk | Inspections ask for proof | A compliance report with evidence file',
      'Sait piloter la conformité d’une organisation : écarts mesurés, plan convenu, preuves prêtes pour les contrôles | Piloter la conformité de l’organisation | convenir du périmètre avec la direction // garder une preuve par mesure // classer les écarts par risque juridique | Les contrôles demandent des preuves | Un rapport de conformité avec dossier de preuves',
    ],
    [
      'Can handle new or overlapping regimes: several texts reconciled, positions argued with counsel or regulators | Reconcile overlapping regimes | compare texts clause by clause // record reasoning // involve counsel early | Real cases mix regimes and grey zones | Positions accepted by counsel or a regulator',
      'Sait traiter des régimes nouveaux ou qui se recoupent : plusieurs textes conciliés, positions argumentées avec les juristes ou les régulateurs | Concilier des régimes qui se recoupent | comparer les textes clause par clause // consigner le raisonnement // associer tôt les juristes | Les cas réels mêlent les régimes et les zones grises | Des positions acceptées par les juristes ou un régulateur',
    ],
    [
      'Can shape how a sector applies the rules: guidance written, consultations answered, methods reused by others | Shape how rules are applied | write guidance for practitioners // answer consultations // share cases | Good guidance spares many the same mistakes | Guidance or responses cited by others',
      'Sait orienter l’application des règles dans un secteur : guides rédigés, consultations traitées, méthodes reprises par d’autres | Orienter l’application des règles | écrire des guides pour les praticiens // répondre aux consultations // partager des cas | Un bon guide évite à beaucoup la même erreur | Des guides ou contributions cités par d’autres',
    ],
  ],

  leadership: [
    [
      'Can lead a small security task with others: goal explained, tasks shared, progress reported | Lead a small team task | explain the goal // share tasks clearly // report progress | Leadership starts with small, clear tasks | A task delivered by a small group',
      'Sait mener une petite tâche de sécurité avec d’autres : objectif expliqué, tâches réparties, avancement remonté | Mener une petite tâche d’équipe | expliquer l’objectif // répartir clairement les tâches // rendre compte de l’avancement | Le leadership commence par de petites tâches claires | Une tâche livrée par un petit groupe',
    ],
    [
      'Can lead a security project: plan, budget and team managed, stakeholders informed, project delivered | Lead a security project | plan milestones // manage budget and risks // keep stakeholders informed | Projects build trust in the security team | A project delivered on time and budget',
      'Sait conduire un projet de sécurité : plan, budget et équipe gérés, parties prenantes informées, projet livré | Conduire un projet de sécurité | planifier les jalons // gérer budget et risques // tenir les parties prenantes informées | Les projets construisent la confiance dans l’équipe sécurité | Un projet livré dans les délais et le budget',
    ],
    [
      'Can lead a security programme: strategy, budget and priorities set, team developed, results reported to leadership | Lead a security programme | set priorities from risks // develop the team // report results | A programme lives through its people and priorities | A programme with yearly results reported',
      'Sait diriger un programme de sécurité : stratégie, budget et priorités fixés, équipe développée, résultats remontés à la direction | Diriger un programme de sécurité | fixer les priorités à partir des risques // développer l’équipe // rendre compte des résultats | Un programme vit par ses personnes et ses priorités | Un programme avec résultats annuels présentés',
    ],
    [
      'Can lead through change and crisis: transformation or crisis led, support kept from the board and the business | Lead security through change | build allies in the business // adapt without losing direction // stay calm in crisis | Leaders are tested when things change | Programme kept on track through change or crisis',
      'Sait diriger à travers le changement et la crise : transformation ou crise menée, soutien du conseil et des métiers maintenu | Diriger la sécurité à travers le changement | se faire des alliés dans les métiers // adapter sans perdre le cap // rester calme en crise | Les dirigeants sont éprouvés quand tout change | Un programme maintenu à travers un changement ou une crise',
    ],
    [
      'Can shape security leadership beyond the organisation: peers advised, future leaders developed, sector strategy influenced | Develop security leaders | mentor future leaders // share experience openly // contribute to sector strategy | Leadership spreads through people | Leaders developed or sector strategy influenced',
      'Sait faire évoluer le leadership en sécurité au-delà de l’organisation : pairs conseillés, futurs dirigeants formés, stratégie sectorielle influencée | Développer des dirigeants en sécurité | accompagner les futurs dirigeants // partager ouvertement son expérience // contribuer à la stratégie sectorielle | Le leadership se diffuse par les personnes | Des dirigeants formés ou une stratégie sectorielle influencée',
    ],
  ],

  teaching: [
    [
      'Can run a prepared lab or session for a small group: exercises guided, questions answered or noted | Run a prepared session | rehearse beforehand // keep to timing // note open questions | Mastering a ready session comes first | A session delivered with feedback',
      'Sait animer un labo ou une séance préparés pour un petit groupe : exercices guidés, questions traitées ou notées | Animer une séance préparée | répéter avant // tenir le minutage // noter les questions ouvertes | Maîtriser une séance prête vient d’abord | Une séance animée avec retours',
    ],
    [
      'Can design and run an exercise alone: objective, lab, hints and useful feedback for each learner | Design an exercise with feedback | one objective per exercise // test it beforehand // give specific feedback | Feedback is where learning happens | An exercise used with learner results',
      'Sait concevoir et animer seul un exercice : objectif, labo, indices et retour utile pour chaque apprenant | Concevoir un exercice avec retours | un objectif par exercice // le tester avant // donner un retour précis | C’est dans le retour que l’on apprend | Un exercice utilisé avec résultats des apprenants',
    ],
    [
      'Can build and teach a full course: objectives, practice and assessment aligned, results used to improve it | Build an aligned course | align objectives, practice and assessment // practise on real tasks // improve from results | Aligned courses build real skills | A course improved from learner results',
      'Sait construire et enseigner une formation complète : objectifs, pratique et évaluation alignés, résultats utilisés pour l’améliorer | Construire une formation alignée | aligner objectifs, pratique et évaluation // pratiquer sur des tâches réelles // améliorer selon les résultats | Une formation alignée construit de vraies compétences | Une formation améliorée selon les résultats des apprenants',
    ],
    [
      'Can teach demanding audiences and coach trainers: mixed or expert audiences, transfer to the job measured, trainers observed and coached | Coach trainers and teach demanding groups | adapt to each audience // observe and coach trainers // measure job transfer | Teaching quality grows through coaching | Trainers coached or measured job transfer',
      'Sait enseigner à des publics exigeants et accompagner des formateurs : publics mêlés ou experts, transfert au poste mesuré, formateurs observés et accompagnés | Accompagner des formateurs et enseigner à des groupes exigeants | s’adapter à chaque public // observer et accompagner des formateurs // mesurer le transfert au poste | La qualité d’enseignement progresse par l’accompagnement | Des formateurs accompagnés ou un transfert au poste mesuré',
    ],
    [
      'Can shape cybersecurity teaching: curricula or materials adopted widely, trainers trained, contributions to national programmes | Shape cybersecurity curricula | share materials openly // train trainers // contribute to programmes | Good curricula multiply through trainers | Curricula adopted by other institutions',
      'Sait faire évoluer l’enseignement de la cybersécurité : programmes ou supports largement adoptés, formateurs formés, contributions aux programmes nationaux | Faire évoluer les programmes de cybersécurité | partager ouvertement les supports // former des formateurs // contribuer aux programmes | Les bons programmes se démultiplient par les formateurs | Des programmes adoptés par d’autres établissements',
    ],
  ],

  research: [
    [
      'Can reproduce a published finding in a lab with guidance: setup rebuilt, result observed, differences noted | Reproduce a published result | rebuild the setup exactly // record versions // note differences | Research starts by checking others’ work | A reproduction note',
      'Sait reproduire un résultat publié en labo, accompagné : montage reconstitué, résultat observé, différences notées | Reproduire un résultat publié | reconstituer exactement le montage // noter les versions // noter les différences | La recherche commence par vérifier le travail des autres | Une note de reproduction',
    ],
    [
      'Can investigate a question alone: hypothesis, experiment, results and limits written up for the team | Investigate a security question | state a hypothesis // design a fair experiment // write limits | Clear method makes results trustworthy | A write-up of an investigation',
      'Sait étudier seul une question : hypothèse, expérience, résultats et limites rédigés pour l’équipe | Étudier une question de sécurité | formuler une hypothèse // concevoir une expérience loyale // écrire les limites | Une méthode claire rend les résultats crédibles | Un compte rendu d’étude',
    ],
    [
      'Can produce research that matters to the job: new attacks or defences studied, results used by the organisation, disclosed responsibly | Produce useful security research | choose questions that matter // disclose responsibly // turn results into practice | Research earns its place when it is used | Research results used in practice',
      'Sait produire des travaux utiles au métier : nouvelles attaques ou défenses étudiées, résultats utilisés par l’organisation, divulgués de façon responsable | Produire des travaux de sécurité utiles | choisir des questions qui comptent // divulguer de façon responsable // transformer les résultats en pratique | La recherche mérite sa place quand elle sert | Des résultats de recherche utilisés en pratique',
    ],
    [
      'Can lead original research: new classes of attacks or defences found, published at recognised venues | Lead original research | build on the state of the art // publish at recognised venues // collaborate | Original research moves the field | Peer-reviewed publications or recognised talks',
      'Sait conduire des recherches originales : nouvelles classes d’attaques ou de défenses trouvées, publiées dans des lieux reconnus | Conduire des recherches originales | s’appuyer sur l’état de l’art // publier dans des lieux reconnus // collaborer | La recherche originale fait avancer le domaine | Des publications relues par les pairs ou des interventions reconnues',
    ],
    [
      'Can shape the research field: research agenda set, researchers mentored, work widely cited and built upon | Lead a research community | set research directions // mentor researchers // review and organise venues | Fields grow through those who lead them | Work widely cited or researchers developed',
      'Sait orienter le champ de recherche : programme de recherche défini, chercheurs accompagnés, travaux largement cités et repris | Animer une communauté de recherche | définir des orientations de recherche // accompagner des chercheurs // relire et organiser des conférences | Un domaine grandit par ceux qui l’animent | Des travaux largement cités ou des chercheurs formés',
    ],
  ],
};
