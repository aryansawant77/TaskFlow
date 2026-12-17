import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import {
  completeTask,
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  reopenTask,
  sanitizeCreateTaskPayload,
  sanitizeUpdateTaskPayload,
  updateTask,
} from '../src/services/taskService.js';
import {
  buildTaskApiPayload,
  buildTaskUpdatePayload,
  taskFormSchema,
} from '../src/validators/taskSchemas.js';
import { buildCategoryBackendQueryParams } from '../src/utils/taskFilterUtils.js';
import { taskQueryKeys } from '../src/utils/taskQueryKeys.js';
import { createApiClient } from '../src/services/api.js';
import { createCsrfManager } from '../src/services/csrfService.js';
import {
  clearApplicationQueryCache,
  createAppQueryClient,
} from '../src/services/queryClient.js';

const makeResponse = (config, status, data) => ({
  status,
  statusText: 'OK',
  headers: {},
  config,
  data,
});

const makeErrorResponse = ({ status, data, config, message = 'Error' }) =>
  new AxiosError(message, 'ERR_BAD_REQUEST', config, {}, {
    status,
    statusText: 'Error',
    headers: {},
    config,
    data,
  });

test('taskService strips ownership and system fields from create and update payloads', () => {
  const created = sanitizeCreateTaskPayload({
    title: '  Finish TaskFlow CRUD  ',
    description: '  Wire real API  ',
    priority: 'HIGH',
    dueDate: '2026-12-25T12:00:00.000Z',
    userId: 'attacker-id',
    owner: 'attacker-id',
    _id: 'fake-id',
    isCompleted: true,
    completedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    __v: 9,
  });

  assert.deepEqual(created, {
    title: 'Finish TaskFlow CRUD',
    description: 'Wire real API',
    priority: 'high',
    dueDate: '2026-12-25T12:00:00.000Z',
  });
  assert.equal('userId' in created, false);
  assert.equal('isCompleted' in created, false);

  const updated = sanitizeUpdateTaskPayload({
    title: '  Updated title ',
    userId: 'attacker-id',
    isCompleted: true,
  });
  assert.deepEqual(updated, { title: 'Updated title' });

  assert.throws(() => sanitizeUpdateTaskPayload({ userId: 'only-forbidden' }), /At least one/);
});

test('taskFormSchema and buildTaskUpdatePayload convert IST to UTC ISO and emit partial updates', () => {
  const parsed = taskFormSchema.safeParse({
    title: '  Weekly Report  ',
    description: '  Summary notes  ',
    priority: 'high',
    dueDate: '2026-12-25',
    dueTime: '18:00',
  });
  assert.equal(parsed.success, true);

  const createPayload = buildTaskApiPayload(parsed.data);
  // 18:00 IST (+05:30) == 12:30:00.000Z
  assert.equal(createPayload.dueDate, '2026-12-25T12:30:00.000Z');

  const unchangedUpdate = buildTaskUpdatePayload(parsed.data, {
    title: 'Weekly Report',
    description: 'Summary notes',
    priority: 'high',
    dueDate: '2026-12-25T12:30:00.000Z',
  });
  assert.equal(unchangedUpdate.hasChanges, false);
  assert.deepEqual(unchangedUpdate.payload, {});

  const partialUpdate = buildTaskUpdatePayload(
    { ...parsed.data, priority: 'medium', title: 'Updated Report' },
    {
      title: 'Weekly Report',
      description: 'Summary notes',
      priority: 'high',
      dueDate: '2026-12-25T12:30:00.000Z',
    }
  );
  assert.equal(partialUpdate.hasChanges, true);
  assert.deepEqual(partialUpdate.payload, {
    title: 'Updated Report',
    priority: 'medium',
  });
});

