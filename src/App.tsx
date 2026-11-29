import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AskQueueLessWidget } from './components/AskQueueLessWidget.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { MOTION_EASE, MotionPreferencesBridge } from './components/MotionPrimitives.tsx';
import { ToastViewport } from './components/UiPolish.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AccessibilityPage } from './pages/AccessibilityPage.tsx';
import { AdminPortalPage } from './pages/AdminPortal.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { FeaturesPage } from './pages/FeaturesPage.tsx';
import { HowItWorksPage } from './pages/HowItWorksPage.tsx';
import { KioskPage } from './pages/KioskPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { PrivacyPage, TermsPage } from './pages/LegalPages.tsx';
import { LiveBoardPage } from './pages/LiveBoardPage.tsx';
import { OrganisationPortalPage } from './pages/OrganisationPortal.tsx';
import { OrganisationsPage } from './pages/OrganisationsPage.tsx';
import { RegisterOrganisationPage } from './pages/RegisterOrganisationPage.tsx';
import { StaffPortalPage } from './pages/StaffPortal.tsx';
import { BookTokenPage } from './pages/customer/BookTokenPage.tsx';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage.tsx';
import { CustomerLayout } from './pages/customer/CustomerLayout.tsx';
import {
  ActiveTokensPage,
  BookingHistoryPage,
  CustomerFeedbackPage,
  CustomerProfilePage,
  FamilyProfilesPage,
  NotificationsPage,
} from './pages/customer/CustomerSubPages.tsx';
import { TrackTokenPage } from './pages/customer/TrackTokenPage.tsx';
import type { UserRole } from './shared/types.ts';

const GlobalAccessibilityAndToasts: React.FC = () => {
  const { toasts, dismissToast, liveAnnouncement, announce, user } = useApp();
  const navigate = useNavigate();

  // Global keyboard navigation shortcuts (Alt + Key) — skips when typing in inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      const key = e.key.toLowerCase();
      if (key === 'h') {
        e.preventDefault();
        navigate('/');
        announce('Navigated to Home');
      } else if (key === 'b') {
        e.preventDefault();
        navigate('/customer/book');
        announce('Navigated to Book a Token');
      } else if (key === 'o') {
        e.preventDefault();
        navigate('/organisations');
        announce('Navigated to Explore Organisations');
      } else if (key === 'a') {
        e.preventDefault();
        navigate('/accessibility');
        announce('Navigated to Accessibility Settings');
      } else if (key === 'n') {
        e.preventDefault();
        navigate('/customer/notifications');
        announce('Navigated to Notifications');
      } else if (key === 'l') {
        e.preventDefault();
        navigate('/live-board');
        announce('Navigated to Live Reception Board');
      } else if (key === 'd') {
        e.preventDefault();
        const dest =
          user?.role === 'platform_admin'
            ? '/admin/dashboard'
            : user?.role === 'organisation_owner' || user?.role === 'organisation_admin'
              ? '/organisation/dashboard'
              : user?.role === 'staff_operator'
                ? '/staff/dashboard'
                : '/customer/dashboard';
        navigate(dest);
        announce('Navigated to Dashboard');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, announce, user?.role]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#246BFD] focus:text-white focus:font-semibold"
      >
        Skip to main content
      </a>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

const AnimatedRoutes: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        id="main-content"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.28, ease: MOTION_EASE }}
      >
        <Routes location={location}>{children}</Routes>
      </motion.div>
    </AnimatePresence>
  );
};

const ProtectedRoute: React.FC<{ allowedRoles?: UserRole[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070B18] text-sm text-slate-300">
        Loading SmartQueue session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'platform_admin'
        ? '/admin/dashboard'
        : user.role === 'organisation_owner' || user.role === 'organisation_admin'
          ? '/organisation/dashboard'
          : user.role === 'staff_operator'
            ? '/staff/dashboard'
            : '/customer/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};

const RootEntryRoute: React.FC = () => {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070B18] text-sm text-slate-300">
        Loading SmartQueue...
      </div>
    );
  }

  if (user) {
    const dest =
      user.role === 'platform_admin'
        ? '/admin/dashboard'
        : user.role === 'organisation_owner' || user.role === 'organisation_admin'
          ? '/organisation/dashboard'
          : user.role === 'staff_operator'
            ? '/staff/dashboard'
            : '/customer/dashboard';
    return <Navigate to={dest} replace />;
  }

  return <LoginPage entryMode />;
};

