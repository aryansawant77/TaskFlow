import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../src/services/authService.js';
import { createAuthSessionController } from '../src/services/authSessionController.js';
import { createApiClient } from '../src/services/api.js';
import { createCsrfManager } from '../src/services/csrfService.js';
import { sanitizeReturnPath } from '../src/utils/authUtils.js';
import { registerSchema, loginSchema } from '../src/validators/authSchemas.js';
import { ROUTES } from '../src/utils/constants.js';
import { CSRF_HEADER_NAME as HEADER_NAME } from '../src/utils/apiConstants.js';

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

test('registerUser normalizes name/email, preserves password, and maps 201 / 409 / 422', async () => {
  const receivedPayloads = [];
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-reg' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      const body = JSON.parse(config.data);
      receivedPayloads.push(body);

      if (body.email === 'existing@example.com') {
        throw makeErrorResponse({
          status: 409,
          config,
          data: { success: false, message: 'Email already registered' },
        });
      }

      if (body.email === 'invalid@example.com') {
        throw makeErrorResponse({
          status: 422,
          config,
          data: {
            success: false,
            message: 'Validation failed',
            errors: [{ field: 'password', message: 'Password must be at least 15 characters long' }],
          },
        });
      }

      return makeResponse(config, 201, {
        success: true,
        message: 'User registered successfully',
        data: { user: { id: 'u1', name: body.name, email: body.email } },
      });
    },
  });

  // Zod validation passes with untrimmed password spaces
  const valid = registerSchema.safeParse({
    name: '  Rahul Sharma  ',
    email: '  RAHUL@Example.com ',
    password: '  StrongPassword15+  ',
    confirmPassword: '  StrongPassword15+  ',
  });
  assert.equal(valid.success, true);

  const ok = await registerUser(
    {
      name: '  Rahul Sharma  ',
      email: '  RAHUL@Example.com ',
      password: '  StrongPassword15+  ',
      confirmPassword: '  StrongPassword15+  ',
    },
    { client }
  );
  assert.equal(ok.user.name, 'Rahul Sharma');
  assert.equal(ok.user.email, 'rahul@example.com');
  assert.equal(receivedPayloads[0].password, '  StrongPassword15+  ');

  await assert.rejects(
    () =>
      registerUser(
        {
          name: 'Rahul',
          email: 'existing@example.com',
          password: 'ValidPassword12345',
          confirmPassword: 'ValidPassword12345',
        },
        { client }
      ),
    (err) => err.status === 409 && err.message === 'Email already registered'
  );

  await assert.rejects(
    () =>
      registerUser(
        {
          name: 'Rahul',
          email: 'invalid@example.com',
          password: 'ValidPassword12345',
          confirmPassword: 'ValidPassword12345',
        },
        { client }
      ),
    (err) =>
      err.status === 422 &&
      err.fieldErrors.password === 'Password must be at least 15 characters long'
  );
});

test('loginUser handles success, 401 invalid credentials (no session-expiry callback), and 429 rate limit', async () => {
  let unauthorizedCallbackCount = 0;
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-login' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    onUnauthorized: () => {
      unauthorizedCallbackCount += 1;
    },
    adapter: async (config) => {
      const body = JSON.parse(config.data);
      if (body.password === 'wrong-password') {
        throw makeErrorResponse({
          status: 401,
          config,
          data: { success: false, message: 'Invalid email or password' },
        });
      }
      if (body.email === 'locked@example.com') {
        throw makeErrorResponse({
          status: 429,
          config,
          data: { success: false, message: 'Too many login attempts' },
        });
      }
      return makeResponse(config, 200, {
        success: true,
        message: 'Login successful',
        data: { user: { id: 'u-rahul', name: 'Rahul Sharma', email: body.email } },
      });
    },
  });

  const parsedLogin = loginSchema.safeParse({
    email: ' RAHUL@Example.com ',
    password: 'StrongPassword15+',
  });
  assert.equal(parsedLogin.success, true);

  const ok = await loginUser(
    { email: ' RAHUL@Example.com ', password: 'StrongPassword15+' },
    { client }
  );
  assert.equal(ok.user.id, 'u-rahul');

  await assert.rejects(
    () => loginUser({ email: 'rahul@example.com', password: 'wrong-password' }, { client }),
    (err) => err.status === 401
  );
  assert.equal(unauthorizedCallbackCount, 0);

  await assert.rejects(
    () => loginUser({ email: 'locked@example.com', password: 'StrongPassword15+' }, { client }),
    (err) => err.status === 429
  );
});

