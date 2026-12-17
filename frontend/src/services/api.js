import axios from 'axios';
import {
  API_TIMEOUT_MS,
  CSRF_ENDPOINT,
  CSRF_HEADER_NAME,
  CSRF_PROTECTED_METHODS,
  resolveApiConfig,
  validateApiBaseUrl,
} from '../utils/apiConstants.js';
import {
  isCsrfFailureError,
  normalizeApiError,
} from './apiError.js';
import { defaultCsrfManager } from './csrfService.js';

const createExternalOriginError = () => {
  const error = new Error(
    'Request blocked: destination origin does not match the configured TaskFlow API.'
  );
  error.code = 'EXTERNAL_ORIGIN_BLOCKED';
  error.name = 'ExternalOriginError';
  error.isExternalOriginError = true;
  return error;
};

let unauthorizedHandler = null;

/**
 * Registers the active AuthContext handler for confirmed 401 session expirations
 * on protected API routes.
 */
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
};

const isAuthNonSessionExpiryEndpoint = (config, fallbackBaseUrl) => {
  try {
    const effectiveBase = config?.baseURL || fallbackBaseUrl;
    const resolved = new URL(
      config?.url || '',
      effectiveBase.endsWith('/') ? effectiveBase : `${effectiveBase}/`
    );
    const path = resolved.pathname;
    return (
      path.endsWith('/auth/login') ||
      path.endsWith('/auth/register') ||
      path.endsWith('/auth/me') ||
      path.endsWith('/auth/logout') ||
      path.endsWith(CSRF_ENDPOINT)
    );
  } catch {
    return false;
  }
};

const createSessionMismatchCancelError = () => {
  const error = new Error('Request cancelled due to session state change.');
  error.code = 'ERR_CANCELED';
  error.name = 'CanceledError';
  return error;
};

const getHeaderValue = (headers, name) => {
  if (!headers) return undefined;
  if (typeof headers.get === 'function') {
    return headers.get(name);
  }
  const lower = name.toLowerCase();
  const matchedKey = Object.keys(headers).find((k) => k.toLowerCase() === lower);
  return matchedKey ? headers[matchedKey] : undefined;
};

const setHeaderValue = (headers, name, value) => {
  if (!headers) return { [name]: value };
  if (typeof headers.set === 'function') {
    headers.set(name, value);
    return headers;
  }
  headers[name] = value;
  return headers;
};

const deleteHeaderValue = (headers, name) => {
  if (!headers) return;
  if (typeof headers.delete === 'function') {
    headers.delete(name);
    return;
  }
  const lower = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) {
      delete headers[key];
    }
  }
};

const isBackendOriginRequest = (config, expectedOrigin, fallbackBaseUrl) => {
  try {
    const effectiveBase = config?.baseURL || fallbackBaseUrl;
    const targetUrl = config?.url || '';
    const resolved = new URL(targetUrl, effectiveBase.endsWith('/') ? effectiveBase : `${effectiveBase}/`);
    return resolved.origin === expectedOrigin;
  } catch {
    return false;
  }
};

const isCsrfEndpointRequest = (config, fallbackBaseUrl) => {
  try {
    const effectiveBase = config?.baseURL || fallbackBaseUrl;
    const resolved = new URL(
      config?.url || '',
      effectiveBase.endsWith('/') ? effectiveBase : `${effectiveBase}/`
    );
    const basePath = new URL(effectiveBase).pathname.replace(/\/+$/, '');
    const fullCsrfPath = `${basePath}${CSRF_ENDPOINT}`;
    return resolved.pathname === fullCsrfPath || resolved.pathname.endsWith(CSRF_ENDPOINT);
  } catch {
    return false;
  }
};

/**
 * Factory creating a configured Axios client with automatic CSRF protection,
 * single-retry recovery on verified CSRF rejections, origin protection, and
 * normalized error output.
 */
