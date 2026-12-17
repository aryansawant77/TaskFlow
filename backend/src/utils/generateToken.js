import jwt from 'jsonwebtoken';

export const JWT_ISSUER = 'taskflow-api';
export const JWT_AUDIENCE = 'taskflow-client';
export const JWT_ALGORITHM = 'HS256';

const INSECURE_PLACEHOLDERS = new Set([
  'secret',
  'jwt_secret',
  'your_jwt_secret',
  'your-secret-key',
  'changeme',
  'change-me',
  'placeholder',
  'default',
  'taskflow',
  'test',
  'password',
  '123456',
  'supersecret',
]);

/**
 * Parses duration strings such as "1h", "30m", "7d", "3600s", or numeric seconds
 * into milliseconds so JWT lifetime and cookie maxAge stay synchronized.
 * @param {string} duration
 * @returns {number}
 */
export const parseDurationToMs = (duration = '1h') => {
  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    return duration * 1000;
  }

  const trimmed = String(duration || '').trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(trimmed);
  if (!match) {
    throw new Error('Invalid JWT_EXPIRES_IN duration format');
  }

  const value = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();

  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * multipliers[unit];
};

/**
 * Retrieves and validates JWT_SECRET from environment variables.
 * Never provides a hardcoded fallback secret.
 * @returns {string}
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret) {
    throw new Error('JWT_SECRET is missing from environment variables');
  }

  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  if (INSECURE_PLACEHOLDERS.has(secret.toLowerCase())) {
    throw new Error('JWT_SECRET uses an insecure placeholder value');
  }

  return secret;
};

/**
 * Retrieves and validates JWT_EXPIRES_IN from environment variables.
 * @returns {{ expiresIn: string, maxAgeMs: number }}
 */
export const getJwtExpirationConfig = () => {
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '1h';
  const maxAgeMs = parseDurationToMs(expiresIn);

  if (maxAgeMs <= 0) {
    throw new Error('JWT_EXPIRES_IN must be greater than zero');
  }

  return { expiresIn, maxAgeMs };
};

/**
 * Validates JWT environment configuration at server startup.
 */
export const validateJwtConfig = () => {
  getJwtSecret();
  getJwtExpirationConfig();
};

/**
 * Generates a signed HS256 JWT containing only `sub` and `tokenVersion`.
 * @param {{ userId: string, tokenVersion: number }} payload
 * @returns {string}
 */
export const generateAuthToken = ({ userId, tokenVersion }) => {
  if (!userId || typeof tokenVersion !== 'number') {
    throw new Error('Valid userId and numeric tokenVersion are required to generate a token');
  }

  const secret = getJwtSecret();
  const { expiresIn } = getJwtExpirationConfig();

  return jwt.sign(
    {
      sub: String(userId),
      tokenVersion,
    },
    secret,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
};

/**
 * Verifies an incoming JWT strictly using HS256, expected issuer, and expected audience.
 * @param {string} token
 * @returns {import('jsonwebtoken').JwtPayload}
 */
export const verifyAuthToken = (token) => {
  const secret = getJwtSecret();

  return jwt.verify(token, secret, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
};

export default generateAuthToken;
