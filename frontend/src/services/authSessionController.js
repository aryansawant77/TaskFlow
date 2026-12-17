import {
  getCurrentUser as defaultGetCurrentUser,
  loginUser as defaultLoginUser,
  logoutUser as defaultLogoutUser,
  registerUser as defaultRegisterUser,
} from './authService.js';
import { normalizeApiError } from './apiError.js';
import {
  ensureCsrfToken as defaultEnsureCsrfToken,
  preparePostLoginCsrf as defaultPreparePostLoginCsrf,
  resetAuthSessionState as defaultResetAuthSessionState,
} from './csrfService.js';
import { clearApplicationQueryCache as defaultClearCache } from './queryClient.js';

/**
 * Pure, StrictMode-safe authentication state coordinator backing AuthProvider.
 * Separates network/cache/CSRF orchestration from React rendering so every edge
 * case (concurrency, stale responses, session expiration, account switch) is
 * directly testable.
 */
export const createAuthSessionController = ({
  authApi = {
    registerUser: defaultRegisterUser,
    loginUser: defaultLoginUser,
    getCurrentUser: defaultGetCurrentUser,
    logoutUser: defaultLogoutUser,
  },
  csrf = {
    ensureCsrfToken: defaultEnsureCsrfToken,
    preparePostLoginCsrf: defaultPreparePostLoginCsrf,
    resetAuthSessionState: defaultResetAuthSessionState,
  },
  clearCache = defaultClearCache,
  onStateChange = () => {},
  onSessionExpiredNotice = () => {},
  onAccountSwitchedNotice = () => {},
  onBroadcastSessionChange = null,
} = {}) => {
  let broadcastHandler = onBroadcastSessionChange;
  let state = {
    user: null,
    isInitializing: true,
    isLoggingIn: false,
    isRegistering: false,
    isLoggingOut: false,
    sessionError: null,
    logoutError: null,
    sessionEpoch: 0,
  };

  let authGeneration = 0;
  let hasInitialized = false;
  let inFlightRestore = null;
  let loginLocked = false;
  let registerLocked = false;
  let logoutLocked = false;

  const setState = (patch) => {
    state = typeof patch === 'function' ? patch(state) : { ...state, ...patch };
    onStateChange(state);
  };

  const getState = () => state;

  const finalizeSignedOut = async () => {
    csrf.resetAuthSessionState();
    await clearCache();
    setState((prev) => ({
      ...prev,
      user: null,
      sessionError: null,
      logoutError: null,
      sessionEpoch: prev.sessionEpoch + 1,
    }));
  };

  const restoreSession = async ({ force = false } = {}) => {
    if (!force && inFlightRestore) {
      return inFlightRestore;
    }

    if (!force && hasInitialized) {
      return state.user;
    }

    const requestGen = authGeneration;
    if (force) {
      setState({ sessionError: null, isInitializing: true });
    }

    const restorePromise = (async () => {
      try {
        const currentUser = await authApi.getCurrentUser();
        if (requestGen !== authGeneration) {
          return state.user;
        }

        setState({
          user: currentUser,
          sessionError: null,
          logoutError: null,
        });

        Promise.resolve(csrf.ensureCsrfToken()).catch(() => {});
        return currentUser;
      } catch (error) {
        if (requestGen !== authGeneration) {
          return state.user;
        }

        const normalized = normalizeApiError(error);

        if (normalized.status === 401) {
          csrf.resetAuthSessionState();
          await clearCache();
          setState({
            user: null,
            sessionError: null,
            logoutError: null,
          });
        } else {
          await clearCache();
          setState({
            user: null,
            sessionError:
              normalized.message ||
              'Unable to reach the TaskFlow server. Please check your connection.',
          });
        }
        return null;
      } finally {
        hasInitialized = true;
        if (requestGen === authGeneration) {
          setState({ isInitializing: false });
        }
        if (inFlightRestore === restorePromise) {
          inFlightRestore = null;
        }
      }
    })();

    inFlightRestore = restorePromise;
    return restorePromise;
  };

  const register = async (payload) => {
    if (registerLocked) return null;
    registerLocked = true;
    setState({ isRegistering: true });

    try {
      return await authApi.registerUser(payload);
    } finally {
      registerLocked = false;
      setState({ isRegistering: false });
    }
  };

  const login = async (payload) => {
    if (loginLocked) return null;
    loginLocked = true;
    setState({ isLoggingIn: true });

    authGeneration += 1;
    const loginGen = authGeneration;

    try {
      const result = await authApi.loginUser(payload);
      if (loginGen !== authGeneration) {
        return null;
      }

      await clearCache();

      // Rotate post-login CSRF separately without re-running login credentials on CSRF failure
      try {
        await csrf.preparePostLoginCsrf({ prefetch: true });
      } catch {
        csrf.resetAuthSessionState();
      }

      let verifiedUser = result.user;
      try {
        const fullProfile = await authApi.getCurrentUser();
        if (fullProfile) {
          verifiedUser = fullProfile;
        }
      } catch {
        // Retain verified login user if follow-up profile metadata fetch fails
      }

      if (loginGen !== authGeneration) {
        return null;
      }

      hasInitialized = true;
      setState((prev) => ({
        ...prev,
        user: verifiedUser,
        isInitializing: false,
        sessionError: null,
        logoutError: null,
        sessionEpoch: prev.sessionEpoch + 1,
      }));

      broadcastHandler?.();

      return {
        user: verifiedUser,
        message: result.message,
      };
    } finally {
      loginLocked = false;
      setState({ isLoggingIn: false });
    }
  };

  const logout = async () => {
    if (logoutLocked) return { success: false };
    logoutLocked = true;
    setState({ isLoggingOut: true, logoutError: null });
    authGeneration += 1;

    try {
      await authApi.logoutUser();
      await finalizeSignedOut();
      broadcastHandler?.();
      return { success: true };
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.status === 401) {
        await finalizeSignedOut();
        broadcastHandler?.();
        return { success: true, alreadyExpired: true };
      }

      const errorMessage =
        normalized.message ||
        'Unable to reach the server to invalidate your session. Please retry.';
      setState({ logoutError: errorMessage });
      return { success: false, error: normalized };
    } finally {
      logoutLocked = false;
      setState({ isLoggingOut: false });
    }
  };

  const handleSessionExpired = async () => {
    if (!state.user) {
      return false;
    }

    authGeneration += 1;
    await finalizeSignedOut();
    onSessionExpiredNotice();
    return true;
  };

  const refreshUser = async () => {
    const reqGen = authGeneration;
    const latestUser = await authApi.getCurrentUser();
    if (reqGen === authGeneration && latestUser) {
      setState({ user: latestUser });
    }
    return latestUser;
  };

  const clearLogoutError = () => {
    setState({ logoutError: null });
  };

  const syncUser = (nextUser) => {
    if (!nextUser || !state.user || nextUser.id !== state.user.id) {
      return false;
    }
    setState({ user: { ...state.user, ...nextUser } });
    return true;
  };

  const completePasswordChangeLogout = async () => {
    authGeneration += 1;
    await finalizeSignedOut();
    broadcastHandler?.();
  };

  const setBroadcastHandler = (handler) => {
    broadcastHandler = typeof handler === 'function' ? handler : null;
  };

  /**
   * Revalidates the active session when returning to a tab or notified by another tab.
   * Clears stale private data immediately if another tab logged out or switched users.
   */
  const revalidateActiveSession = async () => {
    if (!state.user || state.isLoggingIn || state.isLoggingOut) {
      return state.user;
    }

    const reqGen = authGeneration;
    const prevUserId = state.user.id;

    try {
      const liveUser = await authApi.getCurrentUser();
      if (reqGen !== authGeneration || !state.user) {
        return state.user;
      }

      if (!liveUser) {
        await handleSessionExpired();
        return null;
      }

      if (liveUser.id !== prevUserId) {
        csrf.resetAuthSessionState();
        await clearCache();
        Promise.resolve(csrf.ensureCsrfToken()).catch(() => {});
        setState((prev) => ({
          ...prev,
          user: liveUser,
          sessionError: null,
          logoutError: null,
          sessionEpoch: prev.sessionEpoch + 1,
        }));
        onAccountSwitchedNotice();
        return liveUser;
      }

      setState({ user: { ...state.user, ...liveUser } });
      return liveUser;
    } catch (error) {
      if (reqGen !== authGeneration) {
        return state.user;
      }
      const normalized = normalizeApiError(error);
      if (normalized.status === 401) {
        await handleSessionExpired();
        return null;
      }
      return state.user;
    }
  };

  return {
    getState,
    restoreSession,
    register,
    login,
    logout,
    handleSessionExpired,
    refreshUser,
    clearLogoutError,
    syncUser,
    completePasswordChangeLogout,
    revalidateActiveSession,
    setBroadcastHandler,
  };
};
