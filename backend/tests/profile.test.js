import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Task from '../src/models/Task.js';
import { verifyPassword } from '../src/utils/password.js';

const TEST_JWT_SECRET = 'isolated-profile-test-jwt-secret-minimum-32-chars-54321';
const INITIAL_PASSWORD = 'Initial!TaskFlowPassword#2026';
const NEW_PASSWORD = 'Updated!TaskFlowPassword#2027';

let mongoServer;

const fetchCsrfToken = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  expect(res.status).toBe(200);
  return res.body.data.csrfToken;
};

const findSetCookie = (res, cookieName) => {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith(`${cookieName}=`));
};

const extractCookieValue = (setCookieHeader, cookieName) => {
  if (!setCookieHeader) return null;
  const prefix = `${cookieName}=`;
  const start = setCookieHeader.indexOf(prefix);
  if (start === -1) return null;
  const end = setCookieHeader.indexOf(';', start);
  return end === -1
    ? setCookieHeader.slice(start + prefix.length)
    : setCookieHeader.slice(start + prefix.length, end);
};

const registerAndLogin = async ({
  name = 'Aryan Sawant',
  email = 'aryan.test@example.com',
  password = INITIAL_PASSWORD,
} = {}) => {
  const agent = request.agent(app);

  const regCsrf = await fetchCsrfToken(agent);
  const regRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', regCsrf)
    .send({
      name,
      email,
      password,
      confirmPassword: password,
    });
  expect(regRes.status).toBe(201);

  const loginCsrf = await fetchCsrfToken(agent);
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', loginCsrf)
    .send({
      email,
      password,
    });
  expect(loginRes.status).toBe(200);

  const csrfToken = await fetchCsrfToken(agent);
  return {
    agent,
    csrfToken,
    loginRes,
    user: loginRes.body.data.user,
  };
};

