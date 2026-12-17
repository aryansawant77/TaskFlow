import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { formatZodIssues } from './validate.js';

/**
 * Sanitizes server-side error messages before logging so secrets and URIs
 * are never written to logs.
 * @param {string} message
 * @returns {string}
 */
const sanitizeLogMessage = (message = '') =>
  String(message)
    .replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, '[REDACTED_URI]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]');

/**
 * Extracts normalized statusCode, message, and optional errors array from
 * supported application, validation, parser, and database errors.
 */
const normalizeError = (err) => {
  // 1. Custom operational ApiError
  if (err instanceof ApiError) {
    return {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    };
  }

  // 2. Malformed JSON payload from express.json()
  if (
    (err instanceof SyntaxError && err.status === 400 && 'body' in err) ||
    err?.type === 'entity.parse.failed'
  ) {
    return {
      statusCode: 400,
      message: 'Malformed JSON in request body',
      errors: [],
    };
  }

  // 3. Payload exceeds body-parser limit (100kb)
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return {
      statusCode: 413,
      message: 'Request payload too large',
      errors: [],
    };
  }

  // 4. Zod validation error
  if (err?.name === 'ZodError' && Array.isArray(err.issues)) {
    return {
      statusCode: 422,
      message: 'Validation failed',
      errors: formatZodIssues(err.issues),
    };
  }

  // 5. Mongoose ValidationError
  if (err?.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((fieldError) => ({
      field: fieldError.path || 'field',
      message: fieldError.message || 'Invalid value',
    }));
    return {
      statusCode: 422,
      message: 'Validation failed',
      errors,
    };
  }

  // 6. Mongoose CastError (e.g., invalid ObjectId)
  if (err?.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid ${err.path || 'identifier'} format`,
      errors: [],
    };
  }

  // 7. MongoDB duplicate key error (E11000)
  if (err?.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const isEmailDuplicate = duplicateFields.includes('email');
    return {
      statusCode: 409,
      message: isEmailDuplicate
        ? 'Email is already registered'
        : 'Duplicate resource already exists',
      errors: isEmailDuplicate
        ? [{ field: 'email', message: 'Email is already registered' }]
        : [],
    };
  }

  // 8. Unexpected / unhandled server error
  return {
    statusCode: 500,
    message: 'Internal server error',
    errors: [],
  };
};

/**
 * Centralized Express global error-handling middleware.
 * Must be registered after all routes and 404 middleware.
 */
export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message, errors } = normalizeError(err);

  if (process.env.NODE_ENV !== 'test') {
    const safeMsg = sanitizeLogMessage(err?.message || message);
    console.error(`[${req.method} ${req.originalUrl}] ${statusCode} - ${safeMsg}`);
  }

  return ApiResponse.error(res, {
    statusCode,
    message,
    errors,
  });
};

export default errorMiddleware;
