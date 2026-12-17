export const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';
export const API_TIMEOUT_MS = 15000;

export const CSRF_HEADER_NAME = 'X-CSRF-Token';
export const CSRF_ENDPOINT = '/auth/csrf-token';
export const HEALTH_ENDPOINT = '/health';

export const CSRF_PROTECTED_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export const CSRF_SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Validates and normalizes an API base URL string.
 * Rejects missing, malformed, or non-HTTP(S) URLs so secrets or relative/unexpected
 * origins cannot silently misroute credentialed requests.
 *
 * @param {string} rawUrl
 * @returns {{ baseUrl: string, origin: string }}
 */
export const validateApiBaseUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    throw new Error(
      'Missing VITE_API_URL environment configuration. Set VITE_API_URL (e.g., http://localhost:5000/api).'
    );
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(
      `Invalid VITE_API_URL configuration: "${rawUrl}". Expected a valid HTTP or HTTPS URL.`
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Invalid VITE_API_URL protocol "${parsed.protocol}". Only http: and https: are supported.`
    );
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  return {
    baseUrl: `${parsed.origin}${normalizedPath}`,
    origin: parsed.origin,
  };
};

/**
 * Resolves the configured API base URL and origin from Vite env variables
 * (falling back in non-Vite Node test environments when import.meta.env is absent).
 *
 * @param {Record<string, unknown> | undefined} env
 * @returns {{ baseUrl: string, origin: string }}
 */
export const resolveApiConfig = (env = import.meta.env) => {
  if (env && typeof env === 'object') {
    return validateApiBaseUrl(env.VITE_API_URL);
  }

  const nodeEnvUrl =
    typeof globalThis.process !== 'undefined'
      ? globalThis.process.env?.VITE_API_URL
      : undefined;

  return validateApiBaseUrl(nodeEnvUrl || DEFAULT_API_BASE_URL);
};
