import { matchPath } from 'react-router-dom';
import { hasStats, statsScope } from '@/modules/stats';
import { can, type Capability } from '@/modules/tenancy';
import { activeTrainers, inProgramme } from '@/modules/trainers';
import type { MessageKey } from '../i18n/messages';
import { personPath } from '../people/access';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useSession } from '../session/SessionProvider';

export type SpaceId = 'home' | 'learn' | 'teach' | 'manage' | 'me';

export interface Tab {
  /** Where the tab leads */
  to: string;
  label: MessageKey;
  /** One line on the space's page */
  about: MessageKey;
  /** Other addresses that belong to this tab (sub-pages), as route patterns */
  also?: string[];
}

export interface Space {
  id: SpaceId;
  to: string;
  label: MessageKey;
  tabs: Tab[];
}

/**
 * The app in five places, by what people come to do: learn, teach, manage, and their own
 * things, plus home. Each space shows only the tabs the person's roles open, and a space
 * with none is not shown. Every page is a space, then a tab, then the page itself away
 * from home: three clicks at most.
 */
export function useSpaces(): Space[] {
  const { user, tenant } = useSession();
  const rights = useRuntimeState((r) => {
    const has = (c: Capability) => !!user && !!tenant && can(r.state, tenant.id, user.id, c);
    return {
      org: !!tenant,
      staff: has('sessions.manage'),
      author: has('content.author'),
      groups: has('groups.manage'),
      admin: has('tenant.manage'),
      access: has('access.manage'),
      framework: has('competencies.manage'),
      recognition: has('recognition.manage'),
      game: has('gamification.manage'),
      integrations: has('credentials.issue'),
      stats: !!user && !!tenant && hasStats(statsScope(r.state, tenant.id, user.id)),
      trainers: !!user && !!tenant && inProgramme(r.state, tenant.id, user.id),
      // Another trainer's page belongs with the trainers, one's own under Me
      team:
        user && tenant
          ? activeTrainers(r.state, tenant.id)
              .map((x) => x.id)
              .filter((id) => id !== user.id)
          : [],
    };
  });
  if (!user) return [];
  const pick = (tabs: (Tab | false)[]) => tabs.filter((x): x is Tab => !!x);
  const sessions: Tab = {
    to: '/sessions',
    label: 'nav.sessions',
    about: 'space.about.sessions',
    also: ['/sessions/*', '/rubrics', '/attendance'],
  };
  const organisation: Tab = {
    to: '/organisation',
    label: 'nav.organisation',
    about: 'space.about.organisation',
  };
  const spaces: Space[] = [
    { id: 'home', to: '/', label: 'nav.home', tabs: [] },
    {
      id: 'learn',
      to: '/learn',
      label: 'space.learn',
      tabs: pick(
        rights.org
          ? [
              {
                to: '/catalog',
                label: 'nav.catalog',
                about: 'space.about.catalog',
                also: ['/courses/*', '/paths/*'],
              },
              !rights.staff && sessions,
              { to: '/labs', label: 'nav.labs', about: 'space.about.labs' },
              {
                to: '/competencies',
                label: 'nav.skills',
                about: 'space.about.skills',
                also: ['/competencies/*', '/unlocks'],
              },
              {
                to: '/badges',
                label: 'nav.badges',
                about: 'space.about.badges',
                also: ['/badges/*'],
              },
              {
                to: '/feedback',
                label: 'nav.feedback',
                about: 'space.about.feedback',
                also: ['/feedback/*'],
              },
            ]
          : [],
      ),
    },
    {
      id: 'teach',
      to: '/teach',
      label: 'space.teach',
      tabs: pick([
        rights.staff && sessions,
        rights.groups && { to: '/groups', label: 'nav.groups', about: 'space.about.groups' },
        (rights.author || rights.staff) && {
          to: '/catalog/gaps',
          label: 'gaps.link',
          about: 'space.about.gaps',
        },
        rights.author && {
          to: '/catalog/work',
          label: 'work.link',
          about: 'space.about.work',
        },
        rights.stats && {
          to: '/stats',
          label: 'nav.stats',
          about: 'space.about.stats',
          also: ['/stats/*'],
        },
        rights.stats && {
          to: '/certificates',
          label: 'certs.title',
          about: 'space.about.certs',
          also: ['/certificates/*'],
        },
        rights.stats && {
          to: '/time',
          label: 'nav.time',
          about: 'space.about.teamTime',
          also: ['/time/training', '/time/:learner', '/time/:learner/*'],
        },
        rights.trainers && {
          to: '/trainers',
          label: 'nav.trainers',
          about: 'space.about.trainers',
          also: ['/trainers/*', ...rights.team.map((id) => `${personPath(id)}/*`)],
        },
      ]),
    },
    {
      id: 'manage',
      to: '/manage',
      label: 'space.manage',
      tabs: pick([
        rights.admin && organisation,
        rights.access && {
          to: '/catalog/access',
          label: 'accessGrid.link',
          about: 'space.about.access',
        },
        rights.framework && {
          to: '/competencies/manage',
          label: 'skills.manage',
          about: 'space.about.framework',
        },
        rights.recognition && {
          to: '/badges/manage',
          label: 'rec.manage',
          about: 'space.about.recognition',
        },
        rights.game && {
          to: '/rewards/manage',
          label: 'game.manage',
          about: 'space.about.game',
        },
        rights.integrations && {
          to: '/integrations',
          label: 'nav.integrations',
          about: 'space.about.integrations',
        },
      ]),
    },
    {
      id: 'me',
      to: '/me',
      label: 'space.me',
      tabs: pick([
        rights.org && {
          to: personPath(user.id),
          label: 'nav.me',
          about: 'space.about.profile',
          also: [`${personPath(user.id)}/*`],
        },
        rights.org && {
          to: rights.stats ? '/time/me' : '/time',
          label: rights.stats ? 'nav.myTime' : 'nav.time',
          about: 'space.about.time',
          also: rights.stats ? [] : ['/time/*'],
        },
        rights.org && {
          to: rights.stats ? '/certificates/me' : '/certificates',
          label: rights.stats ? 'certs.mine' : 'certs.title',
          about: 'space.about.myCerts',
          also: rights.stats ? [] : ['/certificates/*'],
        },
        rights.org && {
          to: '/portfolio',
          label: 'portfolio.title',
          about: 'space.about.portfolio',
        },
        rights.org && { to: '/rewards', label: 'game.title', about: 'space.about.rewards' },
        rights.org && !rights.admin && organisation,
        { to: '/devices', label: 'nav.devices', about: 'space.about.devices' },
        { to: '/activity', label: 'nav.activity', about: 'space.about.activity' },
      ]),
    },
  ];
  return spaces.filter((s) => s.id === 'home' || s.tabs.length > 0);
}

const matches = (pattern: string, path: string) => !!matchPath({ path: pattern, end: true }, path);

/** The space and tab a page belongs to: the tab whose address fits it best. */
export function placeOf(spaces: Space[], path: string): { space: Space; tab?: Tab } | undefined {
  let best: { space: Space; tab?: Tab; score: number } | undefined;
  for (const space of spaces) {
    if (space.id !== 'home' && matches(space.to, path)) return { space };
    for (const tab of space.tabs) {
      // An exact address wins over a pattern; a longer pattern over a shorter one.
      const score = matches(tab.to, path)
        ? 1000 + tab.to.length
        : Math.max(0, ...(tab.also ?? []).filter((p) => matches(p, path)).map((p) => p.length));
      if (score > (best?.score ?? 0)) best = { space, tab, score };
    }
  }
  return best && { space: best.space, tab: best.tab };
}
