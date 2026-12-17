import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { SessionLoader } from '../components/auth/SessionLoader.jsx';
import { ROUTES } from '../utils/constants.js';
import { sanitizeReturnPath } from '../utils/authUtils.js';

/**
 * Wraps public authentication routes (/login, /register) and redirects
 * already-authenticated users to their validated workspace destination.
 */
export const PublicRoute = () => {
  const location = useLocation();
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <SessionLoader />;
  }

  if (isAuthenticated) {
    const target = sanitizeReturnPath(location.state?.from, ROUTES.DASHBOARD);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
};