test('authSessionController restores session once under StrictMode and ignores unauthenticated 401', async () => {
  let meCalls = 0;
  let cacheCleared = 0;
  let csrfReset = 0;

  const controller = createAuthSessionController({
    authApi: {
      getCurrentUser: async () => {
        meCalls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return {
          id: 'u1',
          name: 'Rahul Sharma',
          email: 'rahul@example.com',
          createdAt: '2026-12-10T08:00:00.000Z',
        };
      },
    },
    csrf: {
      ensureCsrfToken: async () => 't1',
      preparePostLoginCsrf: async () => 't2',
      resetAuthSessionState: () => {
        csrfReset += 1;
      },
    },
    clearCache: async () => {
      cacheCleared += 1;
    },
  });

  // StrictMode double effect simulation shares single in-flight request
  const [uA, uB] = await Promise.all([
    controller.restoreSession(),
    controller.restoreSession(),
  ]);
  assert.equal(meCalls, 1);
  assert.equal(uA.name, 'Rahul Sharma');
  assert.equal(uB.name, 'Rahul Sharma');
  assert.equal(controller.getState().isInitializing, false);
  assert.equal(controller.getState().sessionError, null);

  // Unauthenticated 401 clears cache & CSRF without setting sessionError
  const unauthController = createAuthSessionController({
    authApi: {
      getCurrentUser: async () => {
        throw makeErrorResponse({
          status: 401,
          config: {},
          data: { success: false, message: 'Authentication required' },
        });
      },
    },
    csrf: {
      ensureCsrfToken: async () => null,
      preparePostLoginCsrf: async () => null,
      resetAuthSessionState: () => {
        csrfReset += 1;
      },
    },
    clearCache: async () => {
      cacheCleared += 1;
    },
  });

  await unauthController.restoreSession();
  assert.equal(unauthController.getState().user, null);
  assert.equal(unauthController.getState().sessionError, null);
  assert.equal(unauthController.getState().isInitializing, false);
  assert.equal(csrfReset, 1);
  assert.equal(cacheCleared, 1);
});

test('authSessionController handles network errors on restore without false credential error', async () => {
  let cleared = 0;
  const controller = createAuthSessionController({
    authApi: {
      getCurrentUser: async () => {
        throw new AxiosError('Network Error', 'ERR_NETWORK');
      },
    },
    csrf: {
      ensureCsrfToken: async () => null,
      preparePostLoginCsrf: async () => null,
      resetAuthSessionState: () => {},
    },
    clearCache: async () => {
      cleared += 1;
    },
  });

  await controller.restoreSession();
  assert.equal(controller.getState().user, null);
  assert.match(controller.getState().sessionError, /Unable to reach the server/);
  assert.equal(cleared, 1);
});

test('authSessionController prevents duplicate login submissions, rotates CSRF, and separates CSRF failure from login retry', async () => {
  let loginCalls = 0;
  let csrfPrepares = 0;
  let cacheCleared = 0;

  const controller = createAuthSessionController({
    authApi: {
      loginUser: async (payload) => {
        loginCalls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return {
          user: { id: 'u2', name: 'Priya Nair', email: payload.email },
          message: 'Login successful',
        };
      },
      getCurrentUser: async () => ({
        id: 'u2',
        name: 'Priya Nair',
        email: 'priya@example.com',
        createdAt: '2026-12-12T10:00:00.000Z',
      }),
    },
    csrf: {
      ensureCsrfToken: async () => 't',
      preparePostLoginCsrf: async () => {
        csrfPrepares += 1;
        throw new Error('Temporary CSRF prefetch hiccup');
      },
      resetAuthSessionState: () => {},
    },
    clearCache: async () => {
      cacheCleared += 1;
    },
  });

  const [first, duplicate] = await Promise.all([
    controller.login({ email: 'priya@example.com', password: 'ValidPassword12345' }),
    controller.login({ email: 'priya@example.com', password: 'ValidPassword12345' }),
  ]);

  assert.equal(loginCalls, 1);
  assert.equal(csrfPrepares, 1);
  assert.equal(cacheCleared, 1);
  assert.equal(first.user.name, 'Priya Nair');
  assert.equal(duplicate, null);
  assert.equal(controller.getState().user.createdAt, '2026-12-12T10:00:00.000Z');
});

