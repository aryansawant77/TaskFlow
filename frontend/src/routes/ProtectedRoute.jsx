import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { SessionLoader } from '../components/auth/SessionLoader.jsx';
import { ROUTES } from '../utils/constants.js';
import { sanitizeReturnPath } from '../utils/authUtils.js';

/**
 * Guards authenticated workspace routes. Waits until startup session verification
 * completes so protected content never flashes before auth state resolves.
 */
export const ProtectedRoute = () => {
  const location = useLocation();
  const {
    isAuthenticated,
    isInitializing,
    sessionError,
    restoreSession,
  } = useAuth();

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

  if (!isAuthenticated) {
    const returnTo = sanitizeReturnPath(location, ROUTES.DASHBOARD);
    return (
      <Navigate
        to={ROUTES.LOGIN}
        replace
        state={{ from: returnTo }}
      />
    );
  }

  return <Outlet />;
};
