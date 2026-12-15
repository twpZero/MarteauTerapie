export const en = {
  'app.name': 'MarteauTerapie',
  'app.tagline': 'Cybersecurity learning platform',
  'nav.home': 'Home',
  'nav.activity': 'Activity log',
  'nav.language': 'Language',
  'home.title': 'Learn cybersecurity, one skill at a time',
  'home.intro':
    'Every action on the platform is recorded as an event. Competencies, badges and levels are granted by rules that react to those events.',
  'home.views': 'Pages viewed this session: {count}',
  'activity.title': 'Activity log',
  'activity.intro':
    'All events, in the order every device replays them. Drag the slider to travel back in time.',
  'activity.empty': 'No events yet.',
  'activity.replayAt': 'Replay up to event {n} of {total}',
  'activity.col.time': 'Time',
  'activity.col.type': 'Event',
  'activity.col.actor': 'Actor',
  'activity.col.object': 'Object',
  'activity.col.status': 'Status',
  'activity.derived': 'rule',
  'activity.stateAt': 'State at this point',
} as const;

export type MessageKey = keyof typeof en;

export const fr: Record<MessageKey, string> = {
  'app.name': 'MarteauTerapie',
  'app.tagline': 'Plateforme d’apprentissage en cybersécurité',
  'nav.home': 'Accueil',
  'nav.activity': 'Journal d’activité',
  'nav.language': 'Langue',
  'home.title': 'Apprendre la cybersécurité, une compétence à la fois',
  'home.intro':
    'Chaque action sur la plateforme est enregistrée comme un événement. Compétences, badges et niveaux sont attribués par des règles qui réagissent à ces événements.',
  'home.views': 'Pages vues pendant cette session : {count}',
  'activity.title': 'Journal d’activité',
  'activity.intro':
    'Tous les événements, dans l’ordre où chaque appareil les rejoue. Déplacez le curseur pour remonter le temps.',
  'activity.empty': 'Aucun événement pour le moment.',
  'activity.replayAt': 'Rejouer jusqu’à l’événement {n} sur {total}',
  'activity.col.time': 'Heure',
  'activity.col.type': 'Événement',
  'activity.col.actor': 'Acteur',
  'activity.col.object': 'Objet',
  'activity.col.status': 'Statut',
  'activity.derived': 'règle',
  'activity.stateAt': 'État à ce moment',
};

export const catalogs = { en, fr } as const;
export type Locale = keyof typeof catalogs;
