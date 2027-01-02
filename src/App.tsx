import { Suspense, useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router';
import { AuthProvider, MembersOnly } from './account/AuthProvider';
import { hasSavedSession } from './account/supabase';
import { Connection } from './components/Connection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Toaster } from './components/Toaster';
import { MayStartOver } from './components/LoadProblem';
import { PageProblem } from './components/PageProblem';
import { inApp } from './lib/app';
import { lazyPart } from './lib/lazyPart';
import { useBrowserMessages } from './lib/useBrowserMessages';
import { useNewVersion } from './lib/useNewVersion';
import { DeleteAccountPage } from './pages/DeleteAccountPage';
import { EmailLinkPage } from './pages/EmailLinkPage';
import { HomePage, ProgramPreview } from './pages/HomePage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { NotFoundPage } from './pages/NotFoundPage';
import { ForgotPasswordPage, NewPasswordPage } from './pages/PasswordPages';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { t } from './i18n';

// Visitors don't need the pages of members, and members have them ready soon after the first one opens.
const memberParts = {
  program: () => import('./pages/YourProgramPage'),
  week: () => import('./pages/MyWeekPage'),
  questions: () => import('./pages/OnboardingPage'),
  calendar: () => import('./pages/CalendarPage'),
  progress: () => import('./pages/ProgressPage'),
  reports: () => import('./pages/ReportPages'),
  measurements: () => import('./pages/MeasurementsPage'),
  profile: () => import('./pages/ProfilePage'),
  food: () => import('./pages/NutritionPage'),
  sleep: () => import('./pages/SleepPage'),
  year: () => import('./pages/YearPage'),
  chat: () => import('./pages/MessagesPage'),
  workouts: () => import('./pages/WorkoutPages'),
  summary: () => import('./pages/SummaryPage'),
  activity: () => import('./pages/ActivityPage'),
};
const MyWeekPage = lazyPart(() => memberParts.week().then((page) => page.MyWeekPage));
const OnboardingPage = lazyPart(() => memberParts.questions().then((page) => page.OnboardingPage));
const YourProgramPage = lazyPart(() => memberParts.program().then((page) => page.YourProgramPage));
const CalendarPage = lazyPart(() => memberParts.calendar().then((page) => page.CalendarPage));
const ProgressPage = lazyPart(() => memberParts.progress().then((page) => page.ProgressPage));
const RecordsPage = lazyPart(() => memberParts.reports().then((page) => page.RecordsPage));
const ExerciseHistoryPage = lazyPart(() => memberParts.reports().then((page) => page.ExerciseHistoryPage));
const MusclesPage = lazyPart(() => memberParts.reports().then((page) => page.MusclesPage));
const MonthPage = lazyPart(() => memberParts.reports().then((page) => page.MonthPage));
const MeasurementsPage = lazyPart(() => memberParts.measurements().then((page) => page.MeasurementsPage));
const ProfilePage = lazyPart(() => memberParts.profile().then((page) => page.ProfilePage));
const NutritionPage = lazyPart(() => memberParts.food().then((page) => page.NutritionPage));
const SleepPage = lazyPart(() => memberParts.sleep().then((page) => page.SleepPage));
const YearPage = lazyPart(() => memberParts.year().then((page) => page.YearPage));
const MessagesPage = lazyPart(() => memberParts.chat().then((page) => page.MessagesPage));
const AddWorkoutPage = lazyPart(() => memberParts.workouts().then((page) => page.AddWorkoutPage));
const EditWorkoutPage = lazyPart(() => memberParts.workouts().then((page) => page.EditWorkoutPage));
const SummaryPage = lazyPart(() => memberParts.summary().then((page) => page.SummaryPage));
const ActivityPage = lazyPart(() => memberParts.activity().then((page) => page.ActivityPage));

/** Loads the pages of members while nothing else goes on: when someone is signed in here, or is about to sign in. */
function useMemberParts(pathname: string) {
  const soon = hasSavedSession() || pathname === '/hyr' || pathname === '/regjistrohu';
  useEffect(() => {
    if (!soon) return;
    // What fails here loads when the page is opened.
    const timer = setTimeout(() => Object.values(memberParts).forEach((load) => load().catch(() => {})), 1500);
    return () => clearTimeout(timer);
  }, [soon]);
}

// These hold the moving figures, so they load only when someone opens them.
const ExercisesPage = lazyPart(() => import('./pages/ExercisesPage').then((page) => page.ExercisesPage));
const ExercisePage = lazyPart(() => import('./pages/ExercisePage').then((page) => page.ExercisePage));
// Only admins open this, and only on the website.
const AdminPages = import.meta.env.MODE === 'app' ? NotFoundPage : lazyPart(() => import('./admin/AdminPages').then((page) => page.AdminPages));
const ProgramsPage = lazyPart(() => import('./pages/ProgramsPage').then((page) => page.ProgramsPage));
const MyExercisesPage = lazyPart(() => import('./pages/MyExercisesPage').then((page) => page.MyExercisesPage));
const PowerliftingPage = lazyPart(() => import('./pages/PowerliftingPage').then((page) => page.PowerliftingPage));
const OwnProgramPage = lazyPart(() => import('./pages/OwnProgramPage').then((page) => page.OwnProgramPage));
const TravelPage = lazyPart(() => import('./pages/TravelPage').then((page) => page.TravelPage));
const FirstDayPage = lazyPart(() => import('./pages/FirstDayPage').then((page) => page.FirstDayPage));
const HiitPage = lazyPart(() => import('./pages/HiitPage').then((page) => page.HiitPage));
const StretchPage = lazyPart(() => import('./pages/StretchPage').then((page) => page.StretchPage));
const WalkPage = lazyPart(() => import('./pages/WalkPage').then((page) => page.WalkPage));
const RunningPage = lazyPart(() => import('./pages/RunningPage').then((page) => page.RunningPage));
const ActivitiesPage = lazyPart(() => import('./pages/ActivitiesPage').then((page) => page.ActivitiesPage));
const SwimmingPage = lazyPart(() => import('./pages/SwimmingPage').then((page) => page.SwimmingPage));
const RunPage = lazyPart(() => import('./pages/RunPage').then((page) => page.RunPage));
const TimerPage = lazyPart(() => import('./pages/TimerPage').then((page) => page.TimerPage));
const AerobicsPage = lazyPart(() => import('./pages/AerobicsPage').then((page) => page.AerobicsPage));
const TestPage = lazyPart(() => import('./pages/TestPage').then((page) => page.TestPage));
const TrainingPage = lazyPart(() => import('./pages/TrainingPage').then((page) => page.TrainingPage));

/** The part that a public page needs to show what the build wrote. */
export async function loadPublicPart(pathname: string) {
  if (pathname === '/ushtrimet') await ExercisesPage.load();
  else if (pathname.startsWith('/ushtrimet/')) await ExercisePage.load();
  else if (pathname === '/') await ProgramPreview.load();
}

/** In the admin panel, a list keeps its place while something opens beside it. */
const samePanel = (before: string, now: string) => now.startsWith('/admin/') && before !== now && /^\/admin\/[^/]+/.exec(before)?.[0] === /^\/admin\/[^/]+/.exec(now)?.[0] && matchMedia('(min-width: 900px)').matches;

/** Scrolls to the #section in the address, or to the top on a new page. */
function useScrollToSection() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const lastPage = useRef('');
  useEffect(() => {
    // Choosing a sport only replaces the ?query, so the reader stays where they are.
    const before = lastPage.current;
    const samePage = before === pathname;
    lastPage.current = pathname;
    if (samePage && type === 'REPLACE') return;
    if (samePanel(before, pathname)) return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, key, type]);
}