export const createApiClient = ({
  baseUrl,
  origin,
  csrfManager = defaultCsrfManager,
  onUnauthorized = undefined,
  adapter = undefined,
} = {}) => {
  const resolvedConfig = baseUrl
    ? validateApiBaseUrl(baseUrl)
    : resolveApiConfig();

  const effectiveBaseUrl = resolvedConfig.baseUrl;
  const expectedOrigin = origin || resolvedConfig.origin;

  const client = axios.create({
    baseURL: effectiveBaseUrl,
    withCredentials: true,
    timeout: API_TIMEOUT_MS,
    ...(adapter ? { adapter } : {}),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor: reject external origins and attach X-CSRF-Token for same-origin mutations
  client.interceptors.request.use(async (config) => {
    const sameOrigin = isBackendOriginRequest(config, expectedOrigin, effectiveBaseUrl);

    if (!sameOrigin) {
      deleteHeaderValue(config.headers, CSRF_HEADER_NAME);
      config.withCredentials = false;
      throw createExternalOriginError();
    }

    config.withCredentials = true;

    const method = (config.method || 'GET').toUpperCase();
    const needsCsrf =
      CSRF_PROTECTED_METHODS.has(method) &&
      !isCsrfEndpointRequest(config, effectiveBaseUrl);

    if (!needsCsrf) {
      deleteHeaderValue(config.headers, CSRF_HEADER_NAME);
      return config;
    }

    // Never reuse manually supplied stale CSRF headers unless executing our internal retry
    if (!config._csrfRetry) {
      deleteHeaderValue(config.headers, CSRF_HEADER_NAME);
      config._csrfSessionGen = csrfManager.getSessionGeneration();
    } else if (config._csrfSessionGen !== csrfManager.getSessionGeneration()) {
      throw createSessionMismatchCancelError();
    }

    const requestGen = config._csrfSessionGen;
    const token = await csrfManager.ensureCsrfToken({ signal: config.signal });

    if (requestGen !== csrfManager.getSessionGeneration()) {
      throw createSessionMismatchCancelError();
    }

    config.headers = setHeaderValue(config.headers, CSRF_HEADER_NAME, token);
    return config;
  });

  // Response interceptor: recover at most once on confirmed pre-execution CSRF rejections
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config;
      const method = (originalRequest?.method || 'GET').toUpperCase();
      const sameOrigin = isBackendOriginRequest(
        originalRequest,
        expectedOrigin,
        effectiveBaseUrl
      );

      const canAttemptCsrfRetry =
        Boolean(originalRequest) &&
        sameOrigin &&
        !originalRequest._csrfRetry &&
        !originalRequest.signal?.aborted &&
        CSRF_PROTECTED_METHODS.has(method) &&
        !isCsrfEndpointRequest(originalRequest, effectiveBaseUrl) &&
        isCsrfFailureError(error);

      if (canAttemptCsrfRetry) {
        const requestSessionGen = originalRequest._csrfSessionGen;
        if (requestSessionGen !== csrfManager.getSessionGeneration()) {
          return Promise.reject(normalizeApiError(createSessionMismatchCancelError()));
        }

        const failedToken = getHeaderValue(originalRequest.headers, CSRF_HEADER_NAME);
        try {
          const freshToken = await csrfManager.recoverFromCsrfFailure(failedToken, {
            signal: originalRequest.signal,
          });

          if (requestSessionGen !== csrfManager.getSessionGeneration()) {
            return Promise.reject(normalizeApiError(createSessionMismatchCancelError()));
          }

          originalRequest._csrfRetry = true;
          originalRequest.headers = setHeaderValue(
            originalRequest.headers,
            CSRF_HEADER_NAME,
            freshToken
          );

          return client(originalRequest);
        } catch (retryError) {
          return Promise.reject(normalizeApiError(retryError));
        }
      }

      const normalized = normalizeApiError(error);

      if (
        normalized.isAuthError &&
        sameOrigin &&
        !originalRequest?._skipSessionExpiryHandler &&
        !isAuthNonSessionExpiryEndpoint(originalRequest, effectiveBaseUrl)
      ) {
        const handler = onUnauthorized ?? unauthorizedHandler;
        if (typeof handler === 'function') {
          handler(normalized);
        }
      }

      return Promise.reject(normalized);
    }
  );

  return client;
};

export const api = createApiClient();

export default api;
