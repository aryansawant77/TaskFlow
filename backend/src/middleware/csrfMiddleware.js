import crypto from 'crypto';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { getJwtSecret } from '../utils/generateToken.js';
import { AUTH_COOKIE_NAME } from '../utils/cookies.js';

export const CSRF_COOKIE_NAME = 'taskflow_csrf';
export const CSRF_HEADER_NAME = 'X-CSRF-Token';

const CSRF_KEY_CONTEXT = 'taskflow-csrf-hmac-key-v1';

/**
 * Validates optional CSRF_SECRET configuration at server startup.
 * If CSRF_SECRET is omitted, JWT_SECRET is used to derive a purpose-separated key.
 */
export const validateCsrfConfig = () => {
  const dedicatedSecret = process.env.CSRF_SECRET?.trim();
  if (dedicatedSecret && dedicatedSecret.length < 32) {
    throw new Error('CSRF_SECRET must be at least 32 characters long');
  }
};

/**
 * Returns a purpose-separated HMAC signing key for CSRF tokens.
 * Uses CSRF_SECRET if explicitly configured; otherwise derives a domain-separated
 * key from JWT_SECRET via HMAC-SHA256.
 * @returns {Buffer}
 */
const getCsrfSigningKey = () => {
  const dedicatedSecret = process.env.CSRF_SECRET?.trim();
  if (dedicatedSecret) {
    if (dedicatedSecret.length < 32) {
      throw new Error('CSRF_SECRET must be at least 32 characters long');
    }
    return Buffer.from(dedicatedSecret, 'utf8');
  }

  return crypto.createHmac('sha256', getJwtSecret()).update(CSRF_KEY_CONTEXT).digest();
};

/**
 * Computes a session-binding fingerprint from the active auth cookie (or 'anon' pre-login).
 * @param {string | undefined} authToken
 * @returns {string}
 */
const getSessionFingerprint = (authToken) => {
  if (typeof authToken === 'string' && authToken.length > 0) {
    return crypto.createHash('sha256').update(authToken).digest('hex');
  }
  return 'anon';
};

/**
 * Builds signed CSRF cookie options (HTTP-only, host-only, SameSite=Lax).
 */
export const getCsrfCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
});

/**
 * Creates a cryptographically random, session-bound, HMAC-signed CSRF token.
 * @param {string | undefined} authToken
 * @returns {string}
 */
export const createSignedCsrfToken = (authToken) => {
  const nonce = crypto.randomBytes(32).toString('hex');
  const sessionFingerprint = getSessionFingerprint(authToken);
  const signature = crypto
    .createHmac('sha256', getCsrfSigningKey())
    .update(`${sessionFingerprint}.${nonce}`)
    .digest('hex');

  return `${nonce}.${signature}`;
};

/**
 * Constant-time equality helper for two UTF-8 strings.
 */
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Verifies a signed CSRF token's structure and HMAC signature against the current session.
 * @param {string} token
 * @param {string | undefined} authToken
 * @returns {boolean}
 */
const isValidSignedCsrfToken = (token, authToken) => {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [nonce, providedSig] = parts;
  if (!/^[0-9a-f]{64}$/i.test(nonce) || !/^[0-9a-f]{64}$/i.test(providedSig)) {
    return false;
  }

  const sessionFingerprint = getSessionFingerprint(authToken);
  const expectedSig = crypto
    .createHmac('sha256', getCsrfSigningKey())
    .update(`${sessionFingerprint}.${nonce}`)
    .digest('hex');

  return safeEqual(providedSig, expectedSig);
};

/**
 * Issues/rotates the CSRF cookie for the specified auth token context.
 * Returns the generated token string.
 */
export const setCsrfCookie = (res, authToken) => {
  const token = createSignedCsrfToken(authToken);
  res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
};

/**
 * Clears the CSRF cookie using matching cookie options.
 */
export const clearCsrfCookie = (res) => {
  res.clearCookie(CSRF_COOKIE_NAME, getCsrfCookieOptions());
};

/**
 * GET /api/auth/csrf-token handler.
 * Sets the signed CSRF cookie and returns the corresponding CSRF token to the client.
 */
export const issueCsrfToken = (req, res) => {
  const authToken = req.cookies?.[AUTH_COOKIE_NAME];
  const csrfToken = setCsrfCookie(res, authToken);

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'CSRF token issued successfully',
    data: { csrfToken },
  });
};

/**
 * Double-submit signed CSRF verification middleware for state-changing requests.
 */
export const verifyCsrf = (req, _res, next) => {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);
  const authToken = req.cookies?.[AUTH_COOKIE_NAME];

  if (!cookieToken || !headerToken) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  if (!safeEqual(cookieToken, headerToken)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  if (!isValidSignedCsrfToken(cookieToken, authToken)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  return next();
};

