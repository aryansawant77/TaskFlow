import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';

const TEST_JWT_SECRET = 'isolated-filters-test-jwt-secret-minimum-32-chars-77777';
const VALID_PASSWORD = 'TaskFlow!FiltersPassword#2026';

let mongoServer;

const fetchCsrfToken = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  expect(res.status).toBe(200);
  return res.body.data.csrfToken;
};

const registerAndLogin = async ({ name, email }) => {
  const agent = request.agent(app);

  const regCsrf = await fetchCsrfToken(agent);
  const regRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', regCsrf)
    .send({
      name,
      email,
      password: VALID_PASSWORD,
      confirmPassword: VALID_PASSWORD,
    });
  expect(regRes.status).toBe(201);

  const loginCsrf = await fetchCsrfToken(agent);
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', loginCsrf)
    .send({
      email,
      password: VALID_PASSWORD,
    });
  expect(loginRes.status).toBe(200);

  const csrfToken = await fetchCsrfToken(agent);
  return {
    agent,
    csrfToken,
    user: loginRes.body.data.user,
  };
};

const createTask = async (session, payload) => {
  const res = await session.agent
    .post('/api/tasks')
    .set('X-CSRF-Token', session.csrfToken)
    .send(payload);
  expect(res.status).toBe(201);
  return res.body.data.task;
};

const completeTask = async (session, taskId) => {
  const res = await session.agent
    .patch(`/api/tasks/${taskId}/complete`)
    .set('X-CSRF-Token', session.csrfToken);
  expect(res.status).toBe(200);
  return res.body.data.task;
};

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_URL = 'http://localhost:5173';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([User.syncIndexes(), Task.syncIndexes()]);
}, 60000);

