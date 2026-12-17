const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'confirmNewPassword',
  'jwtSecret',
]);

/**
 * Recursively strips sensitive fields from response payloads and converts
 * Mongoose documents to plain objects via toJSON() when available.
 * @param {unknown} value
 * @returns {unknown}
 */
const sanitizePayload = (value) => {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value.toJSON === 'function') {
    return sanitizePayload(value.toJSON());
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item));
  }

  const sanitized = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key)) {
      continue;
    }
    sanitized[key] = sanitizePayload(val);
  }
  return sanitized;
};

/**
 * Standardized JSON API response helper.
 */
export class ApiResponse {
  /**
   * @param {number} statusCode
   * @param {unknown} data
   * @param {string} [message='Operation completed successfully']
   * @param {object | null} [pagination=null]
   */
  constructor(
    statusCode = 200,
    data = null,
    message = 'Operation completed successfully',
    pagination = null
  ) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = sanitizePayload(data);
    if (pagination) {
      this.pagination = pagination;
    }
  }

  /**
   * Sends a standardized success JSON response.
   */
  static success(
    res,
    {
      statusCode = 200,
      message = 'Operation completed successfully',
      data = {},
      pagination = null,
    } = {}
  ) {
    const body = {
      success: true,
      message,
      data: sanitizePayload(data),
    };

    if (pagination) {
      body.pagination = pagination;
    }

    return res.status(statusCode).json(body);
  }

  /**
   * Sends a standardized error JSON response.
   */
  static error(
    res,
    { statusCode = 500, message = 'Internal server error', errors = [] } = {}
  ) {
    const body = {
      success: false,
      message,
    };

    if (Array.isArray(errors) && errors.length > 0) {
      body.errors = errors;
    }

    return res.status(statusCode).json(body);
  }
}

export default ApiResponse;

