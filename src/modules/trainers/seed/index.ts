import type { Achievement, RankTheme, TrainerFramework, TrainerGrade } from '../types';
import { BADGES } from './badges';
import { STAR_LEVELS, SKILLS, tx } from './skills';

export { tx } from './skills';

const GRADES: TrainerGrade[] = [
  {
    level: 1,
    title: tx('Formateur habilité', 'Authorised trainer'),
    titleF: tx('Formatrice habilitée', 'Authorised trainer'),
    hours: 100,
    deliberate: 20,
    rule: { floor: 1, skills: { ids: ['H2', 'H3', 'S1'], level: 2 } },
    exam: tx(
      'Une séance observée sur un module existant',
      'One observed session on an existing module',
    ),
    opens: tx(
      'Animer seul un module existant, public connu',
      'Teach an existing module alone, to a known audience',
    ),
  },
  {
    level: 2,
    title: tx('Formateur autonome', 'Independent trainer'),
    titleF: tx('Formatrice autonome', 'Independent trainer'),
    hours: 300,
    deliberate: 50,
    rule: { floor: 2, atLeast: [{ level: 3, count: 4 }] },
    exam: tx(
      'Deux séances observées, deux publics différents',
      'Two observed sessions, two different audiences',
    ),
    opens: tx(
      'Animer tout le catalogue, en salle et à distance',
      'Teach the whole catalogue, in the room and remotely',
    ),
  },
  {
    level: 3,
    title: tx('Formateur confirmé', 'Experienced trainer'),
    titleF: tx('Formatrice confirmée', 'Experienced trainer'),
    hours: 1000,
    deliberate: 150,
    rule: { floor: 3, atLeast: [{ level: 4, count: 4 }] },
    exam: tx(
      'Séance observée, module conçu, rétention à J+30 mesurée',
      'Observed session, a module designed, day-30 retention measured',
    ),
    opens: tx(
      'Concevoir des modules ; parrainer un grade 1 ou 2',
      'Design modules; sponsor a grade 1 or 2',
    ),
  },
  {
    level: 4,
    title: tx('Formateur expert', 'Expert trainer'),
    titleF: tx('Formatrice experte', 'Expert trainer'),
    hours: 3000,
    deliberate: 300,
    rule: {
      floor: 3,
      atLeast: [
        { level: 4, count: 8 },
        { level: 5, count: 2 },
      ],
    },
    exam: tx(
      'Portfolio, transfert au poste prouvé, un cycle de coaching de pair documenté',
      'Portfolio, proven on-the-job transfer, one documented peer-coaching cycle',
    ),
    opens: tx(
      'Coacher l’équipe ; la représenter à l’extérieur',
      'Coach the team; represent it outside',
    ),
  },
  {
    level: 5,
    title: tx('Maître formateur', 'Master trainer'),
    titleF: tx('Maître formatrice', 'Master trainer'),
    hours: 10000,
    deliberate: 1000,
    rule: { floor: 4, atLeast: [{ level: 5, count: 9 }] },
    exam: tx(
      'Revue par un pair externe, méthode reprise par d’autres équipes',
      'Review by an external peer, method taken up by other teams',
    ),
    opens: tx(
      'Former les formateurs ; faire évoluer cette grille',
      'Train the trainers; evolve this grid',
    ),
  },
];

const GOLD = '#c9a227';