test('taskService targets exact endpoints for CRUD, details, complete, reopen, and pagination', async () => {
  const requests = [];
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-task-token' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      requests.push({
        method: config.method.toUpperCase(),
        url: config.url,
        params: config.params,
        body: config.data ? JSON.parse(config.data) : undefined,
      });

      if (config.method.toUpperCase() === 'GET' && config.url === '/tasks') {
        return makeResponse(config, 200, {
          success: true,
          message: 'Tasks retrieved successfully',
          data: {
            tasks: [{ _id: '6650b2c3d4e5f6a7b8c9d0e1', title: 'Mongo Task', isCompleted: false }],
            count: 1,
            pagination: {
              currentPage: 2,
              totalPages: 3,
              totalTasks: 21,
              limit: 10,
              hasNextPage: true,
              hasPreviousPage: true,
            },
          },
        });
      }

      if (config.method.toUpperCase() === 'DELETE') {
        return makeResponse(config, 200, {
          success: true,
          message: 'Task deleted successfully',
        });
      }

      if (config.url.endsWith('/complete')) {
        return makeResponse(config, 200, {
          success: true,
          message: 'Task marked as completed',
          data: {
            task: {
              _id: '6650b2c3d4e5f6a7b8c9d0e1',
              isCompleted: true,
              completedAt: '2026-12-17T10:00:00.000Z',
            },
          },
        });
      }

      if (config.url.endsWith('/reopen')) {
        return makeResponse(config, 200, {
          success: true,
          message: 'Task reopened successfully',
          data: {
            task: {
              _id: '6650b2c3d4e5f6a7b8c9d0e1',
              isCompleted: false,
              completedAt: null,
            },
          },
        });
      }

      return makeResponse(config, config.method === 'post' ? 201 : 200, {
        success: true,
        message: 'OK',
        data: {
          task: {
            _id: '6650b2c3d4e5f6a7b8c9d0e1',
            title: 'Mongo Task',
            isCompleted: false,
            completedAt: null,
          },
        },
      });
    },
  });

  const list = await getTasks({ status: 'pending', page: 2, limit: 10 }, { client });
  assert.equal(list.tasks.length, 1);
  assert.equal(list.pagination.totalTasks, 21);
  assert.equal(list.pagination.currentPage, 2);

  const created = await createTask(
    {
      title: 'Mongo Task',
      description: 'Desc',
      priority: 'high',
      dueDate: '2026-12-25T12:00:00.000Z',
      userId: 'spoofed',
    },
    { client }
  );
  assert.equal(created.task._id, '6650b2c3d4e5f6a7b8c9d0e1');

  const detail = await getTaskById('6650b2c3d4e5f6a7b8c9d0e1', { client });
  assert.equal(detail.task._id, '6650b2c3d4e5f6a7b8c9d0e1');

  await updateTask('6650b2c3d4e5f6a7b8c9d0e1', { title: 'Edited' }, { client });

  const completed = await completeTask('6650b2c3d4e5f6a7b8c9d0e1', { client });
  assert.equal(completed.task.isCompleted, true);
  assert.ok(completed.task.completedAt);

  const reopened = await reopenTask('6650b2c3d4e5f6a7b8c9d0e1', { client });
  assert.equal(reopened.task.isCompleted, false);
  assert.equal(reopened.task.completedAt, null);

  const deleted = await deleteTask('6650b2c3d4e5f6a7b8c9d0e1', { client });
  assert.equal(deleted.success, true);

  assert.deepEqual(
    requests.map((r) => `${r.method} ${r.url}`),
    [
      'GET /tasks',
      'POST /tasks',
      'GET /tasks/6650b2c3d4e5f6a7b8c9d0e1',
      'PATCH /tasks/6650b2c3d4e5f6a7b8c9d0e1',
      'PATCH /tasks/6650b2c3d4e5f6a7b8c9d0e1/complete',
      'PATCH /tasks/6650b2c3d4e5f6a7b8c9d0e1/reopen',
      'DELETE /tasks/6650b2c3d4e5f6a7b8c9d0e1',
    ]
  );
  // Complete & reopen send empty body (no client completedAt)
  assert.deepEqual(requests[4].body, {});
  assert.deepEqual(requests[5].body, {});
});

