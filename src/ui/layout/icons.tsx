import {
  Award,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChartColumn,
  CircleUserRound,
  Coins,
  FileCheck2,
  FolderOpen,
  Gift,
  Hammer,
  History,
  House,
  KeyRound,
  Library,
  Medal,
  MessageSquareText,
  MonitorSmartphone,
  Network,
  Plug,
  Presentation,
  Puzzle,
  SlidersHorizontal,
  SquareTerminal,
  Timer,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { MessageKey } from '../i18n/messages';
import type { SpaceId, Tab } from './spaces';

const SPACES: Record<SpaceId, LucideIcon> = {
  home: House,
  learn: BookOpen,
  teach: Presentation,
  manage: SlidersHorizontal,
  me: CircleUserRound,
};

/** One icon per tab, by its label: the same page keeps its icon wherever it shows. */
const TABS: Partial<Record<MessageKey, LucideIcon>> = {
  'nav.catalog': Library,
  'nav.sessions': CalendarDays,
  'nav.labs': SquareTerminal,
  'nav.skills': Hammer,
  'nav.badges': Award,
  'nav.feedback': MessageSquareText,
  'nav.groups': Users,
  'gaps.link': Puzzle,
  'work.link': BriefcaseBusiness,
  'nav.stats': ChartColumn,
  'nav.time': Timer,
  'nav.myTime': Timer,
  'certs.title': FileCheck2,
  'certs.mine': FileCheck2,
  'nav.trainers': Medal,
  'nav.organisation': Building2,
  'accessGrid.link': KeyRound,
  'skills.manage': Network,
  'rec.manage': Trophy,
  'game.manage': Coins,
  'nav.integrations': Plug,
  'nav.me': UserRound,
  'portfolio.title': FolderOpen,
  'game.title': Gift,
  'nav.devices': MonitorSmartphone,
  'nav.activity': History,
};

export function SpaceIcon({ id }: { id: SpaceId }) {
  const Icon = SPACES[id];
  return <Icon className="icon" aria-hidden="true" />;
}

export function TabIcon({ tab }: { tab: Tab }) {
  const Icon = TABS[tab.label];
  return Icon ? <Icon className="icon" aria-hidden="true" /> : null;
}
