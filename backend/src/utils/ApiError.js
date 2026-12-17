/**
 * Custom operational API error class supporting HTTP status codes,
 * field-level validation errors, and clean stack traces.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 403, 404, 409, 413, 422, 429, 500, 503)
   * @param {string} message - Human-readable error message
   * @param {Array<{ field?: string, message: string }>} [errors=[]] - Optional field validation errors
   * @param {boolean} [isOperational=true] - Marks expected operational errors
   */
  constructor(
    statusCode = 500,
    message = 'Internal server error',
    errors = [],
    isOperational = true
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = Array.isArray(errors) ? errors : [];
    this.isOperational = isOperational;
    this.success = false;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default ApiError;

