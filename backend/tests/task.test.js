import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';

const TEST_JWT_SECRET = 'isolated-task-test-jwt-secret-minimum-32-chars-67890';
const VALID_PASSWORD = 'TaskFlow!SecurePassword#2026';

let mongoServer;

const fetchCsrfToken = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  expect(res.status).toBe(200);
  return res.body.data.csrfToken;
};

const createAuthenticatedSession = async ({
  name = 'Task Owner',
  email = 'owner@example.com',
} = {}) => {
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

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Task Management APIs (task.test.js)', () => {
  describe('POST /api/tasks (Create Task)', () => {
    it('creates a valid task with 201 and stores authenticated owner with defaults', async () => {
      const { agent, csrfToken, user } = await createAuthenticatedSession();

      const res = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: '  Complete Internship Assignment  ',
          dueDate: '2027-02-10T12:00:00.000Z',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Task created successfully');
      const { task } = res.body.data;
      expect(task.userId).toBe(user.id);
      expect(task.title).toBe('Complete Internship Assignment');
      expect(task.description).toBe('');
      expect(task.priority).toBe('medium');
      expect(task.isCompleted).toBe(false);
      expect(task.completedAt).toBeNull();
    });

    it('accepts past due dates and timezone offsets for overdue tasks', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const res = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Overdue Task',
          description: 'Past due with offset',
          priority: 'high',
          dueDate: '2020-01-10T14:30:00+05:30',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.task.priority).toBe('high');
      expect(new Date(res.body.data.task.dueDate).toISOString()).toBe('2020-01-10T09:00:00.000Z');
    });

    it('rejects missing, empty, or excessively long titles with 422', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const missingTitle = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ dueDate: '2027-02-10T12:00:00.000Z' });
      expect(missingTitle.status).toBe(422);

      const emptyTitle = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: '   ', dueDate: '2027-02-10T12:00:00.000Z' });
      expect(emptyTitle.status).toBe(422);

      const longTitle = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'A'.repeat(151), dueDate: '2027-02-10T12:00:00.000Z' });
      expect(longTitle.status).toBe(422);
    });

    it('rejects invalid priority, missing dueDate, and invalid dueDate formats with 422', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const invalidPriority = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Valid Title',
          priority: 'urgent',
          dueDate: '2027-02-10T12:00:00.000Z',
        });
      expect(invalidPriority.status).toBe(422);

      const missingDate = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Valid Title' });
      expect(missingDate.status).toBe(422);

      const invalidDate = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Valid Title', dueDate: 'not-an-iso-date' });
      expect(invalidDate.status).toBe(422);

      const missingTimezoneDate = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Valid Title', dueDate: '2027-02-10T12:00:00' });
      expect(missingTimezoneDate.status).toBe(422);
    });

    it('rejects unauthorized fields with 422', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      for (const extra of [
        { _id: new mongoose.Types.ObjectId().toString() },
        { userId: new mongoose.Types.ObjectId().toString() },
        { owner: new mongoose.Types.ObjectId().toString() },
        { createdBy: new mongoose.Types.ObjectId().toString() },
        { isCompleted: true },
        { completedAt: new Date().toISOString() },
        { createdAt: new Date().toISOString() },
        { updatedAt: new Date().toISOString() },
        { __v: 0 },
      ]) {
        const res = await agent
          .post('/api/tasks')
          .set('X-CSRF-Token', csrfToken)
          .send({
            title: 'Valid Title',
            dueDate: '2027-02-10T12:00:00.000Z',
            ...extra,
          });
        expect(res.status).toBe(422);
      }
    });
  });

  describe('GET /api/tasks (List Personal Tasks)', () => {
    it('handles empty task list with count 0', async () => {
      const { agent } = await createAuthenticatedSession();

      const res = await agent.get('/api/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Tasks retrieved successfully',
        data: {
          tasks: [],
          count: 0,
          pagination: {
            currentPage: 1,
            totalPages: 0,
            totalTasks: 0,
            limit: 10,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
      });
    });

    it('retrieves personal tasks sorted newest first with accurate count', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'First Task', dueDate: '2027-02-10T12:00:00.000Z' });

      await new Promise((resolve) => setTimeout(resolve, 15));

      await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Second Task', dueDate: '2027-02-11T12:00:00.000Z' });

      const res = await agent.get('/api/tasks');
      expect(res.status).toBe(200);
      expect(res.body.data.count).toBe(2);
      expect(res.body.data.tasks).toHaveLength(2);
      expect(res.body.data.tasks[0].title).toBe('Second Task');
      expect(res.body.data.tasks[1].title).toBe('First Task');
    });

    it('rejects unsupported query parameters', async () => {
      const { agent } = await createAuthenticatedSession();

      const res = await agent.get('/api/tasks?unsupportedParam=test');
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/tasks/:id (Get Individual Task)', () => {
    it('returns 200 for a valid personal task', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const createRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Single Task', dueDate: '2027-02-10T12:00:00.000Z' });

      const taskId = createRes.body.data.task._id;
      const res = await agent.get(`/api/tasks/${taskId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.task._id).toBe(taskId);
      expect(res.body.data.task.title).toBe('Single Task');
    });

    it('returns 400 for invalid task ID format and 404 for nonexistent task', async () => {
      const { agent } = await createAuthenticatedSession();

      const invalidRes = await agent.get('/api/tasks/not-a-valid-objectid');
      expect(invalidRes.status).toBe(400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await agent.get(`/api/tasks/${missingId}`);
      expect(missingRes.status).toBe(404);
      expect(missingRes.body).toEqual({
        success: false,
        message: 'Task not found',
      });
    });
  });

  describe('PATCH /api/tasks/:id (Update Task)', () => {
    it('performs a partial update while preserving unspecified fields', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const createRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Initial Title',
          description: 'Original Description',
          priority: 'high',
          dueDate: '2027-02-10T12:00:00.000Z',
        });
      const taskId = createRes.body.data.task._id;

      const updateRes = await agent
        .patch(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Updated Title',
          priority: 'low',
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.task.title).toBe('Updated Title');
      expect(updateRes.body.data.task.priority).toBe('low');
      expect(updateRes.body.data.task.description).toBe('Original Description');
      expect(updateRes.body.data.task.dueDate).toBe('2027-02-10T12:00:00.000Z');
    });

    it('rejects empty update, invalid priority, direct status modification, and ownership modification', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const createRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Guard Task',
          dueDate: '2027-02-10T12:00:00.000Z',
        });
      const taskId = createRes.body.data.task._id;

      const emptyUpdate = await agent
        .patch(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken)
        .send({});
      expect(emptyUpdate.status).toBe(422);

      const invalidPriority = await agent
        .patch(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ priority: 'critical' });
      expect(invalidPriority.status).toBe(422);

      const directStatus = await agent
        .patch(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ isCompleted: true });
      expect(directStatus.status).toBe(422);

      const ownershipChange = await agent
        .patch(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ userId: new mongoose.Types.ObjectId().toString() });
      expect(ownershipChange.status).toBe(422);
    });
  });

  describe('DELETE /api/tasks/:id (Delete Task)', () => {
    it('deletes a personal task and returns 404 on subsequent access or repeated deletion', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const createRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({ title: 'Task to Delete', dueDate: '2027-02-10T12:00:00.000Z' });
      const taskId = createRes.body.data.task._id;

      const delRes = await agent
        .delete(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken);
      expect(delRes.status).toBe(200);
      expect(delRes.body).toEqual({
        success: true,
        message: 'Task deleted successfully',
      });

      const getAfterDel = await agent.get(`/api/tasks/${taskId}`);
      expect(getAfterDel.status).toBe(404);

      const repeatDel = await agent
        .delete(`/api/tasks/${taskId}`)
        .set('X-CSRF-Token', csrfToken);
      expect(repeatDel.status).toBe(404);
    });
  });

  describe('PATCH /api/tasks/:id/complete & /reopen', () => {
    it('completes a task, preserves completedAt on repeated completion, and safely reopens', async () => {
      const { agent, csrfToken } = await createAuthenticatedSession();

      const createRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Lifecycle Task',
          description: 'Preserve me',
          priority: 'high',
          dueDate: '2027-02-10T12:00:00.000Z',
        });
      const taskId = createRes.body.data.task._id;

      const completeRes1 = await agent
        .patch(`/api/tasks/${taskId}/complete`)
        .set('X-CSRF-Token', csrfToken);
      expect(completeRes1.status).toBe(200);
      expect(completeRes1.body.data.task.isCompleted).toBe(true);
      expect(completeRes1.body.data.task.completedAt).toBeTruthy();
      const firstCompletedAt = completeRes1.body.data.task.completedAt;

      await new Promise((resolve) => setTimeout(resolve, 20));

      const completeRes2 = await agent
        .patch(`/api/tasks/${taskId}/complete`)
        .set('X-CSRF-Token', csrfToken);
      expect(completeRes2.status).toBe(200);
      expect(completeRes2.body.data.task.isCompleted).toBe(true);
      expect(completeRes2.body.data.task.completedAt).toBe(firstCompletedAt);
      expect(completeRes2.body.data.task.title).toBe('Lifecycle Task');
      expect(completeRes2.body.data.task.description).toBe('Preserve me');

      const reopenRes1 = await agent
        .patch(`/api/tasks/${taskId}/reopen`)
        .set('X-CSRF-Token', csrfToken);
      expect(reopenRes1.status).toBe(200);
      expect(reopenRes1.body.data.task.isCompleted).toBe(false);
      expect(reopenRes1.body.data.task.completedAt).toBeNull();
      expect(reopenRes1.body.data.task.priority).toBe('high');

      const reopenRes2 = await agent
        .patch(`/api/tasks/${taskId}/reopen`)
        .set('X-CSRF-Token', csrfToken);
      expect(reopenRes2.status).toBe(200);
      expect(reopenRes2.body.data.task.isCompleted).toBe(false);
      expect(reopenRes2.body.data.task.completedAt).toBeNull();
    });
  });
});
