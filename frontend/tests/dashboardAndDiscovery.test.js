import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import { getTaskStats, getTasks } from '../src/services/taskService.js';
import { createApiClient } from '../src/services/api.js';
import { createCsrfManager } from '../src/services/csrfService.js';
import {
  computePriorityDistribution,
  getTodayGreetingSubtitle,
  mapStatsToSidebarCounts,
} from '../src/utils/dashboardUtils.js';
import {
  getKolkataDateKey,
  getMsUntilNextKolkataMidnight,
} from '../src/hooks/useTimeBoundarySync.js';
import {
  buildBackendTaskQueryParams,
  buildCategoryBackendQueryParams,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from '../src/utils/taskFilterUtils.js';
import { taskQueryKeys } from '../src/utils/taskQueryKeys.js';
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

test('getTaskStats extracts real backend stats and handles zero-task and clamping edge cases', async () => {
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: createCsrfManager({ fetchToken: async () => 't' }),
    adapter: async (config) => {
      assert.equal(config.url, '/tasks/stats');
      if (config.headers.get?.('X-Case') === 'zero' || config.headers['X-Case'] === 'zero') {
        return makeResponse(config, 200, {
          success: true,
          message: 'Dashboard statistics retrieved successfully',
          data: {
            totalTasks: 0,
            pendingTasks: 0,
            completedTasks: 0,
            overdueTasks: 0,
            upcomingTasks: 0,
            todayTasks: 0,
            highPriorityPendingTasks: 0,
            completionPercentage: 0,
          },
        });
      }

      return makeResponse(config, 200, {
        success: true,
        message: 'Dashboard statistics retrieved successfully',
        data: {
          totalTasks: 20,
          pendingTasks: 8,
          completedTasks: 12,
          overdueTasks: 2,
          upcomingTasks: 5,
          todayTasks: 3,
          highPriorityPendingTasks: 3,
          completionPercentage: 60,
        },
      });
    },
  });

  const normal = await getTaskStats({ client });
  assert.deepEqual(normal.stats, {
    totalTasks: 20,
    pendingTasks: 8,
    completedTasks: 12,
    overdueTasks: 2,
    upcomingTasks: 5,
    todayTasks: 3,
    highPriorityPendingTasks: 3,
    completionPercentage: 60,
  });
  assert.equal(
    normal.stats.completedTasks + normal.stats.pendingTasks,
    normal.stats.totalTasks
  );

  const zero = await getTaskStats({
    client: {
      get: (url, opts) => client.get(url, { ...opts, headers: { 'X-Case': 'zero' } }),
    },
  });
  assert.equal(zero.stats.totalTasks, 0);
  assert.equal(zero.stats.completionPercentage, 0);
});

test('getTodayGreetingSubtitle, mapStatsToSidebarCounts, and computePriorityDistribution stay mathematically consistent', () => {
  assert.equal(getTodayGreetingSubtitle(null), 'Overview of your personal workspace.');
  assert.equal(getTodayGreetingSubtitle({ todayTasks: 0 }), "You're all caught up for today.");
  assert.equal(getTodayGreetingSubtitle({ todayTasks: 1 }), 'You have 1 task remaining today.');
  assert.equal(getTodayGreetingSubtitle({ todayTasks: 5 }), 'You have 5 tasks remaining today.');

  assert.deepEqual(mapStatsToSidebarCounts(null), {});
  assert.deepEqual(
    mapStatsToSidebarCounts({
      totalTasks: 20,
      todayTasks: 3,
      upcomingTasks: 5,
      pendingTasks: 8,
      completedTasks: 12,
      overdueTasks: 2,
    }),
    {
      all: 20,
      today: 3,
      upcoming: 5,
      pending: 8,
      completed: 12,
      overdue: 2,
    }
  );

  assert.deepEqual(
    computePriorityDistribution({ pendingTasks: 8, highPriorityPendingTasks: 3 }),
    { pendingTasks: 8, highPriorityPendingTasks: 3, otherPendingTasks: 5 }
  );
  // Clamps impossible negative subtraction safely
  assert.deepEqual(
    computePriorityDistribution({ pendingTasks: 2, highPriorityPendingTasks: 5 }),
    { pendingTasks: 2, highPriorityPendingTasks: 2, otherPendingTasks: 0 }
  );
});

