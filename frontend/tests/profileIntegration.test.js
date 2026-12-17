import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import {
  changePassword,
  getProfile,
  sanitizeChangePasswordPayload,
  sanitizeUpdateProfilePayload,
  updateProfile,
} from '../src/services/profileService.js';
import { createApiClient } from '../src/services/api.js';
import { createCsrfManager } from '../src/services/csrfService.js';
import { createAuthSessionController } from '../src/services/authSessionController.js';
import { profileQueryKeys } from '../src/utils/profileQueryKeys.js';
import {
  buildProfileUpdatePayload,
  changePasswordSchema,
  createUpdateProfileSchema,
} from '../src/validators/profileSchemas.js';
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

test('profileService retrieves safe profile fields from GET /users/profile', async () => {
  const csrfManager = createCsrfManager({ fetchToken: async () => 't' });
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      assert.equal(config.url, '/users/profile');
      assert.equal(config.method.toUpperCase(), 'GET');
      return makeResponse(config, 200, {
        success: true,
        message: 'Profile retrieved successfully',
        data: {
          user: {
            id: 'u-1',
            name: 'Rahul Sharma',
            email: 'rahul@example.com',
            createdAt: '2026-12-01T10:00:00.000Z',
            updatedAt: '2026-12-10T12:00:00.000Z',
          },
        },
      });
    },
  });

  const res = await getProfile({ client });
  assert.equal(res.user.id, 'u-1');
  assert.equal(res.user.name, 'Rahul Sharma');
  assert.equal('passwordHash' in res.user, false);
});

test('profileService sanitizes update payloads and strips unauthorized fields', () => {
  const nameOnly = sanitizeUpdateProfilePayload({
    name: '  Priya Nair  ',
    userId: 'spoofed',
    role: 'admin',
    tokenVersion: 99,
  });
  assert.deepEqual(nameOnly, { name: 'Priya Nair' });

  const emailUpdate = sanitizeUpdateProfilePayload({
    email: '  NEW@Example.com ',
    currentPassword: '  PasswordWithSpaces15+  ',
    isAdmin: true,
  });
  assert.deepEqual(emailUpdate, {
    email: 'new@example.com',
    currentPassword: '  PasswordWithSpaces15+  ',
  });

  assert.throws(() => sanitizeUpdateProfilePayload({ userId: 'x' }), /At least one/);
});

test('profileService handles name, email, combined updates, and 400 / 409 / 422 / 429 errors', async () => {
  const requests = [];
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-profile' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      const body = JSON.parse(config.data);
      requests.push({ url: config.url, body });

      if (body.email === 'taken@example.com') {
        throw makeErrorResponse({
          status: 409,
          config,
          data: { success: false, message: 'Email already registered' },
        });
      }
      if (body.currentPassword === 'wrong-pass') {
        throw makeErrorResponse({
          status: 400,
          config,
          data: { success: false, message: 'Current password is incorrect' },
        });
      }
      if (body.name === 'X') {
        throw makeErrorResponse({
          status: 422,
          config,
          data: {
            success: false,
            message: 'Validation failed',
            errors: [{ field: 'name', message: 'Name must be at least 2 characters long' }],
          },
        });
      }

      return makeResponse(config, 200, {
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: 'u-1',
            name: body.name || 'Rahul Sharma',
            email: body.email || 'rahul@example.com',
            createdAt: '2026-12-01T10:00:00.000Z',
            updatedAt: '2026-12-17T10:00:00.000Z',
          },
        },
      });
    },
  });

  // Name-only update requires no password
  const schema = createUpdateProfileSchema('rahul@example.com');
  const parsedNameOnly = schema.safeParse({
    name: 'Rahul S. Sharma',
    email: 'rahul@example.com',
    currentPassword: '',
  });
  assert.equal(parsedNameOnly.success, true);
  const builtNameOnly = buildProfileUpdatePayload(parsedNameOnly.data, {
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
  });
  const okName = await updateProfile(builtNameOnly.payload, { client });
  assert.equal(okName.user.name, 'Rahul S. Sharma');
  assert.deepEqual(requests[0].body, { name: 'Rahul S. Sharma' });

  // Combined name + email update
  const okBoth = await updateProfile(
    {
      name: 'Rahul Updated',
      email: 'rahul.new@example.com',
      currentPassword: 'ValidPassword15+',
    },
    { client }
  );
  assert.equal(okBoth.user.email, 'rahul.new@example.com');

  await assert.rejects(
    () =>
      updateProfile(
        { email: 'taken@example.com', currentPassword: 'ValidPassword15+' },
        { client }
      ),
    (err) => err.status === 409
  );

  await assert.rejects(
    () =>
      updateProfile(
        { email: 'other@example.com', currentPassword: 'wrong-pass' },
        { client }
      ),
    (err) => err.status === 400 && err.message === 'Current password is incorrect'
  );

  await assert.rejects(
    () => updateProfile({ name: 'X' }, { client }),
    (err) => err.status === 422 && err.fieldErrors.name.includes('2 characters')
  );
});

