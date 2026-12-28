import { Suspense, useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router';
import { AuthProvider, MembersOnly } from './account/AuthProvider';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PageProblem } from './components/PageProblem';
import { lazyPart } from './lib/lazyPart';
import { useNewVersion } from './lib/useNewVersion';
import { CalendarPage } from './pages/CalendarPage';
import { DeleteAccountPage } from './pages/DeleteAccountPage';
import { EmailLinkPage } from './pages/EmailLinkPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { MessagesPage } from './pages/MessagesPage';
import { MyWeekPage } from './pages/MyWeekPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { NutritionPage } from './pages/NutritionPage';
import { ProgressPage } from './pages/ProgressPage';
import { ForgotPasswordPage, NewPasswordPage } from './pages/PasswordPages';
import { ProfilePage } from './pages/ProfilePage';
import { SleepPage } from './pages/SleepPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { YearPage } from './pages/YearPage';
import { YourProgramPage } from './pages/YourProgramPage';
import { AddWorkoutPage, EditWorkoutPage } from './pages/WorkoutPages';
import { t } from './i18n';

// These hold the moving figures, so they load only when someone opens them.
const ExercisesPage = lazyPart(() => import('./pages/ExercisesPage').then((page) => page.ExercisesPage));
const ExercisePage = lazyPart(() => import('./pages/ExercisePage').then((page) => page.ExercisePage));
// Only admins open this.
const AdminPages = lazyPart(() => import('./admin/AdminPages').then((page) => page.AdminPages));
const OwnProgramPage = lazyPart(() => import('./pages/OwnProgramPage').then((page) => page.OwnProgramPage));
const TravelPage = lazyPart(() => import('./pages/TravelPage').then((page) => page.TravelPage));
const HiitPage = lazyPart(() => import('./pages/HiitPage').then((page) => page.HiitPage));
const TimerPage = lazyPart(() => import('./pages/TimerPage').then((page) => page.TimerPage));
const AerobicsPage = lazyPart(() => import('./pages/AerobicsPage').then((page) => page.AerobicsPage));
const TestPage = lazyPart(() => import('./pages/TestPage').then((page) => page.TestPage));
const TrainingPage = lazyPart(() => import('./pages/TrainingPage').then((page) => page.TrainingPage));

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
  useNewVersion(pathname);
  return (
    <AuthProvider>
      <a className="skip-link" href="#content">{t('Kalo te përmbajtja')}</a>
      <Header />
      <main id="content" tabIndex={-1}>
        <PageProblem page={pathname}>
          <Suspense>
            <Routes>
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
              <Route path="/programi-im" element={<MembersOnly><OwnProgramPage /></MembersOnly>} />
              <Route path="/gjumi" element={<MembersOnly><SleepPage /></MembersOnly>} />
              <Route path="/ushqimi" element={<MembersOnly><NutritionPage /></MembersOnly>} />
              <Route path="/mesazhet" element={<MembersOnly><MessagesPage /></MembersOnly>} />
              <Route path="/profili" element={<MembersOnly><ProfilePage /></MembersOnly>} />
              <Route path="/stervitja" element={<MembersOnly><TrainingPage /></MembersOnly>} />
              <Route path="/udhetim" element={<MembersOnly><TravelPage /></MembersOnly>} />
              <Route path="/ora-hiit" element={<MembersOnly><HiitPage /></MembersOnly>} />
              <Route path="/kohematesi" element={<MembersOnly><TimerPage /></MembersOnly>} />
              <Route path="/ora-e-aerobise" element={<MembersOnly><AerobicsPage /></MembersOnly>} />
              <Route path="/kalendari" element={<MembersOnly><CalendarPage /></MembersOnly>} />
              <Route path="/kalendari/shto" element={<MembersOnly><AddWorkoutPage /></MembersOnly>} />
              <Route path="/kalendari/:id" element={<MembersOnly><EditWorkoutPage /></MembersOnly>} />
              <Route path="/viti" element={<MembersOnly><YearPage /></MembersOnly>} />
              <Route path="/progresi" element={<MembersOnly><ProgressPage /></MembersOnly>} />
              <Route path="/testi" element={<MembersOnly><TestPage /></MembersOnly>} />
              <Route path="/admin/*" element={<MembersOnly><AdminPages /></MembersOnly>} />
              <Route path="/privatesia" element={<PrivacyPage />} />
              <Route path="/kushtet" element={<TermsPage />} />
              <Route path="/fshi-llogarine" element={<DeleteAccountPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </PageProblem>
      </main>
      <Footer />
    </AuthProvider>
  );
}
