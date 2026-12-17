import { useQuery } from '@tanstack/react-query';
import { getTaskStats } from '../services/taskService.js';
import { useAuth } from './useAuth.js';
import { taskQueryKeys } from '../utils/taskQueryKeys.js';

/**
 * Retrieves real-time owner-scoped dashboard and sidebar task statistics
 * (`GET /api/tasks/stats`). Shared cleanly between Dashboard, Sidebar, and Profile.
 */
export const useTaskStats = ({ enabled = true } = {}) => {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const userId = user?.id || null;

  return useQuery({
    queryKey: taskQueryKeys.stats(userId),
    queryFn: ({ signal }) => getTaskStats({ signal }),
    enabled: Boolean(!isInitializing && isAuthenticated && userId && enabled),
  });
};
