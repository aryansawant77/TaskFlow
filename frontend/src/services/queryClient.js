import { QueryClient } from '@tanstack/react-query';
import { isRequestCancelledError } from './apiError.js';

/**
 * Determines whether a failed TanStack Query read should automatically retry.
 * Never retries cancellations or 4xx client/auth/CSRF/validation/rate-limit errors
 * so Axios CSRF recovery and query retries never conflict or loop.
 */
export const shouldRetryQuery = (failureCount, error) => {
  if (isRequestCancelledError(error)) {
    return false;
  }

  const status = error?.status ?? error?.response?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return false;
  }

  return failureCount < 1;
};

export const createAppQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });

export const queryClient = createAppQueryClient();

/**
 * Cancels active queries and wipes cached user/task/profile data during logout,
 * password change, or account switching to prevent cross-account leakage.
 */
export const clearApplicationQueryCache = async (client = queryClient) => {
  await client.cancelQueries();
  client.clear();
};
