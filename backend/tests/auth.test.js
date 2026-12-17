import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import User from '../src/models/User.js';
import { verifyPassword } from '../src/utils/password.js';
import {
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
  generateAuthToken,
} from '../src/utils/generateToken.js';

const TEST_JWT_SECRET = 'isolated-test-jwt-secret-at-least-32-characters-long-12345';
const VALID_PASSWORD = 'TaskFlow!SecurePassword#2026';

let mongoServer;

/**
 * Helper to fetch a fresh CSRF token using the provided Supertest agent.
 */
const fetchCsrfToken = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  expect(res.status).toBe(200);
  expect(res.body.data.csrfToken).toBeTruthy();
  return res.body.data.csrfToken;
};

/**
 * Helper to extract a named Set-Cookie header string from a Supertest response.
 */
const findSetCookie = (res, cookieName) => {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith(`${cookieName}=`));
};

/**
 * Helper to extract raw cookie value from a Set-Cookie header string.
 */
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

/**
 * Helper to register and log in a user via a Supertest agent, returning the agent,
 * user object, login response, and post-login CSRF token.
 */
const registerAndLoginUser = async ({
  name = 'Test User',
  email = 'user@example.com',
  password = VALID_PASSWORD,
} = {}) => {
  const agent = request.agent(app);

  const preRegisterCsrf = await fetchCsrfToken(agent);
  const registerRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', preRegisterCsrf)
    .send({
      name,
      email,
      password,
      confirmPassword: password,
    });
  expect(registerRes.status).toBe(201);

  const preLoginCsrf = await fetchCsrfToken(agent);
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', preLoginCsrf)
    .send({
      email,
      password,
    });
  expect(loginRes.status).toBe(200);

  const postLoginCsrf = await fetchCsrfToken(agent);

  return {
    agent,
    user: loginRes.body.data.user,
    loginRes,
    preLoginCsrf,
    postLoginCsrf,
  };
};

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_URL = 'http://localhost:5173';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await User.syncIndexes();
}, 60000);

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Authentication Integration Tests', () => {
  describe('Registration (POST /api/auth/register)', () => {
    it('registers a valid user, stores an Argon2id hash, and does not auto-login', async () => {
      const agent = request.agent(app);
      const csrfToken = await fetchCsrfToken(agent);

      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Aryan Test',
          email: 'Aryan.Test@Example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('User registered successfully');
      expect(res.body.data.user).toEqual({
        id: expect.any(String),
        name: 'Aryan Test',
        email: 'aryan.test@example.com',
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.tokenVersion).toBeUndefined();
      expect(findSetCookie(res, 'taskflow_token')).toBeUndefined();

      const dbUser = await User.findOne({ email: 'aryan.test@example.com' }).select(
        '+passwordHash'
      );
      expect(dbUser).not.toBeNull();
      expect(dbUser.passwordHash.startsWith('$argon2id$')).toBe(true);
      expect(dbUser.passwordHash).not.toBe(VALID_PASSWORD);
      expect(await verifyPassword(dbUser.passwordHash, VALID_PASSWORD)).toBe(true);
    });

    it('rejects duplicate email and case-insensitive duplicate email with 409', async () => {
      const agent = request.agent(app);
      const csrfToken1 = await fetchCsrfToken(agent);

      await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken1)
        .send({
          name: 'First User',
          email: 'duplicate@example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });

      const csrfToken2 = await fetchCsrfToken(agent);
      const dupRes = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken2)
        .send({
          name: 'Second User',
          email: 'DUPLICATE@Example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body).toEqual({
        success: false,
        message: 'Email already registered',
      });
    });

    it('rejects invalid email, missing name, short password, and mismatched passwords', async () => {
      const agent = request.agent(app);
      const csrfToken = await fetchCsrfToken(agent);

      const badEmail = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'User',
          email: 'invalid-email',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });
      expect(badEmail.status).toBe(422);

      const missingName = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          email: 'valid@example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });
      expect(missingName.status).toBe(422);

      const shortPassword = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Valid User',
          email: 'valid@example.com',
          password: 'TooShort123!',
          confirmPassword: 'TooShort123!',
        });
      expect(shortPassword.status).toBe(422);
      expect(JSON.stringify(shortPassword.body)).not.toContain('TooShort123!');

      const mismatch = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Valid User',
          email: 'valid@example.com',
          password: VALID_PASSWORD,
          confirmPassword: `${VALID_PASSWORD}diff`,
        });
      expect(mismatch.status).toBe(422);
      expect(mismatch.body.errors.some((e) => e.field === 'confirmPassword')).toBe(true);
    });

    it('rejects unauthorized fields such as role, isAdmin, tokenVersion, _id, userId, passwordHash', async () => {
      const agent = request.agent(app);
      const csrfToken = await fetchCsrfToken(agent);

      for (const extraField of [
        { role: 'admin' },
        { isAdmin: true },
        { tokenVersion: 99 },
        { _id: new mongoose.Types.ObjectId().toString() },
        { userId: new mongoose.Types.ObjectId().toString() },
        { passwordHash: 'forged_hash' },
      ]) {
        const res = await agent
          .post('/api/auth/register')
          .set('X-CSRF-Token', csrfToken)
          .send({
            name: 'Strict User',
            email: 'strict@example.com',
            password: VALID_PASSWORD,
            confirmPassword: VALID_PASSWORD,
            ...extraField,
          });
        expect(res.status).toBe(422);
      }
    });
  });

  describe('Login (POST /api/auth/login)', () => {
    it('logs in valid user, sets HTTP-only taskflow_token cookie, and omits JWT from JSON', async () => {
      const { loginRes, user } = await registerAndLoginUser({
        name: 'Login User',
        email: 'login@example.com',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body).toEqual({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            name: 'Login User',
            email: 'login@example.com',
          },
        },
      });
      expect(JSON.stringify(loginRes.body)).not.toContain(TEST_JWT_SECRET);
      expect(loginRes.body.data.token).toBeUndefined();
      expect(loginRes.body.data.user.passwordHash).toBeUndefined();
      expect(loginRes.body.data.user.tokenVersion).toBeUndefined();

      const authCookie = findSetCookie(loginRes, 'taskflow_token');
      expect(authCookie).toBeDefined();
      expect(authCookie).toContain('HttpOnly');
      expect(authCookie).toContain('SameSite=Lax');
      expect(authCookie).toContain('Path=/');
      expect(authCookie).not.toContain('Domain=');
    });

    it('returns identical 401 errors for incorrect password and unknown email', async () => {
      const agent = request.agent(app);
      const csrfReg = await fetchCsrfToken(agent);
      await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfReg)
        .send({
          name: 'Auth Test',
          email: 'known@example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });

      const csrfLogin1 = await fetchCsrfToken(agent);
      const wrongPassRes = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfLogin1)
        .send({
          email: 'known@example.com',
          password: 'WrongPassword123456!',
        });

      const csrfLogin2 = await fetchCsrfToken(agent);
      const unknownEmailRes = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfLogin2)
        .send({
          email: 'unknown@example.com',
          password: VALID_PASSWORD,
        });

      expect(wrongPassRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPassRes.body).toEqual({
        success: false,
        message: 'Invalid email or password',
      });
      expect(unknownEmailRes.body).toEqual(wrongPassRes.body);
    });
  });

  describe('Authentication Middleware & Current User (GET /api/auth/me)', () => {
    it('allows authenticated user to access /me with allowlisted safe fields only', async () => {
      const { agent, user } = await registerAndLoginUser({
        name: 'Me User',
        email: 'me@example.com',
      });

      const res = await agent.get('/api/auth/me');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Authenticated user retrieved successfully');
      expect(res.body.data.user).toEqual({
        id: user.id,
        name: 'Me User',
        email: 'me@example.com',
        createdAt: expect.any(String),
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.tokenVersion).toBeUndefined();
      expect(res.body.data.user.__v).toBeUndefined();
    });

    it('rejects unauthenticated requests, invalid JWTs, expired JWTs, invalidated tokenVersion, and deleted users', async () => {
      const unauthRes = await request(app).get('/api/auth/me');
      expect(unauthRes.status).toBe(401);

      const invalidJwtRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', 'taskflow_token=not.a.valid.jwt');
      expect(invalidJwtRes.status).toBe(401);

      const { user } = await registerAndLoginUser({
        name: 'Token Cases',
        email: 'tokencases@example.com',
      });

      const expiredJwt = jwt.sign(
        { sub: user.id, tokenVersion: 0 },
        TEST_JWT_SECRET,
        {
          algorithm: JWT_ALGORITHM,
          expiresIn: '-10s',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        }
      );
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `taskflow_token=${expiredJwt}`);
      expect(expiredRes.status).toBe(401);

      const staleVersionJwt = generateAuthToken({ userId: user.id, tokenVersion: 99 });
      const staleRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `taskflow_token=${staleVersionJwt}`);
      expect(staleRes.status).toBe(401);

      const validToken = generateAuthToken({ userId: user.id, tokenVersion: 0 });
      await User.findByIdAndDelete(user.id);
      const deletedUserRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `taskflow_token=${validToken}`);
      expect(deletedUserRes.status).toBe(401);
    });

    it('prevents client-supplied userId from overriding identity and isolates multiple users', async () => {
      const sessionA = await registerAndLoginUser({
        name: 'User Alpha',
        email: 'alpha@example.com',
      });
      const sessionB = await registerAndLoginUser({
        name: 'User Beta',
        email: 'beta@example.com',
      });

      const spoofRes = await sessionA.agent
        .get(`/api/auth/me?userId=${sessionB.user.id}`)
        .set('X-User-Id', sessionB.user.id);

      expect(spoofRes.status).toBe(200);
      expect(spoofRes.body.data.user.id).toBe(sessionA.user.id);
      expect(spoofRes.body.data.user.email).toBe('alpha@example.com');

      const betaRes = await sessionB.agent.get('/api/auth/me');
      expect(betaRes.status).toBe(200);
      expect(betaRes.body.data.user.id).toBe(sessionB.user.id);
      expect(betaRes.body.data.user.email).toBe('beta@example.com');
    });
  });

  describe('Logout & Session Invalidation (POST /api/auth/logout)', () => {
    it('increments tokenVersion, clears cookies, rejects replayed JWTs, and keeps other users logged in', async () => {
      const sessionA = await registerAndLoginUser({
        name: 'Logout Alpha',
        email: 'logout-alpha@example.com',
      });
      const sessionB = await registerAndLoginUser({
        name: 'Active Beta',
        email: 'active-beta@example.com',
      });

      const rawTokenA = extractCookieValue(
        findSetCookie(sessionA.loginRes, 'taskflow_token'),
        'taskflow_token'
      );
      expect(rawTokenA).toBeTruthy();

      const logoutRes = await sessionA.agent
        .post('/api/auth/logout')
        .set('X-CSRF-Token', sessionA.postLoginCsrf);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toEqual({
        success: true,
        message: 'Logout successful',
      });

      const clearedAuthCookie = findSetCookie(logoutRes, 'taskflow_token');
      expect(clearedAuthCookie).toContain('taskflow_token=;');

      const dbUserA = await User.findById(sessionA.user.id);
      expect(dbUserA.tokenVersion).toBe(1);

      // Replaying the previously valid JWT must be rejected
      const replayRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `taskflow_token=${rawTokenA}`);
      expect(replayRes.status).toBe(401);

      // User A's agent without valid cookie is also rejected
      const agentMeAfterLogout = await sessionA.agent.get('/api/auth/me');
      expect(agentMeAfterLogout.status).toBe(401);

      // User B remains authenticated
      const betaMe = await sessionB.agent.get('/api/auth/me');
      expect(betaMe.status).toBe(200);
      expect(betaMe.body.data.user.email).toBe('active-beta@example.com');
    });

    it('rejects unauthenticated logout even when supplied with valid pre-login CSRF state', async () => {
      const agent = request.agent(app);
      const validAnonCsrf = await fetchCsrfToken(agent);

      const res = await agent
        .post('/api/auth/logout')
        .set('X-CSRF-Token', validAnonCsrf);

      expect(res.status).toBe(401);
    });
  });

  describe('CSRF Protection', () => {
    it('rejects missing or invalid CSRF tokens with 403', async () => {
      const agent = request.agent(app);
      await fetchCsrfToken(agent);

      const missingHeader = await agent.post('/api/auth/register').send({
        name: 'No CSRF',
        email: 'nocsrf@example.com',
        password: VALID_PASSWORD,
        confirmPassword: VALID_PASSWORD,
      });
      expect(missingHeader.status).toBe(403);

      const invalidHeader = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', 'forged-csrf-token')
        .send({
          name: 'Bad CSRF',
          email: 'badcsrf@example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });
      expect(invalidHeader.status).toBe(403);
    });

    it('rotates CSRF state after login and rejects pre-login CSRF token on authenticated logout', async () => {
      const { agent, preLoginCsrf, postLoginCsrf } = await registerAndLoginUser({
        name: 'CSRF Rotate',
        email: 'rotate@example.com',
      });

      expect(postLoginCsrf).not.toBe(preLoginCsrf);

      // Old pre-login CSRF token must be rejected after login
      const staleCsrfLogout = await agent
        .post('/api/auth/logout')
        .set('X-CSRF-Token', preLoginCsrf);
      expect(staleCsrfLogout.status).toBe(403);

      // Refreshed post-login CSRF token succeeds
      const validLogout = await agent
        .post('/api/auth/logout')
        .set('X-CSRF-Token', postLoginCsrf);
      expect(validLogout.status).toBe(200);
    });

    it('rejects CSRF tokens taken from an unrelated session', async () => {
      const sessionA = await registerAndLoginUser({
        name: 'CSRF Alpha',
        email: 'csrf-a@example.com',
      });
      const sessionB = await registerAndLoginUser({
        name: 'CSRF Beta',
        email: 'csrf-b@example.com',
      });

      const crossSessionRes = await sessionB.agent
        .post('/api/auth/logout')
        .set('X-CSRF-Token', sessionA.postLoginCsrf);

      expect(crossSessionRes.status).toBe(403);
    });
  });

  describe('Login Rate Limiting', () => {
    it('enforces authLimiter after repeated failed login attempts with HTTP 429', async () => {
      const agent = request.agent(app);
      const regCsrf = await fetchCsrfToken(agent);
      await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', regCsrf)
        .send({
          name: 'Rate Limit User',
          email: 'ratelimit@example.com',
          password: VALID_PASSWORD,
          confirmPassword: VALID_PASSWORD,
        });

      const loginCsrf = await fetchCsrfToken(agent);
      let got429 = false;

      for (let i = 0; i < 12; i++) {
        const res = await agent
          .post('/api/auth/login')
          .set('X-CSRF-Token', loginCsrf)
          .send({
            email: 'ratelimit@example.com',
            password: 'IncorrectPassword!123',
          });

        if (res.status === 429) {
          got429 = true;
          expect(res.body.success).toBe(false);
          break;
        }
        expect(res.status).toBe(401);
      }

      expect(got429).toBe(true);
    });
  });
});