const loginExistingUser = async ({ email, password }) => {
  const agent = request.agent(app);
  const loginCsrf = await fetchCsrfToken(agent);
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', loginCsrf)
    .send({ email, password });
  const csrfToken = loginRes.status === 200 ? await fetchCsrfToken(agent) : null;
  return { agent, loginRes, csrfToken };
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

describe('Profile Management & Change Password APIs (profile.test.js)', () => {
  describe('GET /api/users/profile', () => {
    it('retrieves authenticated user profile with safe allowlisted fields only', async () => {
      const { agent, user } = await registerAndLogin({
        name: 'Aryan Sawant',
        email: 'aryan.test@example.com',
      });

      const res = await agent.get('/api/users/profile');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Profile retrieved successfully');
      expect(res.body.data.user).toEqual({
        id: user.id,
        name: 'Aryan Sawant',
        email: 'aryan.test@example.com',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.tokenVersion).toBeUndefined();
      expect(res.body.data.user.__v).toBeUndefined();
    });

    it('rejects unauthenticated profile requests with 401', async () => {
      const res = await request(app).get('/api/users/profile');
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /api/users/profile', () => {
    it('updates name without requiring password and preserves email', async () => {
      const { agent, csrfToken, user } = await registerAndLogin({
        name: 'Aryan Sawant',
        email: 'aryan.test@example.com',
      });

      const res = await agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', csrfToken)
        .send({ name: '  Aryan S. Sawant  ' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Profile updated successfully');
      expect(res.body.data.user.id).toBe(user.id);
      expect(res.body.data.user.name).toBe('Aryan S. Sawant');
      expect(res.body.data.user.email).toBe('aryan.test@example.com');
    });

    it('updates email with valid currentPassword, normalizes email, and preserves existing task ownership', async () => {
      const { agent, csrfToken, user } = await registerAndLogin({
        name: 'Aryan Sawant',
        email: 'aryan.test@example.com',
      });

      const createTaskRes = await agent
        .post('/api/tasks')
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Owned Before Email Update',
          dueDate: '2027-05-01T10:00:00.000Z',
        });
      expect(createTaskRes.status).toBe(201);
      const taskId = createTaskRes.body.data.task._id;

      const emailUpdateRes = await agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', csrfToken)
        .send({
          email: '  Aryan.Updated@Example.COM  ',
          currentPassword: INITIAL_PASSWORD,
        });

      expect(emailUpdateRes.status).toBe(200);
      expect(emailUpdateRes.body.data.user.name).toBe('Aryan Sawant');
      expect(emailUpdateRes.body.data.user.email).toBe('aryan.updated@example.com');

      // Update both name and email together (and confirm unchanged normalized email succeeds without duplicate conflict)
      const bothRes = await agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Aryan Updated Name',
          email: 'ARYAN.UPDATED@example.com',
        });
      expect(bothRes.status).toBe(200);
      expect(bothRes.body.data.user.name).toBe('Aryan Updated Name');
      expect(bothRes.body.data.user.email).toBe('aryan.updated@example.com');

      // Task ownership remains tied to original user ID
      const taskRes = await agent.get(`/api/tasks/${taskId}`);
      expect(taskRes.status).toBe(200);
      expect(taskRes.body.data.task.userId).toBe(user.id);
    });

    it('rejects duplicate email (409), missing/incorrect password for email change, and invalid or empty inputs', async () => {
      const userA = await registerAndLogin({
        name: 'Aryan',
        email: 'aryan@example.com',
      });
      await registerAndLogin({
        name: 'Rahul',
        email: 'rahul@example.com',
      });

      // Duplicate email
      const dupRes = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          email: 'RAHUL@Example.com',
          currentPassword: INITIAL_PASSWORD,
        });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body).toEqual({
        success: false,
        message: 'Email already registered',
      });

      // Missing currentPassword when changing email
      const missingPwRes = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({ email: 'aryan.new@example.com' });
      expect(missingPwRes.status).toBe(422);

      // Incorrect currentPassword when changing email
      const wrongPwRes = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          email: 'aryan.new@example.com',
          currentPassword: 'WrongCurrentPassword!123',
        });
      expect(wrongPwRes.status).toBe(400);
      expect(wrongPwRes.body).toEqual({
        success: false,
        message: 'Current password is incorrect',
      });

      // Invalid email
      const badEmail = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          email: 'not-an-email',
          currentPassword: INITIAL_PASSWORD,
        });
      expect(badEmail.status).toBe(422);

      // Empty name
      const emptyName = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({ name: '   ' });
      expect(emptyName.status).toBe(422);

      // Empty update object
      const emptyObj = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({});
      expect(emptyObj.status).toBe(422);
    });

    it('rejects unauthorized fields in profile updates with 422', async () => {
      const { agent, csrfToken } = await registerAndLogin();

      for (const extraField of [
        { _id: new mongoose.Types.ObjectId().toString() },
        { userId: new mongoose.Types.ObjectId().toString() },
        { role: 'admin' },
        { isAdmin: true },
        { password: 'SomePassword12345!' },
        { passwordHash: 'forged_hash' },
        { tokenVersion: 99 },
        { createdAt: new Date().toISOString() },
        { updatedAt: new Date().toISOString() },
        { __v: 2 },
      ]) {
        const res = await agent
          .patch('/api/users/profile')
          .set('X-CSRF-Token', csrfToken)
          .send({
            name: 'Valid Name',
            ...extraField,
          });
        expect(res.status).toBe(422);
      }
    });
  });

  describe('PATCH /api/users/change-password', () => {
    it('changes password, hashes with Argon2id, increments tokenVersion, clears cookies, invalidates all sessions, and keeps other users active', async () => {
      const userA = await registerAndLogin({
        name: 'Aryan',
        email: 'pw-aryan@example.com',
      });
      const userASecondDevice = await loginExistingUser({
        email: 'pw-aryan@example.com',
        password: INITIAL_PASSWORD,
      });
      const userB = await registerAndLogin({
        name: 'Rahul',
        email: 'pw-rahul@example.com',
      });

      // Create an existing task for User A before changing password
      const taskRes = await userA.agent
        .post('/api/tasks')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          title: 'Task Before Password Change',
          dueDate: '2027-05-01T10:00:00.000Z',
        });
      expect(taskRes.status).toBe(201);
      const taskId = taskRes.body.data.task._id;

      const rawTokenBefore = extractCookieValue(
        findSetCookie(userA.loginRes, 'taskflow_token'),
        'taskflow_token'
      );

      const changeRes = await userA.agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          currentPassword: INITIAL_PASSWORD,
          newPassword: NEW_PASSWORD,
          confirmNewPassword: NEW_PASSWORD,
        });

      expect(changeRes.status).toBe(200);
      expect(changeRes.body).toEqual({
        success: true,
        message: 'Password changed successfully. Please log in again.',
      });
      expect(JSON.stringify(changeRes.body)).not.toContain(NEW_PASSWORD);
      expect(JSON.stringify(changeRes.body)).not.toContain(TEST_JWT_SECRET);

      // Cookies cleared
      const clearedCookie = findSetCookie(changeRes, 'taskflow_token');
      expect(clearedCookie).toContain('taskflow_token=;');

      // Stored as Argon2id hash and tokenVersion incremented
      const dbUserA = await User.findById(userA.user.id).select('+passwordHash tokenVersion');
      expect(dbUserA.passwordHash.startsWith('$argon2id$')).toBe(true);
      expect(await verifyPassword(dbUserA.passwordHash, NEW_PASSWORD)).toBe(true);
      expect(dbUserA.tokenVersion).toBe(1);

      // Previous JWT cannot be reused
      const replayRes = await request(app)
        .get('/api/users/profile')
        .set('Cookie', `taskflow_token=${rawTokenBefore}`);
      expect(replayRes.status).toBe(401);

      // Second device session for User A is also invalidated
      expect((await userASecondDevice.agent.get('/api/users/profile')).status).toBe(401);

      // Other user B remains authenticated
      expect((await userB.agent.get('/api/users/profile')).status).toBe(200);

      // Old password no longer works
      const oldLogin = await loginExistingUser({
        email: 'pw-aryan@example.com',
        password: INITIAL_PASSWORD,
      });
      expect(oldLogin.loginRes.status).toBe(401);

      // New password logs in successfully and preserves access to existing tasks
      const newLogin = await loginExistingUser({
        email: 'pw-aryan@example.com',
        password: NEW_PASSWORD,
      });
      expect(newLogin.loginRes.status).toBe(200);

      const tasksAfterRes = await newLogin.agent.get(`/api/tasks/${taskId}`);
      expect(tasksAfterRes.status).toBe(200);
      expect(tasksAfterRes.body.data.task.title).toBe('Task Before Password Change');
    });

    it('rejects incorrect current password, weak password, mismatched confirmation, and password reuse', async () => {
      const { agent, csrfToken } = await registerAndLogin({
        name: 'Guard User',
        email: 'pw-guard@example.com',
      });

      const wrongCurrent = await agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          currentPassword: 'WrongCurrentPassword!123',
          newPassword: NEW_PASSWORD,
          confirmNewPassword: NEW_PASSWORD,
        });
      expect(wrongCurrent.status).toBe(400);
      expect(wrongCurrent.body).toEqual({
        success: false,
        message: 'Current password is incorrect',
      });

      const weakNew = await agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          currentPassword: INITIAL_PASSWORD,
          newPassword: 'short',
          confirmNewPassword: 'short',
        });
      expect(weakNew.status).toBe(422);

      const mismatch = await agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          currentPassword: INITIAL_PASSWORD,
          newPassword: NEW_PASSWORD,
          confirmNewPassword: `${NEW_PASSWORD}mismatch`,
        });
      expect(mismatch.status).toBe(422);

      const reuse = await agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          currentPassword: INITIAL_PASSWORD,
          newPassword: INITIAL_PASSWORD,
          confirmNewPassword: INITIAL_PASSWORD,
        });
      expect(reuse.status).toBe(422);
      expect(JSON.stringify(reuse.body)).not.toContain(INITIAL_PASSWORD);
    });
  });

  describe('Profile Privacy, Identity Isolation & CSRF Protection', () => {
    it('prevents cross-user profile/password modification, blocks identity spoofing, and enforces CSRF and auth', async () => {
      const userA = await registerAndLogin({ name: 'User A', email: 'priv-a@example.com' });
      const userB = await registerAndLogin({ name: 'User B', email: 'priv-b@example.com' });

      // No user enumeration / other-user lookup endpoints exist
      expect((await userA.agent.get('/api/users')).status).toBe(404);
      expect((await userA.agent.get(`/api/users/${userB.user.id}`)).status).toBe(404);

      // Client-supplied userId cannot override authenticated identity
      const spoofGet = await userA.agent
        .get(`/api/users/profile?userId=${userB.user.id}`)
        .set('X-User-Id', userB.user.id);
      expect(spoofGet.status).toBe(200);
      expect(spoofGet.body.data.user.id).toBe(userA.user.id);
      expect(spoofGet.body.data.user.email).toBe('priv-a@example.com');

      // User A cannot target User B via profile or change-password payloads
      const crossProfile = await userA.agent
        .patch('/api/users/profile')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({ name: 'Hijack', userId: userB.user.id });
      expect(crossProfile.status).toBe(422);

      const crossPassword = await userA.agent
        .patch('/api/users/change-password')
        .set('X-CSRF-Token', userA.csrfToken)
        .send({
          userId: userB.user.id,
          currentPassword: INITIAL_PASSWORD,
          newPassword: NEW_PASSWORD,
          confirmNewPassword: NEW_PASSWORD,
        });
      expect(crossPassword.status).toBe(422);

      const dbUserB = await User.findById(userB.user.id);
      expect(dbUserB.name).toBe('User B');
      expect(dbUserB.email).toBe('priv-b@example.com');

      // Missing & invalid CSRF tokens rejected with 403
      expect(
        (await userA.agent.patch('/api/users/profile').send({ name: 'No CSRF' })).status
      ).toBe(403);
      expect(
        (
          await userA.agent
            .patch('/api/users/profile')
            .set('X-CSRF-Token', 'invalid-csrf-token')
            .send({ name: 'Bad CSRF' })
        ).status
      ).toBe(403);
      expect(
        (
          await userA.agent.patch('/api/users/change-password').send({
            currentPassword: INITIAL_PASSWORD,
            newPassword: NEW_PASSWORD,
            confirmNewPassword: NEW_PASSWORD,
          })
        ).status
      ).toBe(403);
      expect(
        (
          await userA.agent
            .patch('/api/users/change-password')
            .set('X-CSRF-Token', 'invalid-csrf-token')
            .send({
              currentPassword: INITIAL_PASSWORD,
              newPassword: NEW_PASSWORD,
              confirmNewPassword: NEW_PASSWORD,
            })
        ).status
      ).toBe(403);

      // Unauthenticated updates rejected with 401
      expect(
        (await request(app).patch('/api/users/profile').send({ name: 'No Auth' })).status
      ).toBe(401);
      expect(
        (
          await request(app).patch('/api/users/change-password').send({
            currentPassword: INITIAL_PASSWORD,
            newPassword: NEW_PASSWORD,
            confirmNewPassword: NEW_PASSWORD,
          })
        ).status
      ).toBe(401);
    });
  });

  describe('Password Verification Rate Limiting', () => {
    it('blocks repeated failed password verification attempts with HTTP 429', async () => {
      const { agent, csrfToken } = await registerAndLogin({
        name: 'Rate User',
        email: 'pw-rate@example.com',
      });

      let got429 = false;
      for (let i = 0; i < 12; i++) {
        const res = await agent
          .patch('/api/users/change-password')
          .set('X-CSRF-Token', csrfToken)
          .send({
            currentPassword: 'WrongCurrentPassword!123',
            newPassword: NEW_PASSWORD,
            confirmNewPassword: NEW_PASSWORD,
          });

        if (res.status === 429) {
          got429 = true;
          expect(res.body.success).toBe(false);
          break;
        }
        expect(res.status).toBe(400);
      }

      expect(got429).toBe(true);
    });
  });
});
