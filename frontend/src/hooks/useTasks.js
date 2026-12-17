import { useQuery } from '@tanstack/react-query';
import { getTasks } from '../services/taskService.js';
import { useAuth } from './useAuth.js';
import { taskQueryKeys } from '../utils/taskQueryKeys.js';

/**
 * Retrieves paginated, filtered, and sorted tasks belonging strictly to
 * the authenticated user. Disabled until startup session restoration settles.
 */
export const useTasks = (params = {}, { enabled = true } = {}) => {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const userId = user?.id || null;

  return useQuery({
    queryKey: taskQueryKeys.list(userId, params),
    queryFn: ({ signal }) => getTasks(params, { signal }),
    enabled: Boolean(!isInitializing && isAuthenticated && userId && enabled),
  });
};
