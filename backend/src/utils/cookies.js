import { getJwtExpirationConfig } from './generateToken.js';

export const AUTH_COOKIE_NAME = 'taskflow_token';

/**
 * Builds consistent HTTP-only, host-only authentication cookie options
 * whose maxAge matches the configured JWT expiration.
 */
export const getAuthCookieOptions = () => {
  const { maxAgeMs } = getJwtExpirationConfig();

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
};

/**
 * Attaches the signed JWT inside an HTTP-only cookie.
 * @param {import('express').Response} res
 * @param {string} token
 */
export const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
};

/**
 * Clears the authentication cookie using matching path and security flags.
 * @param {import('express').Response} res
 */
export const clearAuthCookie = (res) => {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
};

