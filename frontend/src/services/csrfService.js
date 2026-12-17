import axios from 'axios';
import {
  API_TIMEOUT_MS,
  CSRF_ENDPOINT,
  resolveApiConfig,
} from '../utils/apiConstants.js';

const createSessionChangedError = () => {
  const error = new Error('Authentication session state changed.');
  error.code = 'ERR_CANCELED';
  error.name = 'CanceledError';
  error.isSessionChange = true;
  return error;
};

/**
 * Factory creating an isolated in-memory CSRF token manager.
 * - Never persists tokens in localStorage, sessionStorage, or cookies manually.
 * - Deduplicates concurrent CSRF requests through a shared in-flight promise.
 * - Prevents stale pre-login or prior-session fetches from overwriting newer state.
 *
 * @param {{ fetchToken: (options?: { signal?: AbortSignal }) => Promise<string> }} options
 */
export const createCsrfManager = ({ fetchToken }) => {
  let currentToken = null;
  let inFlightPromise = null;
  let inFlightGeneration = null;
  let sessionGeneration = 0;

  const getCsrfToken = () => currentToken;

  const getSessionGeneration = () => sessionGeneration;

  /**
   * Invalidates cached CSRF state and advances the session generation so any
   * pre-existing in-flight token fetch cannot restore a stale token.
   */
  const advanceSession = () => {
    sessionGeneration += 1;
    currentToken = null;
    inFlightPromise = null;
    inFlightGeneration = null;
    return sessionGeneration;
  };

  const clearCsrfToken = () => {
    advanceSession();
  };

  const refreshCsrfToken = ({ signal } = {}) => {
    if (inFlightPromise && inFlightGeneration === sessionGeneration) {
      return inFlightPromise;
    }

    const requestGeneration = sessionGeneration;

    const promise = (async () => {
      const token = await fetchToken({ signal });
      if (typeof token !== 'string' || token.trim().length === 0) {
        throw new Error('CSRF token missing from server response.');
      }

      if (requestGeneration !== sessionGeneration) {
        throw createSessionChangedError();
      }

      currentToken = token;
      return token;
    })().finally(() => {
      if (inFlightPromise === promise) {
        inFlightPromise = null;
        inFlightGeneration = null;
      }
    });

    inFlightPromise = promise;
    inFlightGeneration = requestGeneration;
    return promise;
  };

  const ensureCsrfToken = ({ forceRefresh = false, signal } = {}) => {
    if (!forceRefresh && currentToken) {
      return Promise.resolve(currentToken);
    }
    return refreshCsrfToken({ signal });
  };

  /**
   * Coordinates recovery when a state-changing request fails with an explicit 403 CSRF error.
   * If a concurrent failure already rotated the cached token away from `failedToken`,
   * reuses the fresh token instead of issuing duplicate CSRF fetches.
   */
  const recoverFromCsrfFailure = (failedToken, { signal } = {}) => {
    if (currentToken && currentToken !== failedToken) {
      return Promise.resolve(currentToken);
    }

    if (currentToken === failedToken) {
      currentToken = null;
    }

    return refreshCsrfToken({ signal });
  };

  /**
   * Lifecycle helper for Phase 11.2 login completion: clears pre-login CSRF token
   * and optionally fetches the new session-bound CSRF token immediately.
   */
  const preparePostLoginCsrf = ({ prefetch = true, signal } = {}) => {
    advanceSession();
    return prefetch ? refreshCsrfToken({ signal }) : Promise.resolve(null);
  };

  /**
   * Lifecycle helper for logout, password change, or account switching:
   * clears session-bound CSRF state so subsequent requests start cleanly.
   */
  const resetAuthSessionState = () => {
    advanceSession();
  };

  return {
    getCsrfToken,
    getSessionGeneration,
    advanceSession,
    clearCsrfToken,
    refreshCsrfToken,
    ensureCsrfToken,
    recoverFromCsrfFailure,
    preparePostLoginCsrf,
    resetAuthSessionState,
  };
};

// Dedicated standalone client prevents circular dependency or interceptor recursion with api.js
const { baseUrl: defaultBaseUrl } = resolveApiConfig();

const csrfHttpClient = axios.create({
  baseURL: defaultBaseUrl,
  withCredentials: true,
  timeout: API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
});

const fetchDefaultCsrfToken = async ({ signal } = {}) => {
  const response = await csrfHttpClient.get(CSRF_ENDPOINT, { signal });
  return response?.data?.data?.csrfToken;
};

export const defaultCsrfManager = createCsrfManager({
  fetchToken: fetchDefaultCsrfToken,
});

export const getCsrfToken = () => defaultCsrfManager.getCsrfToken();
export const refreshCsrfToken = (options) => defaultCsrfManager.refreshCsrfToken(options);
export const clearCsrfToken = () => defaultCsrfManager.clearCsrfToken();
export const ensureCsrfToken = (options) => defaultCsrfManager.ensureCsrfToken(options);
export const getCsrfSessionGeneration = () => defaultCsrfManager.getSessionGeneration();
export const preparePostLoginCsrf = (options) => defaultCsrfManager.preparePostLoginCsrf(options);
export const resetAuthSessionState = () => defaultCsrfManager.resetAuthSessionState();
