const STATUS_FALLBACK_MESSAGES = {
  400: 'Bad request. Please review your input and try again.',
  401: 'Authentication required. Please sign in to continue.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  409: 'This record conflicts with existing information.',
  413: 'The submitted request payload is too large.',
  422: 'Validation failed. Please check the highlighted fields.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'An unexpected server error occurred. Please try again later.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};

/**
 * Normalized API error instance preserving safe metadata without exposing raw
 * Axios configuration, headers, cookies, tokens, or stack traces.
 */
export class NormalizedApiError extends Error {
  constructor({
    status = 0,
    code = 'UNKNOWN_ERROR',
    message = 'Something went wrong. Please try again.',
    fieldErrors = {},
    isCancelled = false,
    isNetworkError = false,
    isTimeout = false,
    isCsrfError = false,
    isAuthError = false,
  }) {
    super(message);
    this.name = isCancelled ? 'CanceledError' : 'NormalizedApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.isCancelled = isCancelled;
    this.isNetworkError = isNetworkError;
    this.isTimeout = isTimeout;
    this.isCsrfError = isCsrfError;
    this.isAuthError = isAuthError;
    this.isNormalizedApiError = true;
  }
}

export const isRequestCancelledError = (error) =>
  Boolean(
    error?.isCancelled ||
      error?.code === 'ERR_CANCELED' ||
      error?.name === 'CanceledError' ||
      error?.name === 'AbortError'
  );

export const isRequestTimeoutError = (error) =>
  Boolean(
    error?.isTimeout ||
      error?.code === 'ECONNABORTED' ||
      error?.code === 'ETIMEDOUT' ||
      (typeof error?.message === 'string' &&
        error.message.toLowerCase().includes('timeout'))
  );

/**
 * Identifies explicit backend CSRF validation failures (HTTP 403 from verifyCsrf).
 * Ordinary 403 authorization errors return false so they are never retried.
 */
export const isCsrfFailureError = (error) => {
  const status = error?.response?.status ?? error?.status;
  if (status !== 403) return false;

  const serverMessage =
    error?.response?.data?.message ?? error?.message ?? '';
  return (
    typeof serverMessage === 'string' &&
    serverMessage.toLowerCase().includes('csrf')
  );
};

const extractFieldErrors = (errorsArray) => {
  if (!Array.isArray(errorsArray)) return {};

  const mapped = {};
  for (const item of errorsArray) {
    if (
      item &&
      typeof item.field === 'string' &&
      item.field.trim() &&
      typeof item.message === 'string' &&
      item.message.trim() &&
      !mapped[item.field]
    ) {
      mapped[item.field] = item.message;
    }
  }
  return mapped;
};

/**
 * Normalizes Axios, network, timeout, cancellation, and backend API errors into
 * a predictable shape safe for UI forms and query hooks.
 *
 * @param {unknown} error
 * @returns {NormalizedApiError}
 */
export const normalizeApiError = (error) => {
  if (error instanceof NormalizedApiError || error?.isNormalizedApiError) {
    return error;
  }

  if (error?.isExternalOriginError || error?.code === 'EXTERNAL_ORIGIN_BLOCKED') {
    return new NormalizedApiError({
      status: 0,
      code: 'EXTERNAL_ORIGIN_BLOCKED',
      message: error.message || 'Request blocked: external destination is not allowed.',
    });
  }

  if (isRequestCancelledError(error)) {
    return new NormalizedApiError({
      status: 0,
      code: 'ERR_CANCELED',
      message: 'Request was cancelled.',
      isCancelled: true,
    });
  }

  if (!error?.response) {
    if (isRequestTimeoutError(error)) {
      return new NormalizedApiError({
        status: 0,
        code: 'TIMEOUT',
        message: 'The request timed out. Please check your connection and try again.',
        isTimeout: true,
      });
    }

    return new NormalizedApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check your internet connection.',
      isNetworkError: true,
    });
  }

  const { status, data } = error.response;
  const serverMessage =
    typeof data?.message === 'string' && data.message.trim().length > 0
      ? data.message.trim()
      : null;

  const isCsrfError = isCsrfFailureError(error);
  const fallbackMessage =
    STATUS_FALLBACK_MESSAGES[status] ||
    (status >= 500
      ? STATUS_FALLBACK_MESSAGES[500]
      : 'Request could not be completed.');

  return new NormalizedApiError({
    status,
    code: isCsrfError ? 'CSRF_ERROR' : `HTTP_${status}`,
    message: serverMessage || fallbackMessage,
    fieldErrors: extractFieldErrors(data?.errors),
    isCsrfError,
    isAuthError: status === 401,
  });
};