test('changePassword submits PATCH /users/change-password without trimming and handles errors cleanly', async () => {
  const requests = [];
  const csrfManager = createCsrfManager({ fetchToken: async () => 'csrf-pw' });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      const body = JSON.parse(config.data);
      requests.push({ method: config.method.toUpperCase(), url: config.url, body });

      if (body.currentPassword === 'wrong-current') {
        throw makeErrorResponse({
          status: 400,
          config,
          data: { success: false, message: 'Current password is incorrect' },
        });
      }
      if (body.currentPassword === 'rate-limited') {
        throw makeErrorResponse({
          status: 429,
          config,
          data: { success: false, message: 'Too many attempts' },
        });
      }

      return makeResponse(config, 200, {
        success: true,
        message: 'Password changed successfully. Please log in again.',
      });
    },
  });

  // Zod rules reject weak, mismatched, or reused passwords
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'old-password-12345',
      newPassword: 'short',
      confirmNewPassword: 'short',
    }).success,
    false
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'SamePassword12345',
      newPassword: 'SamePassword12345',
      confirmNewPassword: 'SamePassword12345',
    }).success,
    false
  );
  assert.equal(
    changePasswordSchema.safeParse({
      currentPassword: 'CurrentPassword12345',
      newPassword: 'NewPasswordOne12345',
      confirmNewPassword: 'DifferentPassword12345',
    }).success,
    false
  );

  const sanitized = sanitizeChangePasswordPayload({
    currentPassword: '  old pass 1234567  ',
    newPassword: '  new pass with spaces!  ',
    confirmNewPassword: '  new pass with spaces!  ',
  });
  const ok = await changePassword(sanitized, { client });
  assert.equal(ok.success, true);
  assert.equal(requests[0].method, 'PATCH');
  assert.equal(requests[0].url, '/users/change-password');
  assert.equal(requests[0].body.newPassword, '  new pass with spaces!  ');

  await assert.rejects(
    () =>
      changePassword(
        {
          currentPassword: 'wrong-current',
          newPassword: 'NewPassword12345!',
          confirmNewPassword: 'NewPassword12345!',
        },
        { client }
      ),
    (err) => err.status === 400
  );

  await assert.rejects(
    () =>
      changePassword(
        {
          currentPassword: 'rate-limited',
          newPassword: 'NewPassword12345!',
          confirmNewPassword: 'NewPassword12345!',
        },
        { client }
      ),
    (err) => err.status === 429
  );
});

test('authSessionController syncUser and completePasswordChangeLogout preserve isolation without extra logout calls', async () => {
  let logoutApiCalls = 0;
  let csrfResets = 0;
  const qc = createAppQueryClient();

  const controller = createAuthSessionController({
    authApi: {
      loginUser: async (p) => ({
        user: { id: p.email === 'u1@example.com' ? 'u1' : 'u2', name: 'Initial', email: p.email },
      }),
      getCurrentUser: async () => null,
      logoutUser: async () => {
        logoutApiCalls += 1;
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
    clearCache: () => clearApplicationQueryCache(qc),
  });

  await controller.login({ email: 'u1@example.com', password: 'ValidPassword15+' });
  const epochBeforeSync = controller.getState().sessionEpoch;

  // Profile update for matching user updates AuthContext without resetting sessionEpoch
  const synced = controller.syncUser({ id: 'u1', name: 'Updated Name', email: 'u1@example.com' });
  assert.equal(synced, true);
  assert.equal(controller.getState().user.name, 'Updated Name');
  assert.equal(controller.getState().sessionEpoch, epochBeforeSync);

  // Stale response from a different account cannot overwrite active user
  const staleRejected = controller.syncUser({ id: 'u2', name: 'Other User', email: 'u2@example.com' });
  assert.equal(staleRejected, false);
  assert.equal(controller.getState().user.id, 'u1');

  // Populate profile & task caches, then execute password-change session cleanup
  qc.setQueryData(profileQueryKeys.detail('u1'), { user: { id: 'u1', name: 'Updated Name' } });
  await controller.completePasswordChangeLogout();

  assert.equal(controller.getState().user, null);
  assert.equal(controller.getState().sessionEpoch, epochBeforeSync + 1);
  assert.equal(qc.getQueryData(profileQueryKeys.detail('u1')), undefined);
  assert.equal(logoutApiCalls, 0);
  assert.ok(csrfResets >= 1);
});