test('combined search, filter, sort, and pagination params match backend contract and omit disallowed fields', async () => {
  let capturedParams = null;

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: createCsrfManager({ fetchToken: async () => 't' }),
    adapter: async (config) => {
      capturedParams = config.params;
      return makeResponse(config, 200, {
        success: true,
        message: 'Tasks retrieved successfully',
        data: {
          tasks: [],
          count: 0,
          pagination: {
            currentPage: 2,
            totalPages: 5,
            totalTasks: 48,
            limit: 10,
            hasNextPage: true,
            hasPreviousPage: true,
          },
        },
      });
    },
  });

  const urlParams = new URLSearchParams(
    'search=%20assignment%20&status=pending&priority=high&due=this-week&sort=nearest&page=2&limit=10&userId=attacker'
  );
  const parsed = parseFiltersFromSearchParams(urlParams, 'all');
  const query = buildBackendTaskQueryParams(parsed);

  const res = await getTasks({ ...query, userId: 'attacker', bogus: '1' }, { client });
  assert.deepEqual(capturedParams, {
    search: 'assignment',
    status: 'pending',
    priority: 'high',
    due: 'this-week',
    sort: 'nearest',
    page: 2,
    limit: 10,
  });
  assert.equal('userId' in capturedParams, false);
  assert.equal('bogus' in capturedParams, false);
  assert.equal(res.pagination.totalTasks, 48);
  assert.equal(res.pagination.totalPages, 5);
});

test('URL serialization round-trip preserves filters, sorting, and category constraints', () => {
  const input = new URLSearchParams('search=React&priority=high&due=today&sort=priority&page=3&limit=20');
  const parsedAll = parseFiltersFromSearchParams(input, 'all');
  const serialized = serializeFiltersToSearchParams(parsedAll, 'all');
  assert.equal(serialized.get('search'), 'React');
  assert.equal(serialized.get('priority'), 'high');
  assert.equal(serialized.get('due'), 'today');
  assert.equal(serialized.get('sort'), 'priority');
  assert.equal(serialized.get('page'), '3');
  assert.equal(serialized.get('limit'), '20');

  // Invalid URL params normalize safely without throwing
  const invalid = parseFiltersFromSearchParams(
    new URLSearchParams('status=bogus&priority=urgent&page=-4&limit=999&sort=evil'),
    'all'
  );
  assert.equal(invalid.status, 'all');
  assert.equal(invalid.priority, '');
  assert.equal(invalid.page, 1);
  assert.equal(invalid.limit, 10);
  assert.equal(invalid.sort, 'newest');

  // Overdue page omits contradictory due param
  const overdueQuery = buildCategoryBackendQueryParams('overdue', parsedAll);
  assert.equal(overdueQuery.status, 'overdue');
  assert.equal('due' in overdueQuery, false);
});

test('midnight boundary calculation uses Asia/Kolkata timezone accurately', () => {
  // 2026-12-17T18:20:00.000Z is 2026-12-17 23:50:00 IST (+05:30)
  const tenMinBeforeMidnightIst = new Date('2026-12-17T18:20:00.000Z');
  assert.equal(getKolkataDateKey(tenMinBeforeMidnightIst), '2026-12-17');
  const msUntil = getMsUntilNextKolkataMidnight(tenMinBeforeMidnightIst);
  // Expect 10 minutes + 5 seconds = 605,000 ms
  assert.equal(msUntil, 605000);
});

test('outdated GET requests support AbortSignal cancellation and cache keys isolate users cleanly', async () => {
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: createCsrfManager({ fetchToken: async () => 't' }),
    adapter: async (config) => {
      if (config.signal?.aborted) {
        throw new AxiosError('canceled', 'ERR_CANCELED', config);
      }
      if (config.url === '/tasks/stats') {
        throw makeErrorResponse({
          status: 503,
          config,
          data: { success: false, message: 'Database connection unavailable' },
        });
      }
      return makeResponse(config, 200, { success: true, data: { tasks: [] } });
    },
  });

  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => getTasks({ search: 'old' }, { signal: controller.signal, client }),
    (err) => err.isCancelled === true
  );

  await assert.rejects(
    () => getTaskStats({ client }),
    (err) => err.status === 503 && err.message === 'Database connection unavailable'
  );

  // Cache invalidation & cross-account isolation via QueryClient
  const qc = createAppQueryClient();
  qc.setQueryData(taskQueryKeys.stats('user-1'), { stats: { totalTasks: 15 } });
  assert.equal(qc.getQueryData(taskQueryKeys.stats('user-2')), undefined);
  await clearApplicationQueryCache(qc);
  assert.equal(qc.getQueryData(taskQueryKeys.stats('user-1')), undefined);
});
