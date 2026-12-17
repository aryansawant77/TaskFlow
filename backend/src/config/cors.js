/**
 * CORS configuration for TaskFlow API.
 * Note: CORS restricts unauthorized browser cross-origin access and is not
 * an authentication mechanism. Prepared for credentialed cookie auth & CSRF.
 */

const DEFAULT_CLIENT_URL = 'http://localhost:5173';

/**
 * Resolves allowed origins dynamically from CLIENT_URL environment variable.
 * @returns {string[]}
 */
export const getAllowedOrigins = () => {
  const configured = process.env.CLIENT_URL || DEFAULT_CLIENT_URL;
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== '*');
};

export const corsOptions = {
  origin(requestOrigin, callback) {
    // Allow requests without an Origin header (e.g., Postman, curl, Supertest, server-to-server)
    if (!requestOrigin) {
      return callback(null, true);
    }

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(requestOrigin)) {
      return callback(null, true);
    }

    // Reject unauthorized browser origins without emitting permissive CORS headers
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  optionsSuccessStatus: 204,
};

export default corsOptions;