test('authSessionController prevents stale restoreSession from overwriting newer login or logout', async () => {
  let resolveSlowMe;
  const controller = createAuthSessionController({
    authApi: {
      getCurrentUser: () =>
        new Promise((resolve) => {
          resolveSlowMe = resolve;
        }),
      logoutUser: async () => ({ success: true }),
    },
    csrf: {
      ensureCsrfToken: async () => null,
      preparePostLoginCsrf: async () => null,
      resetAuthSessionState: () => {},
    },
    clearCache: async () => {},
  });

  const restorePromise = controller.restoreSession();
  await controller.logout();
  resolveSlowMe({ id: 'stale-user', name: 'Stale User', email: 'stale@example.com' });
  await restorePromise;

  assert.equal(controller.getState().user, null);
});

test('account switching, logout cleanup, network logout failure, and expired session cleanup work cleanly', async () => {
  let cacheClears = 0;
  let csrfResets = 0;
  let expiryToastCount = 0;
  let logoutShouldFailNetwork = false;

  const controller = createAuthSessionController({
    authApi: {
      loginUser: async (p) => ({
        user: { id: p.email === 'a@example.com' ? 'uA' : 'uB', name: p.email, email: p.email },
        message: 'Login successful',
      }),
      getCurrentUser: async () => null,
      logoutUser: async () => {
        if (logoutShouldFailNetwork) {
          throw new AxiosError('Network Error', 'ERR_NETWORK');
        }
        return { success: true };
      },
    },
    csrf: {
      ensureCsrfToken: async () => 't',
      preparePostLoginCsrf: async () => 't-post',
      resetAuthSessionState: () => {
        csrfResets += 1;
      },
    },
    clearCache: async () => {
      cacheClears += 1;
    },
    onSessionExpiredNotice: () => {
      expiryToastCount += 1;
    },
  });

  // Login User A -> epoch 1
  await controller.login({ email: 'a@example.com', password: 'ValidPassword12345' });
  const epochA = controller.getState().sessionEpoch;
  assert.equal(controller.getState().user.id, 'uA');

  // Switch to User B -> epoch increments & cache clears
  await controller.login({ email: 'b@example.com', password: 'ValidPassword12345' });
  assert.equal(controller.getState().user.id, 'uB');
  assert.equal(controller.getState().sessionEpoch > epochA, true);

  // Network failure on logout surfaces logoutError without lying about success
  logoutShouldFailNetwork = true;
  const failedLogout = await controller.logout();
  assert.equal(failedLogout.success, false);
  assert.ok(controller.getState().logoutError);

  // Successful logout clears user, resets CSRF & cache, bumps epoch
  logoutShouldFailNetwork = false;
  const epochBeforeLogout = controller.getState().sessionEpoch;
  const okLogout = await controller.logout();
  assert.equal(okLogout.success, true);
  assert.equal(controller.getState().user, null);
  assert.equal(controller.getState().logoutError, null);
  assert.equal(controller.getState().sessionEpoch, epochBeforeLogout + 1);
  assert.ok(cacheClears >= 3);
  assert.ok(csrfResets >= 1);

  // Session expiration on protected request fires once while logged in, ignored when logged out
  await controller.login({ email: 'a@example.com', password: 'ValidPassword12345' });
  const expiredHandled = await controller.handleSessionExpired();
  const duplicateExpired = await controller.handleSessionExpired();
  assert.equal(expiredHandled, true);
  assert.equal(duplicateExpired, false);
  assert.equal(expiryToastCount, 1);
  assert.equal(controller.getState().user, null);
});

