import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '../utils/constants.js';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { PublicRoute } from './PublicRoute.jsx';
import { SessionLoader } from '../components/auth/SessionLoader.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useAuth } from '../hooks/useAuth.js';

const AuthLayout = lazy(() =>
  import('../layouts/AuthLayout.jsx').then((m) => ({ default: m.AuthLayout }))
);
const DashboardLayout = lazy(() =>
  import('../layouts/DashboardLayout.jsx').then((m) => ({
    default: m.DashboardLayout,
  }))
);

const Login = lazy(() =>
  import('../pages/Login.jsx').then((m) => ({ default: m.Login }))
);
const Register = lazy(() =>
  import('../pages/Register.jsx').then((m) => ({ default: m.Register }))
);
const Dashboard = lazy(() =>
  import('../pages/Dashboard.jsx').then((m) => ({ default: m.Dashboard }))
);
const AllTasks = lazy(() =>
  import('../pages/AllTasks.jsx').then((m) => ({ default: m.AllTasks }))
);
const Today = lazy(() =>
  import('../pages/Today.jsx').then((m) => ({ default: m.Today }))
);
const Upcoming = lazy(() =>
  import('../pages/Upcoming.jsx').then((m) => ({ default: m.Upcoming }))
);
const Pending = lazy(() =>
  import('../pages/Pending.jsx').then((m) => ({ default: m.Pending }))
);
const Completed = lazy(() =>
  import('../pages/Completed.jsx').then((m) => ({ default: m.Completed }))
);
const Overdue = lazy(() =>
  import('../pages/Overdue.jsx').then((m) => ({ default: m.Overdue }))
);
const Profile = lazy(() =>
  import('../pages/Profile.jsx').then((m) => ({ default: m.Profile }))
);
const NotFound = lazy(() =>
  import('../pages/NotFound.jsx').then((m) => ({ default: m.NotFound }))
);

const RouteLoadingFallback = () => (
  <div className="flex min-h-[45vh] items-center justify-center p-6">
    <Spinner size="md" label="Loading page" />
  </div>
);

const RootRedirect = () => {
  const { isAuthenticated, isInitializing, sessionError, restoreSession } = useAuth();

  if (isInitializing) {
    return <SessionLoader />;
  }

  if (sessionError && !isAuthenticated) {
    return (
      <SessionLoader
        error={sessionError}
        onRetry={() => restoreSession({ force: true })}
      />
    );
  }

  return (
    <Navigate
      to={isAuthenticated ? ROUTES.DASHBOARD : ROUTES.LOGIN}
      replace
    />
  );
};

/**
 * Central application route configuration with route-level code splitting,
 * PublicRoute auth redirects, and ProtectedRoute session verification.
 */
export const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path={ROUTES.HOME} element={<RootRedirect />} />

        {/* Public Authentication Routes */}
        <Route element={<PublicRoute />}>
          <Route element={<AuthLayout />}>
            <Route path={ROUTES.LOGIN} element={<Login />} />
            <Route path={ROUTES.REGISTER} element={<Register />} />
          </Route>
        </Route>

        {/* Protected Workspace Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
            <Route path={ROUTES.TASKS} element={<AllTasks />} />
            <Route path={ROUTES.TODAY} element={<Today />} />
            <Route path={ROUTES.UPCOMING} element={<Upcoming />} />
            <Route path={ROUTES.PENDING} element={<Pending />} />
            <Route path={ROUTES.COMPLETED} element={<Completed />} />
            <Route path={ROUTES.OVERDUE} element={<Overdue />} />
            <Route path={ROUTES.PROFILE} element={<Profile />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};
