import ApiError from '../utils/ApiError.js';

const VALIDATABLE_TARGETS = ['body', 'params', 'query'];
const SENSITIVE_FIELD_PATTERN = /password|token|secret|hash/i;

/**
 * Formats Zod issues into clean, field-level error objects without leaking
 * submitted values for sensitive fields.
 * @param {Array} issues
 * @param {string} target
 * @returns {Array<{ field: string, message: string }>}
 */
export const formatZodIssues = (issues = [], target = 'body') =>
  issues.map((issue) => {
    let field = target;
    if (Array.isArray(issue.path) && issue.path.length > 0) {
      field = issue.path.join('.');
    } else if (
      issue.code === 'unrecognized_keys' &&
      Array.isArray(issue.keys) &&
      issue.keys.length > 0
    ) {
      field = issue.keys.join(', ');
    }

    let message = issue.message || 'Invalid value';
    if (SENSITIVE_FIELD_PATTERN.test(field)) {
      // Ensure sensitive field errors never echo submitted values
      if (issue.code === 'invalid_value' || issue.code === 'custom') {
        message = `Invalid ${field}`;
      }
    }

    return { field, message };
  });

/**
 * Reusable Zod validation middleware supporting body, params, and query.
 * Stores validated, parsed data on `req.validated[target]` without mutating
 * read-only Express properties such as `req.query`.
 *
 * Usage:
 *   validate({ body: createTaskSchema, params: idParamSchema })
 *   validate(bodySchema) // defaults to 'body', 422 status
 *   validate(querySchema, 'query')
 *   validate(paramSchema, { target: 'params', statusCode: 400, message: 'Invalid task ID' })
 */
export const validate = (schemaOrMap, targetOrOptions = 'body') => {
  const options =
    typeof targetOrOptions === 'string'
      ? { target: targetOrOptions, statusCode: 422, message: 'Validation failed' }
      : {
          target: targetOrOptions?.target || 'body',
          statusCode: targetOrOptions?.statusCode || 422,
          message: targetOrOptions?.message || 'Validation failed',
        };

  const schemas =
    typeof schemaOrMap?.safeParseAsync === 'function'
      ? { [options.target]: schemaOrMap }
      : schemaOrMap || {};

  return async (req, _res, next) => {
    try {
      const aggregatedErrors = [];
      const validatedData = { ...(req.validated || {}) };

      for (const source of VALIDATABLE_TARGETS) {
        const schema = schemas[source];
        if (!schema) continue;

        const input = req[source] ?? {};
        const result = await schema.safeParseAsync(input);

        if (!result.success) {
          aggregatedErrors.push(...formatZodIssues(result.error.issues, source));
        } else {
          validatedData[source] = result.data;
        }
      }

      if (aggregatedErrors.length > 0) {
        return next(new ApiError(options.statusCode, options.message, aggregatedErrors));
      }

      req.validated = validatedData;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};

export default validate;
