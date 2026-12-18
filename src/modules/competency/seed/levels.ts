import { ANY_SORT, type ScaleInput } from '../types';

// The aptitude types of the ECSF key skills (see ecsfSkills.ts).
const KNOWLEDGE = 'aptitude.knowledge';
const KNOW_HOW = 'aptitude.know-how';
const SOFT = 'aptitude.soft';

/**
 * Five levels on the Dreyfus stages, like the trainer stars, each matched with an e-CF
 * proficiency level (EN 16234-1, the framework ECSF builds on), the training people
 * usually follow to get there and the order of deliberate practice by then, as in the
 * trainer framework: about 20, 100, 1,000 and 10,000 hours, then beyond. Certifications
 * and hours are examples, not requirements: the level shows in how the job is done, and
 * hours usually go with it but not always.
 */
export const INDUSTRY_SCALE: ScaleInput = {
  id: 'industry-5',
  name: 'Industry levels',
  description:
    'Five levels on the Dreyfus stages, matched with the e-CF proficiency levels (EN 16234-1), the training usually followed in the industry and the order of practice by then: about 20, 100, 1,000 and 10,000 hours, then beyond.',
  translations: {
    fr: {
      name: 'Niveaux métier',
      description:
        'Cinq niveaux sur les étapes de Dreyfus, alignés sur les niveaux de compétence du e-CF (EN 16234-1), sur les formations habituelles du secteur et sur l’ordre de grandeur de pratique atteint : environ 20, 100, 1 000 et 10 000 heures, puis au-delà.',
    },
  },
  steps: [
    {
      name: 'Discovery',
      stage: 'Novice',
      reference: 'e-CF e-1',
      hours: 20,
      training: 'Awareness or introductory course (a few days) and guided labs.',
      sentences: {
        [KNOWLEDGE]:
          'Recognises the main terms and ideas when they come up, with a reference at hand.',
        [KNOW_HOW]: 'Does it step by step with guidance, on a prepared exercise.',
        [SOFT]: 'Does it when reminded or guided, in a calm setting.',
        [ANY_SORT]: 'Knows the basics and does simple tasks with guidance.',
      },
      translations: {
        fr: {
          name: 'Découverte',
          stage: 'Novice',
          training:
            'Sensibilisation ou cours d’initiation (quelques jours) et travaux pratiques guidés.',
          sentences: {
            [KNOWLEDGE]:
              'Reconnaît les principaux termes et notions quand ils se présentent, avec une référence sous la main.',
            [KNOW_HOW]: 'Le fait pas à pas, accompagné, sur un exercice préparé.',
            [SOFT]: 'Le fait quand on le lui rappelle ou qu’on le guide, dans un cadre calme.',
            [ANY_SORT]: 'Connaît les bases et réalise des tâches simples avec un accompagnement.',
          },
        },
      },
    },
    {
      name: 'Application',
      stage: 'Advanced beginner',
      reference: 'e-CF e-2',
      hours: 100,
      training:
        'Foundation course and entry-level certification (e.g. ISC2 CC, CompTIA Security+), practice on a cyber range.',
      sentences: {
        [KNOWLEDGE]:
          'Explains the basics in their own words and finds the right source to go further.',
        [KNOW_HOW]:
          'Does it alone on a common case by following a procedure; asks for help when something unusual happens.',
        [SOFT]: 'Does it on their own in usual situations; it slips under pressure or in conflict.',
        [ANY_SORT]: 'Handles common tasks alone, following known procedures.',
      },
      translations: {
        fr: {
          name: 'Application',
          stage: 'Débutant avancé',
          training:
            'Formation fondamentale et certification d’entrée (par ex. ISC2 CC, CompTIA Security+), pratique sur un cyber range.',
          sentences: {
            [KNOWLEDGE]:
              'Explique les bases avec ses propres mots et trouve la bonne source pour aller plus loin.',
            [KNOW_HOW]:
              'Le fait seul sur un cas courant en suivant une procédure ; demande de l’aide face à l’inhabituel.',
            [SOFT]:
              'Le fait de lui-même dans les situations habituelles ; cela se relâche sous pression ou en cas de conflit.',
            [ANY_SORT]: 'Réalise seul les tâches courantes en suivant des procédures connues.',
          },
        },
      },
    },
    {
      name: 'Mastery',
      stage: 'Competent',
      reference: 'e-CF e-3',
      hours: 1000,
      training:
        'Practitioner course and certification (e.g. GIAC GSEC or GCIH, an ANSSI SecNumedu-FC labelled course), first real assignments under supervision.',
      sentences: {
        [KNOWLEDGE]:
          'Uses this knowledge to understand a real situation and choose what to do, without help.',
        [KNOW_HOW]: 'Does it alone on real cases, plans the work and checks the result.',
        [SOFT]: 'Does it steadily, including under pressure, and adjusts to the people involved.',
        [ANY_SORT]:
          'Works autonomously on real cases, from start to finish, and checks the result.',
      },
      translations: {
        fr: {
          name: 'Maîtrise',
          stage: 'Compétent',
          training:
            'Formation et certification de praticien (par ex. GIAC GSEC ou GCIH, une formation labellisée SecNumedu-FC par l’ANSSI), premières missions réelles encadrées.',
          sentences: {
            [KNOWLEDGE]:
              'S’appuie sur ces connaissances pour comprendre une situation réelle et choisir quoi faire, sans aide.',
            [KNOW_HOW]:
              'Le fait seul sur des cas réels, organise le travail et vérifie le résultat.',
            [SOFT]:
              'Le fait avec constance, y compris sous pression, et s’ajuste aux personnes en présence.',
            [ANY_SORT]:
              'Travaille en autonomie sur des cas réels, du début à la fin, et vérifie le résultat.',
          },
        },
      },
    },
    {
      name: 'Expertise',
      stage: 'Proficient',
      reference: 'e-CF e-4',
      hours: 10000,
      training:
        'Advanced specialist training and certification (e.g. OSCP, GCFA, CISSP) after several years of practice.',
      sentences: {
        [KNOWLEDGE]:
          'Sees the whole picture: links it to other fields, spots what is missing or outdated and explains it to others.',
        [KNOW_HOW]:
          'Adapts the method to new or complex cases, handles the unexpected and reviews the work of others.',
        [SOFT]: 'Does it in tense or new situations and helps the team do it too.',
        [ANY_SORT]:
          'Handles complex or new situations, reviews the work of others and guides them.',
      },
      translations: {
        fr: {
          name: 'Expertise',
          stage: 'Performant',
          training:
            'Formation et certification avancées de spécialiste (par ex. OSCP, GCFA, CISSP) après plusieurs années de pratique.',
          sentences: {
            [KNOWLEDGE]:
              'A une vue d’ensemble : relie le sujet à d’autres domaines, repère ce qui manque ou est dépassé et l’explique aux autres.',
            [KNOW_HOW]:
              'Adapte la méthode aux cas nouveaux ou complexes, gère l’imprévu et relit le travail des autres.',
            [SOFT]:
              'Le fait dans les situations tendues ou nouvelles et aide l’équipe à le faire aussi.',
            [ANY_SORT]:
              'Gère les situations complexes ou nouvelles, relit le travail des autres et les guide.',
          },
        },
      },
    },
    {
      name: 'Reference',
      stage: 'Expert',
      reference: 'e-CF e-5',
      hours: 10000,
      orMore: true,
      training:
        'Expert certification or recognised work (e.g. GIAC GSE, OSCE³), research, talks and teaching others.',
      sentences: {
        [KNOWLEDGE]:
          'Is a reference: keeps up with the state of the art, corrects how others understand it and adds to the field.',
        [KNOW_HOW]:
          'Improves how it is done: designs methods or tools, teaches it and is called on for the hardest cases.',
        [SOFT]: 'Is a model for others: sets the tone in a crisis and coaches people on it.',
        [ANY_SORT]:
          'Is a reference: improves methods and tools, teaches and takes on the hardest cases.',
      },
      translations: {
        fr: {
          name: 'Référence',
          stage: 'Expert',
          training:
            'Certification d’expert ou travaux reconnus (par ex. GIAC GSE, OSCE³), recherche, conférences et enseignement.',
          sentences: {
            [KNOWLEDGE]:
              'Fait référence : suit l’état de l’art, corrige la compréhension des autres et fait avancer le domaine.',
            [KNOW_HOW]:
              'Fait évoluer la pratique : conçoit méthodes ou outils, l’enseigne et est sollicité pour les cas les plus difficiles.',
            [SOFT]:
              'Sert de modèle : donne le ton en situation de crise et accompagne les autres sur ce point.',
            [ANY_SORT]:
              'Fait référence : améliore méthodes et outils, enseigne et prend en charge les cas les plus difficiles.',
          },
        },
      },
    },
  ],
};
