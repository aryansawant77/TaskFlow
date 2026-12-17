import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './authContext.js';
import { createAuthSessionController } from '../services/authSessionController.js';
import { setUnauthorizedHandler } from '../services/api.js';

const AUTH_BROADCAST_CHANNEL = 'taskflow-auth-sync';
const TAB_REVALIDATE_THROTTLE_MS = 15 * 1000;

/**
 * Authoritative authentication provider backed by HTTP-only cookie sessions
 * (`GET /api/auth/me`). Synchronizes session changes across open browser tabs
 * without storing JWTs or sensitive account details in Web Storage.
 */
export const AuthProvider = ({ children }) => {
  const lastRevalidateAtRef = useRef(0);

  const [authState, setAuthState] = useState({
    user: null,
    isInitializing: true,
    isLoggingIn: false,
    isRegistering: false,
    isLoggingOut: false,
    sessionError: null,
    logoutError: null,
    sessionEpoch: 0,
  });

  const [controller] = useState(() =>
    createAuthSessionController({
      onStateChange: (next) => setAuthState(next),
      onSessionExpiredNotice: () => {
        toast.error('Your session has expired. Please sign in again.');
      },
      onAccountSwitchedNotice: () => {
        toast('Active account changed in another tab. Workspace updated.');
      },
    })
  );

  useEffect(() => {
    void controller.restoreSession();
    const unregisterUnauthorized = setUnauthorizedHandler(() => {
      void controller.handleSessionExpired();
    });

    let channel = null;
    if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
      channel = new window.BroadcastChannel(AUTH_BROADCAST_CHANNEL);
      controller.setBroadcastHandler(() => {
        channel.postMessage({ type: 'SESSION_CHANGED' });
      });
      channel.onmessage = (event) => {
        if (event?.data?.type === 'SESSION_CHANGED') {
          lastRevalidateAtRef.current = Date.now();
          void controller.revalidateActiveSession();
        }
      };
    }

    const handleTabReturn = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') {
        return;
      }
      const now = Date.now();
      if (now - lastRevalidateAtRef.current < TAB_REVALIDATE_THROTTLE_MS) {
        return;
      }
      lastRevalidateAtRef.current = now;
      void controller.revalidateActiveSession();
    };

    document.addEventListener('visibilitychange', handleTabReturn);
    window.addEventListener('focus', handleTabReturn);

    return () => {
      unregisterUnauthorized();
      controller.setBroadcastHandler(null);
      document.removeEventListener('visibilitychange', handleTabReturn);
      window.removeEventListener('focus', handleTabReturn);
      if (channel) {
        channel.close();
      }
    };
  }, [controller]);

  const value = {
    ...authState,
    isAuthenticated: Boolean(authState.user),
    register: controller.register,
    login: controller.login,
    logout: controller.logout,
    restoreSession: controller.restoreSession,
    refreshUser: controller.refreshUser,
    clearLogoutError: controller.clearLogoutError,
    syncUser: controller.syncUser,
    completePasswordChangeLogout: controller.completePasswordChangeLogout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
