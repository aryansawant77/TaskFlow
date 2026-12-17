import { useQuery } from '@tanstack/react-query';
import { getTaskById } from '../services/taskService.js';
import { useAuth } from './useAuth.js';
import { taskQueryKeys } from '../utils/taskQueryKeys.js';

/**
 * Retrieves an individual task by MongoDB _id when a detail modal is active.
 * Scoped by authenticated userId so stale account cache can never leak.
 */
export const useTaskDetails = (taskId, { enabled = true } = {}) => {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const userId = user?.id || null;

  return useQuery({
    queryKey: taskQueryKeys.detail(userId, taskId),
    queryFn: ({ signal }) => getTaskById(taskId, { signal }),
    enabled: Boolean(
      !isInitializing && isAuthenticated && userId && taskId && enabled
    ),
    staleTime: 15 * 1000,
  });
};
