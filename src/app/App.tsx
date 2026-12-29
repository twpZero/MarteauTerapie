import { lazy, Suspense, useState, type ReactNode } from 'react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import type { Runtime } from '@/core';
import { CrashBoundary, RouteError } from '@/ui/common/CrashScreen';
import { NotFound } from '@/ui/common/NotFound';
import { GroupsPage } from '@/ui/groups/GroupsPage';
import { I18nProvider } from '@/ui/i18n/I18nProvider';
import type { Locale } from '@/ui/i18n/messages';
import { Shell } from '@/ui/layout/Shell';
import { SpacePage } from '@/ui/layout/SpaceTabs';
import { OrganisationPage } from '@/ui/org/OrganisationPage';
import { ActivityLog } from '@/ui/pages/ActivityLog';
import { Home } from '@/ui/pages/Home';
import { RangesProvider } from '@/ui/range/RangesProvider';
import { RuntimeProvider } from '@/ui/runtime/RuntimeProvider';
import { RequireOrg } from '@/ui/session/RequireOrg';
import { SessionProvider, type DeviceServices } from '@/ui/session/SessionProvider';
import { SyncProvider } from '@/ui/sync/SyncProvider';
import { XapiForwarding } from '@/ui/integrations/xapi';
import { KeyKeeper } from '@/ui/classroom/keys';