test('protected endpoint 401 invokes onUnauthorized while /auth/me and /auth/logout attach credentials & CSRF appropriately', async () => {
  let expiredCalls = 0;
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-session-token' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    onUnauthorized: () => {
      expiredCalls += 1;
    },
    adapter: async (config) => {
      if (config.url === '/tasks') {
        throw makeErrorResponse({
          status: 401,
          config,
          data: { success: false, message: 'Session expired' },
        });
      }
      if (config.url === '/auth/logout') {
        assert.equal(config.headers.get(HEADER_NAME) || config.headers[HEADER_NAME], 'csrf-session-token');
        return makeResponse(config, 200, { success: true, message: 'Logout successful' });
      }
      if (config.url === '/auth/me') {
        return makeResponse(config, 200, {
          success: true,
          data: { user: { id: 'u1', name: 'Test User', email: 'test@example.com' } },
        });
      }
      return makeResponse(config, 200, { success: true });
    },
  });

  const me = await getCurrentUser({ client });
  assert.equal(me.id, 'u1');

  await assert.rejects(() => client.get('/tasks'), (err) => err.status === 401);
  assert.equal(expiredCalls, 1);

  const out = await logoutUser({ client });
  assert.equal(out.success, true);
});

test('sanitizeReturnPath allows safe internal destinations and blocks open redirects or auth routes', () => {
  assert.equal(
    sanitizeReturnPath({ pathname: '/tasks', search: '?status=pending' }),
    '/tasks?status=pending'
  );
  assert.equal(sanitizeReturnPath('https://evil.example.com'), ROUTES.DASHBOARD);
  assert.equal(sanitizeReturnPath('//evil.example.com'), ROUTES.DASHBOARD);
  assert.equal(sanitizeReturnPath('/\\evil.example.com'), ROUTES.DASHBOARD);
  assert.equal(sanitizeReturnPath('/login'), ROUTES.DASHBOARD);
  assert.equal(sanitizeReturnPath('/register?next=/tasks'), ROUTES.DASHBOARD);
  assert.equal(sanitizeReturnPath(null), ROUTES.DASHBOARD);
});

test('multi-tab revalidateActiveSession clears expired tab or switches account cleanly', async () => {
  let activeServerUser = { id: 'uA', name: 'User A', email: 'a@example.com' };
  let switchedNotices = 0;
  let expiredNotices = 0;
  let broadcasts = 0;
  const { createAppQueryClient, clearApplicationQueryCache } = await import('../src/services/queryClient.js');
  const qc = createAppQueryClient();

  const controller = createAuthSessionController({
    authApi: {
      loginUser: async () => ({ user: activeServerUser }),
      getCurrentUser: async () => {
        if (!activeServerUser) {
          throw makeErrorResponse({
            status: 401,
            config: {},
            data: { success: false, message: 'Session invalidated' },
          });
        }
        return activeServerUser;
      },
      logoutUser: async () => ({ success: true }),
    },
    csrf: {
      ensureCsrfToken: async () => 't-new',
      preparePostLoginCsrf: async () => 't-post',
      resetAuthSessionState: () => {},
    },
    clearCache: () => clearApplicationQueryCache(qc),
    onSessionExpiredNotice: () => {
      expiredNotices += 1;
    },
    onAccountSwitchedNotice: () => {
      switchedNotices += 1;
    },
    onBroadcastSessionChange: () => {
      broadcasts += 1;
    },
  });

  await controller.login({ email: 'a@example.com', password: 'ValidPassword15+' });
  assert.equal(broadcasts, 1);
  qc.setQueryData(['tasks', 'uA', 'list'], { tasks: [{ _id: '1' }] });

  // Simulate another tab switching to User B
  activeServerUser = { id: 'uB', name: 'User B', email: 'b@example.com' };
  const epochBeforeSwitch = controller.getState().sessionEpoch;
  await controller.revalidateActiveSession();
  assert.equal(controller.getState().user.id, 'uB');
  assert.equal(controller.getState().sessionEpoch, epochBeforeSwitch + 1);
  assert.equal(qc.getQueryData(['tasks', 'uA', 'list']), undefined);
  assert.equal(switchedNotices, 1);

  // Simulate another tab logging out -> next revalidation returns 401 and clears user
  activeServerUser = null;
  await controller.revalidateActiveSession();
  assert.equal(controller.getState().user, null);
  assert.equal(expiredNotices, 1);
});
