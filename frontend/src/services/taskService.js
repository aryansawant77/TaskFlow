import api from './api.js';

const ALLOWED_LIST_QUERY_KEYS = [
  'search',
  'status',
  'priority',
  'due',
  'sort',
  'page',
  'limit',
];

const DEFAULT_PAGINATION = {
  currentPage: 1,
  totalPages: 0,
  totalTasks: 0,
  limit: 10,
  hasNextPage: false,
  hasPreviousPage: false,
};

const assertTaskId = (taskId) => {
  if (typeof taskId !== 'string' || taskId.trim().length === 0) {
    throw new Error('A valid task ID is required.');
  }
  return encodeURIComponent(taskId.trim());
};

/**
 * Strips disallowed ownership/system fields and formats allowlisted fields
 * for POST /api/tasks.
 */
export const sanitizeCreateTaskPayload = (payload = {}) => ({
  title: typeof payload.title === 'string' ? payload.title.trim() : '',
  description:
    typeof payload.description === 'string' ? payload.description.trim() : '',
  priority:
    typeof payload.priority === 'string'
      ? payload.priority.trim().toLowerCase()
      : 'medium',
  dueDate: payload.dueDate,
});

/**
 * Strips disallowed ownership/completion/system fields and keeps only modified
 * allowlisted keys for PATCH /api/tasks/:id.
 */
export const sanitizeUpdateTaskPayload = (payload = {}) => {
  const sanitized = {};

  if (payload.title !== undefined) {
    sanitized.title = typeof payload.title === 'string' ? payload.title.trim() : '';
  }
  if (payload.description !== undefined) {
    sanitized.description =
      typeof payload.description === 'string' ? payload.description.trim() : '';
  }
  if (payload.priority !== undefined) {
    sanitized.priority =
      typeof payload.priority === 'string'
        ? payload.priority.trim().toLowerCase()
        : payload.priority;
  }
  if (payload.dueDate !== undefined) {
    sanitized.dueDate = payload.dueDate;
  }

  if (Object.keys(sanitized).length === 0) {
    throw new Error('At least one valid update field must be provided.');
  }

  return sanitized;
};

/**
 * Sanitizes query params for GET /api/tasks so unknown keys or empty strings are omitted.
 */
export const sanitizeTaskListParams = (params = {}) => {
  const clean = {};
  for (const key of ALLOWED_LIST_QUERY_KEYS) {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') {
      clean[key] = value;
    }
  }
  return clean;
};

/**
 * GET /api/tasks
 */
export const getTasks = async (params = {}, { signal, client = api } = {}) => {
  const response = await client.get('/tasks', {
    params: sanitizeTaskListParams(params),
    signal,
  });

  const data = response?.data?.data || {};
  return {
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    count: typeof data.count === 'number' ? data.count : 0,
    pagination: data.pagination || DEFAULT_PAGINATION,
    message: response?.data?.message || 'Tasks retrieved successfully',
  };
};

const DEFAULT_STATS = {
  totalTasks: 0,
  pendingTasks: 0,
  completedTasks: 0,
  overdueTasks: 0,
  upcomingTasks: 0,
  todayTasks: 0,
  highPriorityPendingTasks: 0,
  completionPercentage: 0,
};

/**
 * GET /api/tasks/stats
 */
export const getTaskStats = async ({ signal, client = api } = {}) => {
  const response = await client.get('/tasks/stats', { signal });
  const data = response?.data?.data || {};

  const totalTasks = Number.isFinite(data.totalTasks) ? data.totalTasks : 0;
  const pendingTasks = Number.isFinite(data.pendingTasks) ? data.pendingTasks : 0;
  const completedTasks = Number.isFinite(data.completedTasks) ? data.completedTasks : 0;
  const completionPercentage = Number.isFinite(data.completionPercentage)
    ? Math.max(0, Math.min(100, data.completionPercentage))
    : totalTasks === 0
      ? 0
      : Number(((completedTasks / totalTasks) * 100).toFixed(2));

  return {
    stats: {
      ...DEFAULT_STATS,
      totalTasks,
      pendingTasks,
      completedTasks,
      overdueTasks: Number.isFinite(data.overdueTasks) ? data.overdueTasks : 0,
      upcomingTasks: Number.isFinite(data.upcomingTasks) ? data.upcomingTasks : 0,
      todayTasks: Number.isFinite(data.todayTasks) ? data.todayTasks : 0,
      highPriorityPendingTasks: Number.isFinite(data.highPriorityPendingTasks)
        ? data.highPriorityPendingTasks
        : 0,
      completionPercentage,
    },
    message: response?.data?.message || 'Dashboard statistics retrieved successfully',
  };
};

/**
 * GET /api/tasks/:id
 */
export const getTaskById = async (taskId, { signal, client = api } = {}) => {
  const encodedId = assertTaskId(taskId);
  const response = await client.get(`/tasks/${encodedId}`, { signal });
  return {
    task: response?.data?.data?.task || null,
    message: response?.data?.message || 'Task retrieved successfully',
  };
};

/**
 * POST /api/tasks
 */
export const createTask = async (payload, { client = api } = {}) => {
  const response = await client.post('/tasks', sanitizeCreateTaskPayload(payload));
  return {
    task: response?.data?.data?.task || null,
    message: response?.data?.message || 'Task created successfully',
  };
};

/**
 * PATCH /api/tasks/:id
 */
export const updateTask = async (taskId, payload, { client = api } = {}) => {
  const encodedId = assertTaskId(taskId);
  const response = await client.patch(
    `/tasks/${encodedId}`,
    sanitizeUpdateTaskPayload(payload)
  );
  return {
    task: response?.data?.data?.task || null,
    message: response?.data?.message || 'Task updated successfully',
  };
};

/**
 * DELETE /api/tasks/:id
 */
export const deleteTask = async (taskId, { client = api } = {}) => {
  const encodedId = assertTaskId(taskId);
  const response = await client.delete(`/tasks/${encodedId}`);
  return {
    success: Boolean(response?.data?.success),
    message: response?.data?.message || 'Task deleted successfully',
  };
};

/**
 * PATCH /api/tasks/:id/complete
 */
export const completeTask = async (taskId, { client = api } = {}) => {
  const encodedId = assertTaskId(taskId);
  const response = await client.patch(`/tasks/${encodedId}/complete`, {});
  return {
    task: response?.data?.data?.task || null,
    message: response?.data?.message || 'Task marked as completed',
  };
};

/**
 * PATCH /api/tasks/:id/reopen
 */
export const reopenTask = async (taskId, { client = api } = {}) => {
  const encodedId = assertTaskId(taskId);
  const response = await client.patch(`/tasks/${encodedId}/reopen`, {});
  return {
    task: response?.data?.data?.task || null,
    message: response?.data?.message || 'Task reopened successfully',
  };
};