// Course pages pull in the Markdown renderer: load them on demand.
const AccessGridPage = lazy(() =>
  import('@/ui/access/AccessGridPage').then((m) => ({ default: m.AccessGridPage })),
);
const CatalogPage = lazy(() =>
  import('@/ui/catalog/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const CoursePage = lazy(() =>
  import('@/ui/catalog/CoursePage').then((m) => ({ default: m.CoursePage })),
);
const CourseEditor = lazy(() =>
  import('@/ui/catalog/CourseEditor').then((m) => ({ default: m.CourseEditor })),
);
const LessonPage = lazy(() =>
  import('@/ui/catalog/LessonPage').then((m) => ({ default: m.LessonPage })),
);
const LessonEditor = lazy(() =>
  import('@/ui/catalog/LessonEditor').then((m) => ({ default: m.LessonEditor })),
);
const PersonPage = lazy(() =>
  import('@/ui/people/PersonPage').then((m) => ({ default: m.PersonPage })),
);
const GapsPage = lazy(() => import('@/ui/catalog/GapsPage').then((m) => ({ default: m.GapsPage })));
const WorkPage = lazy(() => import('@/ui/catalog/WorkPage').then((m) => ({ default: m.WorkPage })));
const TranslatePage = lazy(() =>
  import('@/ui/translate/TranslatePage').then((m) => ({ default: m.TranslatePage })),
);
const PathPage = lazy(() => import('@/ui/catalog/PathPage').then((m) => ({ default: m.PathPage })));
const SkillTreePage = lazy(() =>
  import('@/ui/competency/SkillTreePage').then((m) => ({ default: m.SkillTreePage })),
);
const CompetencyPage = lazy(() =>
  import('@/ui/competency/CompetencyPage').then((m) => ({ default: m.CompetencyPage })),
);
const BadgesPage = lazy(() =>
  import('@/ui/recognition/BadgesPage').then((m) => ({ default: m.BadgesPage })),
);
const BadgePage = lazy(() =>
  import('@/ui/recognition/BadgePage').then((m) => ({ default: m.BadgePage })),
);
const ManageRecognitionPage = lazy(() =>
  import('@/ui/recognition/ManageRecognitionPage').then((m) => ({
    default: m.ManageRecognitionPage,
  })),
);
const UnlockMapPage = lazy(() =>
  import('@/ui/recognition/UnlockMapPage').then((m) => ({ default: m.UnlockMapPage })),
);
const FeedbackPage = lazy(() =>
  import('@/ui/feedback/FeedbackPage').then((m) => ({ default: m.FeedbackPage })),
);
const NewRequestPage = lazy(() =>
  import('@/ui/feedback/NewRequestPage').then((m) => ({ default: m.NewRequestPage })),
);
const RequestPage = lazy(() =>
  import('@/ui/feedback/RequestPage').then((m) => ({ default: m.RequestPage })),
);
const RewardsPage = lazy(() =>
  import('@/ui/gamification/RewardsPage').then((m) => ({ default: m.RewardsPage })),
);
const ManageGamePage = lazy(() =>
  import('@/ui/gamification/ManageGamePage').then((m) => ({ default: m.ManageGamePage })),
);
const LabsPage = lazy(() => import('@/ui/range/LabsPage').then((m) => ({ default: m.LabsPage })));
const JoinPage = lazy(() => import('@/ui/sync/JoinPage').then((m) => ({ default: m.JoinPage })));
const ForgePage = lazy(() =>
  import('@/ui/competency/forge/ForgePage').then((m) => ({ default: m.ForgePage })),
);
const ForgeRedirect = lazy(() =>
  import('@/ui/competency/forge/ForgePage').then((m) => ({ default: m.ForgeRedirect })),
);
const ClaimPage = lazy(() => import('@/ui/sync/ClaimPage').then((m) => ({ default: m.ClaimPage })));
const PairPage = lazy(() => import('@/ui/sync/PairPage').then((m) => ({ default: m.PairPage })));
const RecoverPage = lazy(() =>
  import('@/ui/recovery/RecoverPage').then((m) => ({ default: m.RecoverPage })),
);
const DevicesPage = lazy(() =>
  import('@/ui/sync/DevicesPage').then((m) => ({ default: m.DevicesPage })),
);
const IntegrationsPage = lazy(() =>
  import('@/ui/integrations/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })),
);
const VerifyPage = lazy(() =>
  import('@/ui/credentials/VerifyPage').then((m) => ({ default: m.VerifyPage })),
);
const SessionsPage = lazy(() =>
  import('@/ui/classroom/SessionsPage').then((m) => ({ default: m.SessionsPage })),
);
const WrapUpPage = lazy(() =>
  import('@/ui/classroom/WrapUpPage').then((m) => ({ default: m.WrapUpPage })),
);
const LiveSessionPage = lazy(() =>
  import('@/ui/classroom/LiveSessionPage').then((m) => ({ default: m.LiveSessionPage })),
);
const SheetPage = lazy(() =>
  import('@/ui/classroom/signin/SheetPage').then((m) => ({ default: m.SheetPage })),
);
const SignInLinkPage = lazy(() =>
  import('@/ui/classroom/signin/SignInLinkPage').then((m) => ({ default: m.SignInLinkPage })),
);
const SignInPage = lazy(() =>
  import('@/ui/classroom/signin/SignInPage').then((m) => ({ default: m.SignInPage })),
);
const SessionPage = lazy(() =>
  import('@/ui/classroom/SessionPage').then((m) => ({ default: m.SessionPage })),
);
const RubricsPage = lazy(() =>
  import('@/ui/classroom/Rubrics').then((m) => ({ default: m.RubricsPage })),
);
const AttendancePage = lazy(() =>
  import('@/ui/classroom/AttendancePage').then((m) => ({ default: m.AttendancePage })),
);
const StatsPage = lazy(() =>
  import('@/ui/stats/StatsPage').then((m) => ({ default: m.StatsPage })),
);
const GroupStatsPage = lazy(() =>
  import('@/ui/stats/GroupStatsPage').then((m) => ({ default: m.GroupStatsPage })),
);
const CourseStatsPage = lazy(() =>
  import('@/ui/stats/CourseStatsPage').then((m) => ({ default: m.CourseStatsPage })),
);
const LearnerStatsPage = lazy(() =>
  import('@/ui/stats/LearnerStatsPage').then((m) => ({ default: m.LearnerStatsPage })),
);
const TrainersPage = lazy(() =>
  import('@/ui/trainers/TrainersPage').then((m) => ({ default: m.TrainersPage })),
);
const TrainerRedirect = lazy(() =>
  import('@/ui/people/PersonPage').then((m) => ({ default: m.TrainerRedirect })),
);
const TrainerBriefPage = lazy(() =>
  import('@/ui/trainers/BriefPage').then((m) => ({ default: m.BriefPage })),
);
const TrainerFrameworkPage = lazy(() =>
  import('@/ui/trainers/FrameworkPage').then((m) => ({ default: m.FrameworkPage })),
);
const TimePage = lazy(() => import('@/ui/time/TimePage').then((m) => ({ default: m.TimePage })));
const LearnerTimePage = lazy(() =>
  import('@/ui/time/LearnerTimePage').then((m) => ({ default: m.LearnerTimePage })),
);
const TrainingFilePage = lazy(() =>
  import('@/ui/certificates/TrainingFilePage').then((m) => ({ default: m.TrainingFilePage })),
);
const YearlyReportPage = lazy(() =>
  import('@/ui/certificates/YearlyReportPage').then((m) => ({ default: m.YearlyReportPage })),
);
const JoiningPage = lazy(() =>
  import('@/ui/classroom/JoiningPage').then((m) => ({ default: m.JoiningPage })),
);
const RegisterPage = lazy(() =>
  import('@/ui/certificates/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const EmployerFilePage = lazy(() =>
  import('@/ui/certificates/EmployerFilePage').then((m) => ({ default: m.EmployerFilePage })),
);
const PreparePage = lazy(() =>
  import('@/ui/certificates/PreparePage').then((m) => ({ default: m.PreparePage })),
);
const CertificatesPage = lazy(() =>
  import('@/ui/certificates/CertificatesPage').then((m) => ({ default: m.CertificatesPage })),
);
const MyCertificatesPage = lazy(() =>
  import('@/ui/certificates/CertificatesPage').then((m) => ({ default: m.MyCertificatesPage })),
);
const SignedCertificatePage = lazy(() =>
  import('@/ui/certificates/SignedCertificatePage').then((m) => ({
    default: m.SignedCertificatePage,
  })),
);
const PrintCertificatesPage = lazy(() =>
  import('@/ui/certificates/SignedCertificatePage').then((m) => ({
    default: m.PrintCertificatesPage,
  })),
);
const OldCertificateRedirect = lazy(() =>
  import('@/ui/certificates/PreparePage').then((m) => ({ default: m.OldCertificateRedirect })),
);
const ManagePage = lazy(() =>
  import('@/ui/competency/ManagePage').then((m) => ({ default: m.ManagePage })),
);
const CoveragePage = lazy(() =>
  import('@/ui/competency/CoveragePage').then((m) => ({ default: m.CoveragePage })),
);
const PortfolioPage = lazy(() =>
  import('@/ui/portfolio/PortfolioPage').then((m) => ({ default: m.PortfolioPage })),
);
const SharedPortfolioPage = lazy(() =>
  import('@/ui/portfolio/SharedPortfolioPage').then((m) => ({ default: m.SharedPortfolioPage })),
);
const ProfilesPage = lazy(() =>
  import('@/ui/competency/ProfilesPage').then((m) => ({ default: m.ProfilesPage })),
);

const lazyPage = (page: ReactNode) => (
  <Suspense fallback={<p aria-busy="true">…</p>}>{page}</Suspense>
);

const org = (page: ReactNode) => (
  <RequireOrg>
    <Suspense fallback={<p aria-busy="true">…</p>}>{page}</Suspense>
  </RequireOrg>
);

// Hash routing: GitHub Pages has no server-side rewrites.
const routes = [
  {
    path: '/',
    element: <Shell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home /> },
      { path: 'learn', element: <SpacePage id="learn" /> },
      { path: 'teach', element: <SpacePage id="teach" /> },
      { path: 'manage', element: <SpacePage id="manage" /> },
      { path: 'me', element: <SpacePage id="me" /> },
      { path: 'organisation', element: <OrganisationPage /> },
      { path: 'groups', element: <GroupsPage /> },
      { path: 'activity', element: <ActivityLog /> },
      { path: 'join', element: lazyPage(<JoinPage />) },
      { path: 'pair', element: lazyPage(<PairPage />) },
      { path: 'claim', element: lazyPage(<ClaimPage />) },
      { path: 'recover', element: lazyPage(<RecoverPage />) },
      { path: 'devices', element: lazyPage(<DevicesPage />) },
      { path: 'verify', element: lazyPage(<VerifyPage />) },
      { path: 'portfolio/shared', element: lazyPage(<SharedPortfolioPage />) },
      { path: 'portfolio', element: org(<PortfolioPage />) },
      { path: 'integrations', element: org(<IntegrationsPage />) },
      { path: 'catalog', element: org(<CatalogPage />) },
      { path: 'catalog/access', element: org(<AccessGridPage />) },
      { path: 'catalog/gaps', element: org(<GapsPage />) },
      { path: 'catalog/work', element: org(<WorkPage />) },
      { path: 'courses/:courseId', element: org(<CoursePage />) },
      { path: 'courses/:courseId/edit', element: org(<CourseEditor />) },
      { path: 'courses/:courseId/translate', element: org(<TranslatePage kind="course" />) },
      { path: 'courses/:courseId/lessons/:lessonId', element: org(<LessonPage />) },
      { path: 'courses/:courseId/lessons/:lessonId/edit', element: org(<LessonEditor />) },
      { path: 'paths/:pathId/translate', element: org(<TranslatePage kind="path" />) },
      { path: 'paths/:pathId', element: org(<PathPage />) },
      { path: 'people/:personId', element: org(<PersonPage />) },
      { path: 'people/:personId/:tab', element: org(<PersonPage />) },
      { path: 'competencies', element: org(<ForgePage />) },
      { path: 'competencies/list', element: org(<SkillTreePage />) },
      { path: 'competencies/manage', element: org(<ManagePage />) },
      { path: 'competencies/profiles', element: org(<ProfilesPage />) },
      { path: 'competencies/coverage', element: org(<CoveragePage />) },
      { path: 'competencies/forge', element: <ForgeRedirect /> },
      { path: 'competencies/:competencyId', element: org(<CompetencyPage />) },
      { path: 'badges', element: org(<BadgesPage />) },
      { path: 'badges/manage', element: org(<ManageRecognitionPage />) },
      { path: 'badges/:badgeId', element: org(<BadgePage />) },
      { path: 'unlocks', element: org(<UnlockMapPage />) },
      { path: 'feedback', element: org(<FeedbackPage />) },
      { path: 'labs', element: org(<LabsPage />) },
      { path: 'rewards', element: org(<RewardsPage />) },
      { path: 'rewards/manage', element: org(<ManageGamePage />) },
      { path: 'sessions', element: org(<SessionsPage />) },
      { path: 'sessions/:sessionId', element: org(<SessionPage />) },
      { path: 'sessions/:sessionId/live', element: org(<LiveSessionPage />) },
      { path: 'sessions/:sessionId/joining', element: org(<JoiningPage />) },
      { path: 'sessions/:sessionId/wrap-up', element: org(<WrapUpPage />) },
      { path: 'sessions/:sessionId/sign-in', element: org(<SignInPage />) },
      { path: 'sessions/:sessionId/sheet', element: org(<SheetPage />) },
      { path: 'sign-in/:tenantId/:sessionId', element: lazyPage(<SignInLinkPage />) },
      { path: 'rubrics', element: org(<RubricsPage />) },
      { path: 'attendance', element: org(<AttendancePage />) },
      { path: 'stats', element: org(<StatsPage />) },
      { path: 'stats/groups/:groupId', element: org(<GroupStatsPage />) },
      { path: 'stats/courses/:courseId', element: org(<CourseStatsPage />) },
      { path: 'stats/learners/:learnerId', element: org(<LearnerStatsPage />) },
      { path: 'certificates', element: org(<CertificatesPage />) },
      { path: 'certificates/me', element: org(<MyCertificatesPage />) },
      { path: 'certificates/new', element: org(<PreparePage />) },
      { path: 'certificates/print', element: org(<PrintCertificatesPage />) },
      { path: 'certificates/report', element: org(<YearlyReportPage />) },
      { path: 'certificates/register', element: org(<RegisterPage />) },
      { path: 'certificates/file', element: org(<TrainingFilePage />) },
      { path: 'certificates/employer', element: org(<EmployerFilePage />) },
      { path: 'certificates/:certificateId', element: org(<SignedCertificatePage />) },
      { path: 'time', element: org(<TimePage />) },
      { path: 'time/training', element: org(<OldCertificateRedirect />) },
      { path: 'time/:learnerId', element: org(<LearnerTimePage />) },
      { path: 'time/:learnerId/training', element: org(<OldCertificateRedirect />) },
      { path: 'time/:learnerId/certificate/:courseId', element: org(<OldCertificateRedirect />) },
      { path: 'trainers', element: org(<TrainersPage />) },
      { path: 'trainers/framework', element: org(<TrainerFrameworkPage />) },
      { path: 'trainers/brief', element: org(<TrainerBriefPage />) },
      { path: 'trainers/:trainerId', element: org(<TrainerRedirect />) },
      { path: 'feedback/new', element: org(<NewRequestPage />) },
      { path: 'feedback/:requestId', element: org(<RequestPage />) },
      { path: '*', element: <NotFound /> },
    ],
  },
];

interface AppProps {
  runtime: Runtime;
  device: DeviceServices;
  locale?: Locale;
}

export function App({ runtime, device, locale }: AppProps) {
  const [router] = useState(() => createHashRouter(routes));
  return (
    <CrashBoundary>
      <I18nProvider {...(locale ? { initial: locale } : {})}>
        <RuntimeProvider runtime={runtime}>
          <SessionProvider device={device}>
            <XapiForwarding />
            <KeyKeeper />
            <SyncProvider service={device.sync}>
              <RangesProvider services={device.ranges}>
                <RouterProvider router={router} />
              </RangesProvider>
            </SyncProvider>
          </SessionProvider>
        </RuntimeProvider>
      </I18nProvider>
    </CrashBoundary>
  );
}