test('taskService normalizes 401, 404, and 422 errors properly', async () => {
  let unauthorizedCount = 0;
  const csrfManager = createCsrfManager({ fetchToken: async () => 't' });
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    onUnauthorized: () => {
      unauthorizedCount += 1;
    },
    adapter: async (config) => {
      if (config.url === '/tasks/missing') {
        throw makeErrorResponse({
          status: 404,
          config,
          data: { success: false, message: 'Task not found' },
        });
      }
      if (config.url === '/tasks' && config.method === 'post') {
        throw makeErrorResponse({
          status: 422,
          config,
          data: {
            success: false,
            message: 'Validation failed',
            errors: [{ field: 'title', message: 'Task title is required' }],
          },
        });
      }
      throw makeErrorResponse({
        status: 401,
        config,
        data: { success: false, message: 'Authentication required' },
      });
    },
  });

  await assert.rejects(
    () => getTaskById('missing', { client }),
    (err) => err.status === 404 && err.message === 'Task not found'
  );

  await assert.rejects(
    () =>
      createTask(
        { title: 'x', priority: 'medium', dueDate: '2026-12-25T12:00:00.000Z' },
        { client }
      ),
    (err) => err.status === 422 && err.fieldErrors.title === 'Task title is required'
  );

  await assert.rejects(() => getTasks({}, { client }), (err) => err.status === 401);
  assert.equal(unauthorizedCount, 1);
});

test('buildCategoryBackendQueryParams aligns each category page with backend GET /api/tasks', () => {
  assert.deepEqual(buildCategoryBackendQueryParams('today', { sort: 'nearest', page: 1, limit: 10 }), {
    due: 'today',
    sort: 'nearest',
    page: 1,
    limit: 10,
  });
  assert.deepEqual(buildCategoryBackendQueryParams('pending', { status: 'all', sort: 'nearest', page: 1, limit: 10 }), {
    status: 'pending',
    sort: 'nearest',
    page: 1,
    limit: 10,
  });
  assert.deepEqual(buildCategoryBackendQueryParams('pending', { status: 'overdue', sort: 'nearest', page: 1, limit: 10 }), {
    status: 'overdue',
    sort: 'nearest',
    page: 1,
    limit: 10,
  });
  assert.deepEqual(buildCategoryBackendQueryParams('completed', { sort: 'newest', page: 1, limit: 10 }), {
    status: 'completed',
    sort: 'newest',
    page: 1,
    limit: 10,
  });
  assert.deepEqual(buildCategoryBackendQueryParams('upcoming', { sort: 'nearest', page: 1, limit: 10 }), {
    status: 'upcoming',
    sort: 'nearest',
    page: 1,
    limit: 10,
  });
  assert.deepEqual(buildCategoryBackendQueryParams('overdue', { sort: 'nearest', page: 1, limit: 10 }), {
    status: 'overdue',
    sort: 'nearest',
    page: 1,
    limit: 10,
  });
});

test('taskQueryKeys isolate caches by userId and clearApplicationQueryCache prevents cross-account leakage', async () => {
  const queryClient = createAppQueryClient();
  const userAKey = taskQueryKeys.list('user-a', { page: 1 });
  const userBKey = taskQueryKeys.list('user-b', { page: 1 });

  assert.notDeepEqual(userAKey, userBKey);
  assert.deepEqual(taskQueryKeys.detail('user-a', 'task-1'), ['tasks', 'user-a', 'detail', 'task-1']);
  assert.deepEqual(taskQueryKeys.stats('user-a'), ['tasks', 'user-a', 'stats']);

  queryClient.setQueryData(userAKey, { tasks: [{ _id: 'a1', title: 'Secret A' }] });
  assert.equal(queryClient.getQueryData(userBKey), undefined);

  await clearApplicationQueryCache(queryClient);
  assert.equal(queryClient.getQueryData(userAKey), undefined);
});