export function App() {
  useScrollToSection();
  const { pathname } = useLocation();
  useMemberParts(pathname);
  useBrowserMessages();
  useNewVersion(pathname);
  return (
    <AuthProvider>
      <a className="skip-link" href="#content">{t('Kalo te përmbajtja')}</a>
      <Header />
      <Toaster />
      {inApp && <Connection />}
      <main id="content" tabIndex={-1}>
        <PageProblem page={pathname}>
          <Suspense fallback={<p className="page-status" role="status">{t('Po hapet…')}</p>}>
            <MayStartOver><Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/ushtrimet" element={<ExercisesPage />} />
              <Route path="/ushtrimet/:slug" element={<ExercisePage />} />
              <Route path="/regjistrohu" element={<SignUpPage />} />
              <Route path="/hyr" element={<SignInPage />} />
              <Route path="/konfirmo" element={<EmailLinkPage />} />
              <Route path="/harrova-fjalekalimin" element={<ForgotPasswordPage />} />
              <Route path="/fjalekalim-i-ri" element={<NewPasswordPage />} />
              <Route path="/fillimi" element={<MembersOnly><OnboardingPage /></MembersOnly>} />
              <Route path="/fillimi/programi" element={<MembersOnly><YourProgramPage /></MembersOnly>} />
              <Route path="/java-ime" element={<MembersOnly><MyWeekPage /></MembersOnly>} />
              <Route path="/programi-im" element={<MembersOnly><ProgramsPage /></MembersOnly>} />
              <Route path="/programi-im/ushtrimet" element={<MembersOnly><MyExercisesPage /></MembersOnly>} />
              <Route path="/programi-im/:id" element={<MembersOnly><OwnProgramPage /></MembersOnly>} />
              <Route path="/forca" element={<MembersOnly><PowerliftingPage /></MembersOnly>} />
              <Route path="/gjumi" element={<MembersOnly><SleepPage /></MembersOnly>} />
              <Route path="/ushqimi" element={<MembersOnly><NutritionPage /></MembersOnly>} />
              <Route path="/mesazhet" element={<MembersOnly><MessagesPage /></MembersOnly>} />
              <Route path="/profili" element={<MembersOnly><ProfilePage /></MembersOnly>} />
              <Route path="/stervitja" element={<MembersOnly><TrainingPage /></MembersOnly>} />
              <Route path="/udhetim" element={<MembersOnly><TravelPage /></MembersOnly>} />
              <Route path="/dita-e-pare" element={<MembersOnly><FirstDayPage /></MembersOnly>} />
              <Route path="/ora-hiit" element={<MembersOnly><HiitPage /></MembersOnly>} />
              <Route path="/ecja" element={<MembersOnly><WalkPage /></MembersOnly>} />
              <Route path="/vrapimi" element={<MembersOnly><RunningPage /></MembersOnly>} />
              <Route path="/aktivitetet" element={<MembersOnly><ActivitiesPage /></MembersOnly>} />
              <Route path="/noti" element={<MembersOnly><SwimmingPage /></MembersOnly>} />
              <Route path="/vrapo" element={<MembersOnly><RunPage /></MembersOnly>} />
              <Route path="/kohematesi" element={<MembersOnly><TimerPage /></MembersOnly>} />
              <Route path="/ora-e-aerobise" element={<MembersOnly><AerobicsPage /></MembersOnly>} />
              <Route path="/kalendari" element={<MembersOnly><CalendarPage /></MembersOnly>} />
              <Route path="/kalendari/shto" element={<MembersOnly><AddWorkoutPage /></MembersOnly>} />
              <Route path="/kalendari/aktivitet" element={<MembersOnly><ActivityPage /></MembersOnly>} />
              <Route path="/kalendari/:id/zgjatjet" element={<MembersOnly><StretchPage /></MembersOnly>} />
              <Route path="/kalendari/:id/permbledhja" element={<MembersOnly><SummaryPage /></MembersOnly>} />
              <Route path="/kalendari/:id" element={<MembersOnly><EditWorkoutPage /></MembersOnly>} />
              <Route path="/viti" element={<MembersOnly><YearPage /></MembersOnly>} />
              <Route path="/progresi" element={<MembersOnly><ProgressPage /></MembersOnly>} />
              <Route path="/progresi/rekordet" element={<MembersOnly><RecordsPage /></MembersOnly>} />
              <Route path="/progresi/ushtrimi/:id" element={<MembersOnly><ExerciseHistoryPage /></MembersOnly>} />
              <Route path="/progresi/muskujt" element={<MembersOnly><MusclesPage /></MembersOnly>} />
              <Route path="/progresi/muaji" element={<MembersOnly><MonthPage /></MembersOnly>} />
              <Route path="/progresi/masat" element={<MembersOnly><MeasurementsPage /></MembersOnly>} />
              <Route path="/testi" element={<MembersOnly><TestPage /></MembersOnly>} />
              <Route path="/admin/*" element={<MembersOnly><AdminPages /></MembersOnly>} />
              <Route path="/privatesia" element={<PrivacyPage />} />
              <Route path="/kushtet" element={<TermsPage />} />
              <Route path="/fshi-llogarine" element={<DeleteAccountPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes></MayStartOver>
          </Suspense>
        </PageProblem>
      </main>
      <Footer />
    </AuthProvider>
  );
}
