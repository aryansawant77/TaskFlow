/**
 * Centralized TanStack Query key factory scoped strictly by authenticated userId
 * for cache isolation across accounts. Never passed to the backend as identity proof.
 */
export const taskQueryKeys = {
  allForUser: (userId) => ['tasks', userId],
  lists: (userId) => ['tasks', userId, 'list'],
  list: (userId, params) => ['tasks', userId, 'list', params],
  details: (userId) => ['tasks', userId, 'detail'],
  detail: (userId, taskId) => ['tasks', userId, 'detail', taskId],
  stats: (userId) => ['tasks', userId, 'stats'],
};
