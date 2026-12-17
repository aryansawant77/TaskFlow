import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';

const TEST_JWT_SECRET = 'isolated-privacy-test-jwt-secret-minimum-32-chars-99999';
const VALID_PASSWORD = 'TaskFlow!PrivacyPassword#2026';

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

const createTaskForSession = async (session, payload) => {
  const res = await session.agent
    .post('/api/tasks')
    .set('X-CSRF-Token', session.csrfToken)
    .send(payload);
  expect(res.status).toBe(201);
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

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Strict User Privacy & Cross-User Task Isolation (privacy.test.js)', () => {
  const setupTwoUsersWithTasks = async () => {
    const userA = await registerAndLogin({
      name: 'Aryan',
      email: 'aryan@example.com',
    });
    const userB = await registerAndLogin({
      name: 'Rahul',
      email: 'rahul@example.com',
    });

    const taskA1 = await createTaskForSession(userA, {
      title: 'Aryan Secret Task 1',
      description: 'Private details for Aryan 1',
      priority: 'high',
      dueDate: '2027-03-01T10:00:00.000Z',
    });
    const taskA2 = await createTaskForSession(userA, {
      title: 'Aryan Secret Task 2',
      description: 'Private details for Aryan 2',
      priority: 'low',
      dueDate: '2027-03-02T10:00:00.000Z',
    });

    const taskB1 = await createTaskForSession(userB, {
      title: 'Rahul Secret Task 1',
      description: 'Private details for Rahul 1',
      priority: 'medium',
      dueDate: '2027-03-03T10:00:00.000Z',
    });
    const taskB2 = await createTaskForSession(userB, {
      title: 'Rahul Secret Task 2',
      description: 'Private details for Rahul 2',
      priority: 'high',
      dueDate: '2027-03-04T10:00:00.000Z',
    });
    const taskB3 = await createTaskForSession(userB, {
      title: 'Rahul Secret Task 3',
      description: 'Private details for Rahul 3',
      priority: 'low',
      dueDate: '2027-03-05T10:00:00.000Z',
    });

    return {
      userA,
      userB,
      tasksA: [taskA1, taskA2],
      tasksB: [taskB1, taskB2, taskB3],
    };
  };

  it('isolates task lists and personal counts strictly per user (Requirements 1, 2, 16)', async () => {
    const { userA, userB, tasksA, tasksB } = await setupTwoUsersWithTasks();

    const resA = await userA.agent.get('/api/tasks');
    expect(resA.status).toBe(200);
    expect(resA.body.data.count).toBe(2);
    expect(resA.body.data.tasks).toHaveLength(2);
    expect(resA.body.data.tasks.every((t) => t.userId === userA.user.id)).toBe(true);
    expect(resA.body.data.tasks.map((t) => t._id)).not.toContain(tasksB[0]._id);
    expect(JSON.stringify(resA.body)).not.toContain('Rahul Secret');

    const resB = await userB.agent.get('/api/tasks');
    expect(resB.status).toBe(200);
    expect(resB.body.data.count).toBe(3);
    expect(resB.body.data.tasks).toHaveLength(3);
    expect(resB.body.data.tasks.every((t) => t.userId === userB.user.id)).toBe(true);
    expect(resB.body.data.tasks.map((t) => t._id)).not.toContain(tasksA[0]._id);
    expect(JSON.stringify(resB.body)).not.toContain('Aryan Secret');
  });

  it('prevents User A from viewing, editing, deleting, completing, or reopening User B tasks (Requirements 3, 5, 6, 7, 8)', async () => {
    const { userA, tasksB } = await setupTwoUsersWithTasks();
    const targetTask = tasksB[0];

    const viewRes = await userA.agent.get(`/api/tasks/${targetTask._id}`);
    expect(viewRes.status).toBe(404);
    expect(viewRes.body).toEqual({ success: false, message: 'Task not found' });

    const editRes = await userA.agent
      .patch(`/api/tasks/${targetTask._id}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ title: 'Hacked by User A' });
    expect(editRes.status).toBe(404);
    expect(editRes.body).toEqual({ success: false, message: 'Task not found' });

    const completeRes = await userA.agent
      .patch(`/api/tasks/${targetTask._id}/complete`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(completeRes.status).toBe(404);
    expect(completeRes.body).toEqual({ success: false, message: 'Task not found' });

    const reopenRes = await userA.agent
      .patch(`/api/tasks/${targetTask._id}/reopen`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(reopenRes.status).toBe(404);
    expect(reopenRes.body).toEqual({ success: false, message: 'Task not found' });

    const deleteRes = await userA.agent
      .delete(`/api/tasks/${targetTask._id}`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(deleteRes.status).toBe(404);
    expect(deleteRes.body).toEqual({ success: false, message: 'Task not found' });

    // Confirm User B's task remains completely untouched in the database
    const intactTask = await Task.findById(targetTask._id);
    expect(intactTask).not.toBeNull();
    expect(intactTask.title).toBe(targetTask.title);
    expect(intactTask.description).toBe(targetTask.description);
    expect(intactTask.isCompleted).toBe(false);
    expect(intactTask.completedAt).toBeNull();
  });

  it('prevents User B from viewing, editing, deleting, completing, or reopening User A tasks (Requirements 4, 9, 10, 11, 12)', async () => {
    const { userB, tasksA } = await setupTwoUsersWithTasks();
    const targetTask = tasksA[0];

    const viewRes = await userB.agent.get(`/api/tasks/${targetTask._id}`);
    expect(viewRes.status).toBe(404);
    expect(viewRes.body).toEqual({ success: false, message: 'Task not found' });

    const editRes = await userB.agent
      .patch(`/api/tasks/${targetTask._id}`)
      .set('X-CSRF-Token', userB.csrfToken)
      .send({ title: 'Hacked by User B' });
    expect(editRes.status).toBe(404);
    expect(editRes.body).toEqual({ success: false, message: 'Task not found' });

    const completeRes = await userB.agent
      .patch(`/api/tasks/${targetTask._id}/complete`)
      .set('X-CSRF-Token', userB.csrfToken);
    expect(completeRes.status).toBe(404);
    expect(completeRes.body).toEqual({ success: false, message: 'Task not found' });

    const reopenRes = await userB.agent
      .patch(`/api/tasks/${targetTask._id}/reopen`)
      .set('X-CSRF-Token', userB.csrfToken);
    expect(reopenRes.status).toBe(404);
    expect(reopenRes.body).toEqual({ success: false, message: 'Task not found' });

    const deleteRes = await userB.agent
      .delete(`/api/tasks/${targetTask._id}`)
      .set('X-CSRF-Token', userB.csrfToken);
    expect(deleteRes.status).toBe(404);
    expect(deleteRes.body).toEqual({ success: false, message: 'Task not found' });

    // Confirm User A's task remains completely untouched in the database
    const intactTask = await Task.findById(targetTask._id);
    expect(intactTask).not.toBeNull();
    expect(intactTask.title).toBe(targetTask.title);
    expect(intactTask.isCompleted).toBe(false);
    expect(intactTask.completedAt).toBeNull();
  });

  it('prevents creating tasks for another user, changing ownership, or overriding identity via headers/queries (Requirements 13, 14, 15)', async () => {
    const { userA, userB, tasksA } = await setupTwoUsersWithTasks();

    // Attempt creating a task specifying User B's userId
    const createForOther = await userA.agent
      .post('/api/tasks')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        title: 'Spoofed Owner Task',
        dueDate: '2027-03-10T10:00:00.000Z',
        userId: userB.user.id,
      });
    expect(createForOther.status).toBe(422);

    // Attempt changing ownership of own task to User B
    const changeOwner = await userA.agent
      .patch(`/api/tasks/${tasksA[0]._id}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ userId: userB.user.id });
    expect(changeOwner.status).toBe(422);

    const dbTaskA = await Task.findById(tasksA[0]._id);
    expect(dbTaskA.userId.toString()).toBe(userA.user.id);

    // Attempt overriding identity via X-User-Id header and query param
    const listSpoof = await userA.agent
      .get('/api/tasks')
      .set('X-User-Id', userB.user.id);
    expect(listSpoof.status).toBe(200);
    expect(listSpoof.body.data.count).toBe(2);
    expect(listSpoof.body.data.tasks.every((t) => t.userId === userA.user.id)).toBe(true);

    const viewSpoof = await userA.agent
      .get(`/api/tasks/${tasksA[0]._id}`)
      .set('X-User-Id', userB.user.id);
    expect(viewSpoof.status).toBe(200);
    expect(viewSpoof.body.data.task.userId).toBe(userA.user.id);

    const querySpoof = await userA.agent.get(`/api/tasks?userId=${userB.user.id}`);
    expect(querySpoof.status).toBe(422);
  });

  it('isolates priority aggregation sorting, stats, and delete even with X-User-Id header spoofing', async () => {
    const { userA, userB, tasksB } = await setupTwoUsersWithTasks();

    const prioritySortRes = await userA.agent
      .get('/api/tasks?sort=priority')
      .set('X-User-Id', userB.user.id);
    expect(prioritySortRes.status).toBe(200);
    expect(prioritySortRes.body.data.count).toBe(2);
    expect(prioritySortRes.body.data.tasks.every((t) => t.userId === userA.user.id)).toBe(true);
    expect(JSON.stringify(prioritySortRes.body)).not.toContain('Rahul Secret');

    const statsSpoofRes = await userA.agent
      .get('/api/tasks/stats')
      .set('X-User-Id', userB.user.id);
    expect(statsSpoofRes.status).toBe(200);
    expect(statsSpoofRes.body.data.totalTasks).toBe(2);

    const deleteSpoofRes = await userA.agent
      .delete(`/api/tasks/${tasksB[0]._id}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .set('X-User-Id', userB.user.id);
    expect(deleteSpoofRes.status).toBe(404);
    expect(deleteSpoofRes.body).toEqual({ success: false, message: 'Task not found' });

    const intactTaskB = await Task.findById(tasksB[0]._id);
    expect(intactTaskB).not.toBeNull();
  });

  it('rejects unauthenticated requests and logged-out sessions across all task endpoints (Requirements 17, 18)', async () => {
    const { userA, tasksA } = await setupTwoUsersWithTasks();
    const taskId = tasksA[0]._id;

    // Unauthenticated requests
    expect((await request(app).get('/api/tasks')).status).toBe(401);
    expect((await request(app).get(`/api/tasks/${taskId}`)).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/tasks')
          .send({ title: 'No Auth', dueDate: '2027-03-10T10:00:00.000Z' })
      ).status
    ).toBe(401);
    expect(
      (await request(app).patch(`/api/tasks/${taskId}`).send({ title: 'No Auth' })).status
    ).toBe(401);
    expect((await request(app).delete(`/api/tasks/${taskId}`)).status).toBe(401);
    expect((await request(app).patch(`/api/tasks/${taskId}/complete`)).status).toBe(401);
    expect((await request(app).patch(`/api/tasks/${taskId}/reopen`)).status).toBe(401);

    // Log out User A
    const logoutRes = await userA.agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', userA.csrfToken);
    expect(logoutRes.status).toBe(200);

    // Logged-out session cannot access tasks
    expect((await userA.agent.get('/api/tasks')).status).toBe(401);
    expect((await userA.agent.get(`/api/tasks/${taskId}`)).status).toBe(401);
    expect(
      (
        await userA.agent
          .post('/api/tasks')
          .set('X-CSRF-Token', userA.csrfToken)
          .send({ title: 'After Logout', dueDate: '2027-03-10T10:00:00.000Z' })
      ).status
    ).toBe(401);
  });

  it('rejects missing or invalid CSRF tokens on all state-changing task endpoints (Requirements 19, 20)', async () => {
    const { userA, tasksA } = await setupTwoUsersWithTasks();
    const taskId = tasksA[0]._id;

    // Missing CSRF token
    expect(
      (
        await userA.agent
          .post('/api/tasks')
          .send({ title: 'No CSRF', dueDate: '2027-03-10T10:00:00.000Z' })
      ).status
    ).toBe(403);
    expect(
      (await userA.agent.patch(`/api/tasks/${taskId}`).send({ title: 'No CSRF' })).status
    ).toBe(403);
    expect((await userA.agent.delete(`/api/tasks/${taskId}`)).status).toBe(403);
    expect((await userA.agent.patch(`/api/tasks/${taskId}/complete`)).status).toBe(403);
    expect((await userA.agent.patch(`/api/tasks/${taskId}/reopen`)).status).toBe(403);

    // Invalid CSRF token
    expect(
      (
        await userA.agent
          .post('/api/tasks')
          .set('X-CSRF-Token', 'invalid-csrf-token')
          .send({ title: 'Bad CSRF', dueDate: '2027-03-10T10:00:00.000Z' })
      ).status
    ).toBe(403);
    expect(
      (
        await userA.agent
          .patch(`/api/tasks/${taskId}`)
          .set('X-CSRF-Token', 'invalid-csrf-token')
          .send({ title: 'Bad CSRF' })
      ).status
    ).toBe(403);
    expect(
      (
        await userA.agent
          .delete(`/api/tasks/${taskId}`)
          .set('X-CSRF-Token', 'invalid-csrf-token')
      ).status
    ).toBe(403);
    expect(
      (
        await userA.agent
          .patch(`/api/tasks/${taskId}/complete`)
          .set('X-CSRF-Token', 'invalid-csrf-token')
      ).status
    ).toBe(403);
    expect(
      (
        await userA.agent
          .patch(`/api/tasks/${taskId}/reopen`)
          .set('X-CSRF-Token', 'invalid-csrf-token')
      ).status
    ).toBe(403);
  });

  it('isolates 3 independent users across search, pagination, zero-task stats, profile updates, and password invalidation', async () => {
    const userA = await registerAndLogin({
      name: 'User Alpha',
      email: 'alpha@example.com',
    });
    const userB = await registerAndLogin({
      name: 'User Beta',
      email: 'beta@example.com',
    });
    const userC = await registerAndLogin({
      name: 'User Gamma',
      email: 'gamma@example.com',
    });

    await createTaskForSession(userA, {
      title: 'Complete internship project',
      description: 'Submit final TaskFlow workspace',
      priority: 'high',
      dueDate: '2027-04-01T10:00:00.000Z',
    });
    await createTaskForSession(userA, {
      title: 'Prepare presentation',
      priority: 'medium',
      dueDate: '2027-04-02T10:00:00.000Z',
    });

    await createTaskForSession(userB, {
      title: 'Attend meeting',
      description: 'Review internship project timeline',
      priority: 'medium',
      dueDate: '2027-04-03T10:00:00.000Z',
    });
    await createTaskForSession(userB, {
      title: 'Submit documentation',
      priority: 'low',
      dueDate: '2027-04-04T10:00:00.000Z',
    });

    // User C has zero tasks and receives zero statistics & empty pagination
    const listC = await userC.agent.get('/api/tasks');
    expect(listC.status).toBe(200);
    expect(listC.body.data.tasks).toEqual([]);
    expect(listC.body.data.pagination.totalTasks).toBe(0);

    const statsC = await userC.agent.get('/api/tasks/stats');
    expect(statsC.status).toBe(200);
    expect(statsC.body.data).toMatchObject({
      totalTasks: 0,
      pendingTasks: 0,
      completedTasks: 0,
      completionPercentage: 0,
    });

    // Searching "internship" returns User A's match for A and User B's match for B only
    const searchA = await userA.agent.get('/api/tasks?search=internship');
    expect(searchA.status).toBe(200);
    expect(searchA.body.data.pagination.totalTasks).toBe(1);
    expect(searchA.body.data.tasks[0].title).toBe('Complete internship project');

    const searchB = await userB.agent.get('/api/tasks?search=internship');
    expect(searchB.status).toBe(200);
    expect(searchB.body.data.pagination.totalTasks).toBe(1);
    expect(searchB.body.data.tasks[0].title).toBe('Attend meeting');

    // User A profile updates preserve task ownership and do not affect User B
    const profileUpd = await userA.agent
      .patch('/api/users/profile')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        name: 'Alpha Updated',
        email: 'alpha.updated@example.com',
        currentPassword: VALID_PASSWORD,
      });
    expect(profileUpd.status).toBe(200);
    expect(profileUpd.body.data.user.id).toBe(userA.user.id);

    const tasksAfterProfile = await userA.agent.get('/api/tasks');
    expect(tasksAfterProfile.body.data.pagination.totalTasks).toBe(2);

    const profileB = await userB.agent.get('/api/users/profile');
    expect(profileB.status).toBe(200);
    expect(profileB.body.data.user.email).toBe('beta@example.com');

    // Password change invalidates User A session while keeping User B active
    const newPassword = 'New!PrivacyPassword#2026';
    const pwRes = await userA.agent
      .patch('/api/users/change-password')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        currentPassword: VALID_PASSWORD,
        newPassword,
        confirmNewPassword: newPassword,
      });
    expect(pwRes.status).toBe(200);
    expect((await userA.agent.get('/api/tasks')).status).toBe(401);
    expect((await userB.agent.get('/api/tasks')).status).toBe(200);
  });
});