const THEMES: RankTheme[] = [
  {
    id: 'privilege',
    title: tx('Escalade de privilèges', 'Privilege escalation'),
    ranks: [
      {
        name: tx('User', 'User'),
        color: '#2e7d32',
        motto: tx('uid=1000 : « J’exécute le module »', 'uid=1000: “I run the module”'),
      },
      {
        name: tx('Power User', 'Power User'),
        color: '#00838f',
        motto: tx('sudo : « Je tiens n’importe quelle salle »', 'sudo: “I can hold any room”'),
      },
      {
        name: tx('Admin', 'Admin'),
        color: '#1565c0',
        motto: tx('wheel : « Je conçois et j’adapte »', 'wheel: “I design and adapt”'),
      },
      {
        name: tx('Root', 'Root'),
        color: '#c62828',
        motto: tx('uid=0 : « Je coache et je représente »', 'uid=0: “I coach and represent”'),
      },
      {
        name: tx('Kernel', 'Kernel'),
        color: '#111111',
        accent: GOLD,
        motto: tx('ring 0 : « Je fais tourner le système »', 'ring 0: “I keep the system running”'),
      },
    ],
  },
  {
    id: 'belts',
    title: tx('Ceintures', 'Belts'),
    ranks: [
      { name: tx('Ceinture jaune', 'Yellow belt'), color: '#f9a825' },
      { name: tx('Ceinture verte', 'Green belt'), color: '#2e7d32' },
      { name: tx('Ceinture bleue', 'Blue belt'), color: '#1565c0' },
      { name: tx('Ceinture marron', 'Brown belt'), color: '#6d4c41' },
      { name: tx('Ceinture noire', 'Black belt'), color: '#111111' },
    ],
  },
  {
    id: 'army',
    title: tx('Armée', 'Army'),
    ranks: [
      { name: tx('Sergent', 'Sergeant'), color: '#7c8b3a' },
      { name: tx('Lieutenant', 'Lieutenant'), color: '#5f6f2a' },
      { name: tx('Capitaine', 'Captain'), color: '#455a64' },
      { name: tx('Colonel', 'Colonel'), color: '#37474f' },
      { name: tx('Général', 'General'), color: '#111111', accent: GOLD },
    ],
  },
  {
    id: 'aviation',
    title: tx('Aviation', 'Aviation'),
    ranks: [
      { name: tx('Élève pilote', 'Student pilot'), color: '#4fa3d1' },
      { name: tx('Pilote', 'Pilot'), color: '#0277bd' },
      { name: tx('Commandant de bord', 'Captain'), color: '#01579b' },
      { name: tx('Instructeur', 'Instructor'), color: '#1a237e' },
      { name: tx('Examinateur', 'Examiner'), color: '#111111', accent: GOLD },
    ],
  },
];

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-blood',
    title: tx('First Blood', 'First Blood'),
    how: tx('Valider son premier niveau ★★★★★', 'Reach your first five-star level'),
    skills: [],
  },
  {
    id: 'rubber-duck',
    title: tx('Rubber Duck', 'Rubber Duck'),
    how: tx(
      'Un apprenant d’un autre rôle réexplique correctement une notion',
      'A learner from another role explains an idea back correctly',
    ),
    skills: ['H4'],
  },
  {
    id: 'purple-team',
    title: tx('Purple Team', 'Purple Team'),
    how: tx('Concevoir et animer un module à deux', 'Design and teach a module as a pair'),
    skills: ['H5', 'S8'],
  },
  {
    id: 'patch-tuesday',
    title: tx('Patch Tuesday', 'Patch Tuesday'),
    how: tx(
      'Corriger un module à partir des données de rétention à J+30',
      'Fix a module from day-30 retention data',
    ),
    skills: ['H8'],
  },
  {
    id: 'failover',
    title: tx('Failover', 'Failover'),
    how: tx(
      'Gérer une panne de lab avec le plan B, objectifs tenus',
      'Handle a lab failure with plan B, objectives still met',
    ),
    skills: ['H5'],
  },
  {
    id: 'red-team-survivor',
    title: tx('Red Team Survivor', 'Red Team Survivor'),
    how: tx(
      'Tenir une objection d’expert avec preuves et calme',
      'Stand firm on an expert’s objection, with proof and calm',
    ),
    skills: ['S5'],
  },
  {
    id: 'cron-job',
    title: tx('Cron Job', 'Cron Job'),
    how: tx(
      'Tenir 12 micro-séances hebdomadaires d’affilée',
      'Keep up 12 weekly micro-sessions in a row',
    ),
    skills: ['S7'],
  },
  {
    id: 'zero-day',
    title: tx('Zero-Day', 'Zero-Day'),
    how: tx(
      'Inventer une technique reprise par un autre formateur',
      'Invent a technique another trainer takes up',
    ),
    skills: ['S8'],
  },
];

/**
 * The cyber trainer framework: 16 teaching skills on five stars, 80 micro-badges, five
 * grades and four rank themes. It rates how someone teaches, not their cyber expertise.
 */
export const cyberTrainers: TrainerFramework = {
  id: 'cyber-trainers',
  version: '2027.2',
  title: tx('Formateurs cyber : référentiel 5 étoiles', 'Cyber trainers: five-star framework'),
  description: tx(
    'Huit compétences pédagogiques et huit compétences relationnelles, notées de 1 à 5 étoiles sur preuves, avec un micro-badge par étoile (80) et cinq grades.',
    'Eight teaching skills and eight people skills, rated from 1 to 5 stars on evidence, with one micro-badge per star (80) and five grades.',
  ),
  stars: STAR_LEVELS,
  skills: SKILLS,
  badges: BADGES,
  grades: GRADES,
  themes: THEMES,
  achievements: ACHIEVEMENTS,
};
