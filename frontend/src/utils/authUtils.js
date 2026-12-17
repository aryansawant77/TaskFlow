import { ROUTES } from './constants.js';

const DISALLOWED_RETURN_PREFIXES = [ROUTES.LOGIN, ROUTES.REGISTER];

/**
 * Validates a React Router return destination (`location` object or internal path string)
 * to prevent open redirects to external URLs or auth route loops.
 */
export const sanitizeReturnPath = (from, fallback = ROUTES.DASHBOARD) => {
  if (!from) return fallback;

  let candidate = '';
  if (typeof from === 'string') {
    candidate = from.trim();
  } else if (typeof from === 'object' && typeof from.pathname === 'string') {
    const search = typeof from.search === 'string' ? from.search : '';
    candidate = `${from.pathname}${search}`;
  }

  if (
    !candidate ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\')
  ) {
    return fallback;
  }

  const pathnameOnly = candidate.split('?')[0].split('#')[0];
  if (DISALLOWED_RETURN_PREFIXES.includes(pathnameOnly)) {
    return fallback;
  }

  return candidate;
};