beforeEach(async () => {
  await Promise.all([Task.deleteMany({}), User.deleteMany({})]);
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Search, Filtering, Sorting, Pagination & Dashboard Stats (filters.test.js)', () => {
  describe('Task Search', () => {
    it('supports case-insensitive partial search across title and description, special chars, and empty matches', async () => {
      const session = await registerAndLogin({ name: 'Search User', email: 'search@example.com' });

      await createTask(session, {
        title: 'Complete React Assignment',
        description: 'Build reusable components',
        priority: 'high',
        dueDate: '2027-04-10T10:00:00.000Z',
      });
      await createTask(session, {
        title: 'Groceries',
        description: 'Review Assignment rubric later',
        priority: 'low',
        dueDate: '2027-04-11T10:00:00.000Z',
      });
      await createTask(session, {
        title: 'Fix C++ (v2.0) [urgent]? bug',
        description: 'Regex metacharacters check',
        priority: 'medium',
        dueDate: '2027-04-12T10:00:00.000Z',
      });

      // Case-insensitive partial search matching title + description
      const res1 = await session.agent.get('/api/tasks?search=%20%20ASSIGN%20%20');
      expect(res1.status).toBe(200);
      expect(res1.body.data.count).toBe(2);
      expect(res1.body.data.tasks.map((t) => t.title)).toEqual(
        expect.arrayContaining(['Complete React Assignment', 'Groceries'])
      );

      // Search matching description only
      const resDesc = await session.agent.get('/api/tasks?search=reusable');
      expect(resDesc.status).toBe(200);
      expect(resDesc.body.data.count).toBe(1);
      expect(resDesc.body.data.tasks[0].title).toBe('Complete React Assignment');

      // Regex special characters escaped safely
      const resSpecial = await session.agent.get(
        `/api/tasks?search=${encodeURIComponent('C++ (v2.0) [urgent]?')}`
      );
      expect(resSpecial.status).toBe(200);
      expect(resSpecial.body.data.count).toBe(1);
      expect(resSpecial.body.data.tasks[0].title).toBe('Fix C++ (v2.0) [urgent]? bug');

      // Empty search results
      const resEmpty = await session.agent.get('/api/tasks?search=nonexistentxyz');
      expect(resEmpty.status).toBe(200);
      expect(resEmpty.body.data.tasks).toEqual([]);
      expect(resEmpty.body.data.count).toBe(0);
      expect(resEmpty.body.data.pagination.totalTasks).toBe(0);
      expect(resEmpty.body.data.pagination.totalPages).toBe(0);
    });
  });

  describe('Status & Priority Filtering', () => {
    it('filters accurately by all, pending, completed, overdue, upcoming, and priority', async () => {
      // Freeze only Date to Wed Dec 16, 2026 12:00:00 IST (06:30:00Z)
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-16T12:00:00+05:30'),
      });

      const session = await registerAndLogin({ name: 'Status User', email: 'status@example.com' });

      const overdueTask = await createTask(session, {
        title: 'Overdue High',
        priority: 'high',
        dueDate: '2026-12-16T10:00:00+05:30', // 2h ago
      });
      const upcomingSoonTask = await createTask(session, {
        title: 'Upcoming Medium',
        priority: 'medium',
        dueDate: '2026-12-18T12:00:00+05:30', // +2 days
      });
      const futureFarTask = await createTask(session, {
        title: 'Far Future Low',
        priority: 'low',
        dueDate: '2026-12-30T12:00:00+05:30', // +14 days (pending, not upcoming)
      });
      const completedPastTask = await createTask(session, {
        title: 'Completed Past',
        priority: 'high',
        dueDate: '2026-12-10T12:00:00+05:30',
      });
      await completeTask(session, completedPastTask._id);

      const allRes = await session.agent.get('/api/tasks?status=all');
      expect(allRes.status).toBe(200);
      expect(allRes.body.data.count).toBe(4);

      const pendingRes = await session.agent.get('/api/tasks?status=pending');
      expect(pendingRes.body.data.tasks.map((t) => t._id)).toEqual(
        expect.arrayContaining([overdueTask._id, upcomingSoonTask._id, futureFarTask._id])
      );
      expect(pendingRes.body.data.count).toBe(3);

      const completedRes = await session.agent.get('/api/tasks?status=completed');
      expect(completedRes.body.data.count).toBe(1);
      expect(completedRes.body.data.tasks[0]._id).toBe(completedPastTask._id);

      const overdueRes = await session.agent.get('/api/tasks?status=overdue');
      expect(overdueRes.body.data.count).toBe(1);
      expect(overdueRes.body.data.tasks[0]._id).toBe(overdueTask._id);

      const upcomingRes = await session.agent.get('/api/tasks?status=upcoming');
      expect(upcomingRes.body.data.count).toBe(1);
      expect(upcomingRes.body.data.tasks[0]._id).toBe(upcomingSoonTask._id);

      const highRes = await session.agent.get('/api/tasks?priority=high');
      expect(highRes.body.data.count).toBe(2);
      const medRes = await session.agent.get('/api/tasks?priority=medium');
      expect(medRes.body.data.count).toBe(1);
      const lowRes = await session.agent.get('/api/tasks?priority=low');
      expect(lowRes.body.data.count).toBe(1);
    });
  });

  describe('Timezone-Aware Date Filtering & Boundary Conditions (Asia/Kolkata)', () => {
    it('filters today, tomorrow, and Monday-Sunday this-week with inclusive start and exclusive end', async () => {
      // Freeze Date to Wed Dec 16, 2026 12:00:00 IST
      // Week (Mon-Sun): Mon Dec 14 00:00 IST .. Mon Dec 21 00:00 IST (exclusive)
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-16T12:00:00+05:30'),
      });

      const session = await registerAndLogin({ name: 'Date User', email: 'date@example.com' });

      const todayStartBoundary = await createTask(session, {
        title: 'Today Start',
        dueDate: '2026-12-16T00:00:00.000+05:30',
      });
      const todayLate = await createTask(session, {
        title: 'Today Late',
        dueDate: '2026-12-16T23:59:59.000+05:30',
      });
      const tomorrowStartBoundary = await createTask(session, {
        title: 'Tomorrow Start (Exclusive Today End)',
        dueDate: '2026-12-17T00:00:00.000+05:30',
      });
      const mondayStart = await createTask(session, {
        title: 'Monday Start',
        dueDate: '2026-12-14T00:00:00.000+05:30',
      });
      const sundayLate = await createTask(session, {
        title: 'Sunday Late',
        dueDate: '2026-12-20T23:59:59.000+05:30',
      });
      const nextMondayExclusive = await createTask(session, {
        title: 'Next Monday Exclusive',
        dueDate: '2026-12-21T00:00:00.000+05:30',
      });

      const todayRes = await session.agent.get('/api/tasks?due=today');
      expect(todayRes.status).toBe(200);
      expect(todayRes.body.data.tasks.map((t) => t._id)).toEqual(
        expect.arrayContaining([todayStartBoundary._id, todayLate._id])
      );
      expect(todayRes.body.data.tasks.map((t) => t._id)).not.toContain(
        tomorrowStartBoundary._id
      );

      const tomorrowRes = await session.agent.get('/api/tasks?due=tomorrow');
      expect(tomorrowRes.status).toBe(200);
      expect(tomorrowRes.body.data.count).toBe(1);
      expect(tomorrowRes.body.data.tasks[0]._id).toBe(tomorrowStartBoundary._id);

      const weekRes = await session.agent.get('/api/tasks?due=this-week');
      expect(weekRes.status).toBe(200);
      expect(weekRes.body.data.count).toBe(5);
      expect(weekRes.body.data.tasks.map((t) => t._id)).toEqual(
        expect.arrayContaining([
          mondayStart._id,
          todayStartBoundary._id,
          todayLate._id,
          tomorrowStartBoundary._id,
          sundayLate._id,
        ])
      );
      expect(weekRes.body.data.tasks.map((t) => t._id)).not.toContain(
        nextMondayExclusive._id
      );

      // Combined date + status filter (overdue tasks due today)
      const todayOverdueRes = await session.agent.get('/api/tasks?due=today&status=overdue');
      expect(todayOverdueRes.status).toBe(200);
      expect(todayOverdueRes.body.data.count).toBe(1);
      expect(todayOverdueRes.body.data.tasks[0]._id).toBe(todayStartBoundary._id);
    });
  });

  describe('Sorting, Priority Ranking, Pagination & Combined Filters', () => {
    it('supports newest, oldest, nearest, farthest, and non-alphabetical priority sorting', async () => {
      const session = await registerAndLogin({ name: 'Sort User', email: 'sort@example.com' });

      const t1 = await createTask(session, {
        title: 'First Created Low Far',
        priority: 'low',
        dueDate: '2027-06-30T10:00:00.000Z',
      });
      await new Promise((r) => setTimeout(r, 15));
      const t2 = await createTask(session, {
        title: 'Second Created High Mid',
        priority: 'high',
        dueDate: '2027-06-15T10:00:00.000Z',
      });
      await new Promise((r) => setTimeout(r, 15));
      const t3 = await createTask(session, {
        title: 'Third Created Medium Near',
        priority: 'medium',
        dueDate: '2027-06-01T10:00:00.000Z',
      });

      const newest = await session.agent.get('/api/tasks?sort=newest');
      expect(newest.body.data.tasks.map((t) => t._id)).toEqual([t3._id, t2._id, t1._id]);

      const oldest = await session.agent.get('/api/tasks?sort=oldest');
      expect(oldest.body.data.tasks.map((t) => t._id)).toEqual([t1._id, t2._id, t3._id]);

      const nearest = await session.agent.get('/api/tasks?sort=nearest');
      expect(nearest.body.data.tasks.map((t) => t._id)).toEqual([t3._id, t2._id, t1._id]);

      const farthest = await session.agent.get('/api/tasks?sort=farthest');
      expect(farthest.body.data.tasks.map((t) => t._id)).toEqual([t1._id, t2._id, t3._id]);

      // Priority ranking: high -> medium -> low (NOT alphabetical high -> low -> medium)
      const byPriority = await session.agent.get('/api/tasks?sort=priority');
      expect(byPriority.body.data.tasks.map((t) => t.priority)).toEqual([
        'high',
        'medium',
        'low',
      ]);
    });

    it('paginates after sorting and handles combined filters', async () => {
      const session = await registerAndLogin({ name: 'Page User', email: 'page@example.com' });

      for (let i = 1; i <= 5; i++) {
        await createTask(session, {
          title: `Project Task ${i}`,
          priority: i <= 3 ? 'high' : 'low',
          dueDate: `2027-05-0${i}T10:00:00.000Z`,
        });
      }

      const page1 = await session.agent.get(
        '/api/tasks?search=project&status=pending&priority=high&sort=nearest&page=1&limit=2'
      );
      expect(page1.status).toBe(200);
      expect(page1.body.data.count).toBe(2);
      expect(page1.body.data.tasks.map((t) => t.title)).toEqual([
        'Project Task 1',
        'Project Task 2',
      ]);
      expect(page1.body.data.pagination).toEqual({
        currentPage: 1,
        totalPages: 2,
        totalTasks: 3,
        limit: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      });

      const page2 = await session.agent.get(
        '/api/tasks?search=project&status=pending&priority=high&sort=nearest&page=2&limit=2'
      );
      expect(page2.status).toBe(200);
      expect(page2.body.data.count).toBe(1);
      expect(page2.body.data.tasks.map((t) => t.title)).toEqual(['Project Task 3']);
      expect(page2.body.data.pagination).toEqual({
        currentPage: 2,
        totalPages: 2,
        totalTasks: 3,
        limit: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });
  });

  describe('Query Validation', () => {
    it('rejects invalid query parameters and operators with 422', async () => {
      const session = await registerAndLogin({ name: 'Val User', email: 'val@example.com' });

      const invalidQueries = [
        '/api/tasks?status=archived',
        '/api/tasks?priority=urgent',
        '/api/tasks?due=next-year',
        '/api/tasks?sort=alphabetical',
        '/api/tasks?page=0',
        '/api/tasks?page=-1',
        '/api/tasks?page=abc',
        '/api/tasks?limit=0',
        '/api/tasks?limit=101',
        `/api/tasks?search=${'a'.repeat(101)}`,
        '/api/tasks?search[$ne]=hack',
        '/api/tasks?userId=507f1f77bcf86cd799439011',
        '/api/tasks?unknown=1',
      ];

      for (const url of invalidQueries) {
        const res = await session.agent.get(url);
        expect(res.status).toBe(422);
      }
    });
  });

  describe('Dashboard Statistics (GET /api/tasks/stats)', () => {
    it('returns zeroed statistics when user has no tasks', async () => {
      const session = await registerAndLogin({ name: 'Empty Stats', email: 'emptystats@example.com' });

      const res = await session.agent.get('/api/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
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
    });

    it('calculates accurate dashboard statistics and rounds completionPercentage to 2 decimals', async () => {
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-16T12:00:00+05:30'),
      });

      const session = await registerAndLogin({ name: 'Stats User', email: 'stats@example.com' });

      // 1. Completed task due today (should NOT count in todayTasks, overdueTasks, upcomingTasks, or highPriorityPendingTasks)
      const t1 = await createTask(session, {
        title: 'Completed Today',
        priority: 'high',
        dueDate: '2026-12-16T14:00:00+05:30',
      });
      await completeTask(session, t1._id);

      // 2. Incomplete high-priority task due today earlier (overdue + today + highPriorityPending)
      await createTask(session, {
        title: 'Overdue Today High',
        priority: 'high',
        dueDate: '2026-12-16T09:00:00+05:30',
      });

      // 3. Incomplete medium-priority task due later today (upcoming + today)
      await createTask(session, {
        title: 'Upcoming Today Medium',
        priority: 'medium',
        dueDate: '2026-12-16T18:00:00+05:30',
      });

      const statsRes = await session.agent.get('/api/tasks/stats');
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data).toEqual({
        totalTasks: 3,
        pendingTasks: 2,
        completedTasks: 1,
        overdueTasks: 1,
        upcomingTasks: 1,
        todayTasks: 2,
        highPriorityPendingTasks: 1,
        completionPercentage: 33.33,
      });
    });
  });

  describe('Authentication & Cross-User Isolation for Search, Filters, Pagination & Stats', () => {
    it('rejects unauthenticated requests to filtered tasks and stats with 401', async () => {
      expect((await request(app).get('/api/tasks?search=test&status=pending')).status).toBe(401);
      expect((await request(app).get('/api/tasks/stats')).status).toBe(401);
    });

    it('isolates search, filters, pagination counts, and dashboard statistics strictly per user', async () => {
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-12-16T12:00:00+05:30'),
      });

      const userA = await registerAndLogin({ name: 'User A', email: 'filter-a@example.com' });
      const userB = await registerAndLogin({ name: 'User B', email: 'filter-b@example.com' });

      await createTask(userA, {
        title: 'Alpha Project',
        description: 'User A only',
        priority: 'high',
        dueDate: '2026-12-16T15:00:00+05:30',
      });

      const taskB1 = await createTask(userB, {
        title: 'Beta Project 1',
        description: 'User B secret',
        priority: 'high',
        dueDate: '2026-12-16T16:00:00+05:30',
      });
      await createTask(userB, {
        title: 'Beta Project 2',
        description: 'User B secret',
        priority: 'high',
        dueDate: '2026-12-17T16:00:00+05:30',
      });
      await completeTask(userB, taskB1._id);

      // Search & Filter & Pagination Isolation for User A
      const searchA = await userA.agent.get('/api/tasks?search=Project&priority=high&page=1&limit=10');
      expect(searchA.status).toBe(200);
      expect(searchA.body.data.count).toBe(1);
      expect(searchA.body.data.pagination.totalTasks).toBe(1);
      expect(searchA.body.data.tasks[0].title).toBe('Alpha Project');
      expect(JSON.stringify(searchA.body)).not.toContain('Beta Project');

      // Search & Filter & Pagination Isolation for User B
      const searchB = await userB.agent.get('/api/tasks?search=Project&status=completed');
      expect(searchB.status).toBe(200);
      expect(searchB.body.data.count).toBe(1);
      expect(searchB.body.data.pagination.totalTasks).toBe(1);
      expect(searchB.body.data.tasks[0].title).toBe('Beta Project 1');
      expect(JSON.stringify(searchB.body)).not.toContain('Alpha Project');

      // Stats Isolation
      const statsA = await userA.agent.get('/api/tasks/stats');
      expect(statsA.status).toBe(200);
      expect(statsA.body.data).toEqual({
        totalTasks: 1,
        pendingTasks: 1,
        completedTasks: 0,
        overdueTasks: 0,
        upcomingTasks: 1,
        todayTasks: 1,
        highPriorityPendingTasks: 1,
        completionPercentage: 0,
      });

      const statsB = await userB.agent.get('/api/tasks/stats');
      expect(statsB.status).toBe(200);
      expect(statsB.body.data).toEqual({
        totalTasks: 2,
        pendingTasks: 1,
        completedTasks: 1,
        overdueTasks: 0,
        upcomingTasks: 1,
        todayTasks: 0,
        highPriorityPendingTasks: 1,
        completionPercentage: 50,
      });
    });
  });
});