const CustomerDiscoverRoute: React.FC = () => (
  <CustomerLayout activeStep={2}>
    <OrganisationsPage embedded />
  </CustomerLayout>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MotionPreferencesBridge>
        <BrowserRouter>
          <GlobalAccessibilityAndToasts />
          <AnimatedRoutes>
            {/* Login-First Root Entry + Public Overview & Discovery Routes */}
            <Route path="/" element={<RootEntryRoute />} />
            <Route path="/home" element={<LandingPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/organisations" element={<OrganisationsPage />} />
            <Route path="/register-organisation" element={<RegisterOrganisationPage />} />
            <Route path="/accessibility" element={<AccessibilityPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signin" element={<LoginPage />} />
            <Route path="/customer/login" element={<LoginPage initialRole="customer" />} />
            <Route path="/staff/login" element={<LoginPage initialRole="staff" />} />
            <Route path="/organisation/login" element={<LoginPage initialRole="organisation" />} />
            <Route path="/admin/login" element={<LoginPage initialRole="admin" />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/signup" element={<RegisterPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Public Live Reception Board & Self-Service Kiosk */}
            <Route path="/live-board/:branchId" element={<LiveBoardPage />} />
            <Route path="/live-board" element={<LiveBoardPage />} />
            <Route path="/kiosk/:branchId" element={<KioskPage />} />

            {/* Customer Portal (Authenticated) */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/discover"
              element={
                <ProtectedRoute>
                  <CustomerDiscoverRoute />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/book"
              element={
                <ProtectedRoute>
                  <BookTokenPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/tokens"
              element={
                <ProtectedRoute>
                  <ActiveTokensPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/active-tokens"
              element={
                <ProtectedRoute>
                  <ActiveTokensPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/track/:tokenId"
              element={
                <ProtectedRoute>
                  <TrackTokenPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/history"
              element={
                <ProtectedRoute>
                  <BookingHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/family"
              element={
                <ProtectedRoute>
                  <FamilyProfilesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/feedback"
              element={
                <ProtectedRoute>
                  <CustomerFeedbackPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/profile"
              element={
                <ProtectedRoute>
                  <CustomerProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Staff Operator Portal */}
            <Route
              path="/staff/dashboard"
              element={
                <ProtectedRoute allowedRoles={['staff_operator', 'organisation_admin', 'organisation_owner', 'platform_admin']}>
                  <StaffPortalPage section="dashboard" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff/queue"
              element={
                <ProtectedRoute allowedRoles={['staff_operator', 'organisation_admin', 'organisation_owner', 'platform_admin']}>
                  <StaffPortalPage section="queue" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff/qr-checkin"
              element={
                <ProtectedRoute allowedRoles={['staff_operator', 'organisation_admin', 'organisation_owner', 'platform_admin']}>
                  <StaffPortalPage section="qr" />
                </ProtectedRoute>
              }
            />

            {/* Organisation Management Portal */}
            <Route
              path="/organisation/dashboard"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="dashboard" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/branches"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="branches" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/services"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="services" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/counters"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="counters" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/staff"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="staff" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/queue"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="queue" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/heatmap"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="heatmap" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/reports"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="reports" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/feedback"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="feedback" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organisation/settings"
              element={
                <ProtectedRoute allowedRoles={['organisation_owner', 'organisation_admin', 'platform_admin']}>
                  <OrganisationPortalPage section="settings" />
                </ProtectedRoute>
              }
            />

            {/* Platform Administrator Portal */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="dashboard" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/organisations"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="organisations" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="users" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/regions"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="regions" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/languages"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="languages" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="analytics" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="settings" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['platform_admin']}>
                  <AdminPortalPage section="audit-logs" />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </AnimatedRoutes>
          <AskQueueLessWidget />
        </BrowserRouter>
        </MotionPreferencesBridge>
      </AppProvider>
    </ErrorBoundary>
  );
}
