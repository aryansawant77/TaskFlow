import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import {
  CSRF_HEADER_NAME,
  DEFAULT_API_BASE_URL,
  resolveApiConfig,
  validateApiBaseUrl,
} from '../src/utils/apiConstants.js';
import {
  isCsrfFailureError,
  normalizeApiError,
} from '../src/services/apiError.js';
import { createCsrfManager } from '../src/services/csrfService.js';
import { createApiClient } from '../src/services/api.js';
import { checkApiHealth } from '../src/services/healthService.js';
import { shouldRetryQuery } from '../src/services/queryClient.js';

const makeAxiosResponseError = ({ status, data, config, message = 'Request failed' }) =>
  new AxiosError(message, `ERR_BAD_REQUEST`, config, {}, {
    status,
    statusText: 'Error',
    headers: {},
    config,
    data,
  });

const makeResponse = (config, status, data) => ({
  status,
  statusText: 'OK',
  headers: {},
  config,
  data,
});

const getHeader = (config, name) => {
  if (!config?.headers) return undefined;
  if (typeof config.headers.get === 'function') {
    return config.headers.get(name);
  }
  const key = Object.keys(config.headers).find(
    (k) => k.toLowerCase() === name.toLowerCase()
  );
  return key ? config.headers[key] : undefined;
};

test('1 & 2. resolves API base URL and enables credentials', () => {
  const validated = validateApiBaseUrl('http://localhost:5000/api/');
  assert.equal(validated.baseUrl, 'http://localhost:5000/api');
  assert.equal(validated.origin, 'http://localhost:5000');

  assert.throws(() => validateApiBaseUrl(''), /Missing VITE_API_URL/);
  assert.throws(() => validateApiBaseUrl('not-a-url'), /Invalid VITE_API_URL/);
  assert.throws(() => validateApiBaseUrl('ftp://localhost:5000/api'), /protocol/);

  const fallbackConfig = resolveApiConfig(undefined);
  assert.equal(fallbackConfig.baseUrl, DEFAULT_API_BASE_URL);

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: createCsrfManager({ fetchToken: async () => 'token-1' }),
    adapter: async (config) => makeResponse(config, 200, { success: true }),
  });

  assert.equal(client.defaults.baseURL, 'http://localhost:5000/api');
  assert.equal(client.defaults.withCredentials, true);
});

test('3, 4 & 5. retrieves, extracts, and validates CSRF token response', async () => {
  const csrfManager = createCsrfManager({
    fetchToken: async () => 'csrf-token-value',
  });

  const token = await csrfManager.ensureCsrfToken();
  assert.equal(token, 'csrf-token-value');
  assert.equal(csrfManager.getCsrfToken(), 'csrf-token-value');

  const missingManager = createCsrfManager({
    fetchToken: async () => undefined,
  });
  await assert.rejects(() => missingManager.ensureCsrfToken(), /CSRF token missing/);
});

test('6, 7, 8 & 9. GET skips CSRF while POST, PATCH, PUT, and DELETE attach X-CSRF-Token', async () => {
  let csrfFetchCount = 0;
  const captured = [];

  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      csrfFetchCount += 1;
      return `token-${csrfFetchCount}`;
    },
  });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      captured.push({
        method: config.method.toUpperCase(),
        url: config.url,
        withCredentials: config.withCredentials,
        csrfHeader: getHeader(config, CSRF_HEADER_NAME),
      });
      return makeResponse(config, 200, { success: true });
    },
  });

  await client.get('/tasks');
  assert.equal(csrfFetchCount, 0);
  assert.equal(captured[0].csrfHeader, undefined);

  await client.post('/tasks', { title: 'Test' });
  await client.patch('/tasks/123', { title: 'Updated' });
  await client.put('/tasks/123', { title: 'Replaced' });
  await client.delete('/tasks/123');

  assert.equal(csrfFetchCount, 1);
  for (const item of captured.slice(1)) {
    assert.equal(item.withCredentials, true);
    assert.equal(item.csrfHeader, 'token-1');
  }
});

test('10. concurrent mutating requests share one CSRF token request', async () => {
  let csrfFetchCount = 0;

  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      csrfFetchCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 25));
      return 'shared-concurrent-token';
    },
  });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) =>
      makeResponse(config, 201, { tokenUsed: getHeader(config, CSRF_HEADER_NAME) }),
  });

  const [r1, r2, r3] = await Promise.all([
    client.post('/tasks', { title: 'A' }),
    client.post('/tasks', { title: 'B' }),
    client.patch('/tasks/1', { title: 'C' }),
  ]);

  assert.equal(csrfFetchCount, 1);
  assert.equal(r1.data.tokenUsed, 'shared-concurrent-token');
  assert.equal(r2.data.tokenUsed, 'shared-concurrent-token');
  assert.equal(r3.data.tokenUsed, 'shared-concurrent-token');
});

test('11. failed CSRF token retrieval does not permanently block later attempts', async () => {
  let attempt = 0;
  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error('Temporary CSRF outage');
      }
      return 'recovered-token';
    },
  });

  await assert.rejects(() => csrfManager.ensureCsrfToken(), /Temporary CSRF outage/);
  const secondAttempt = await csrfManager.ensureCsrfToken();
  assert.equal(secondAttempt, 'recovered-token');
});

test('12 & 13. confirmed 403 CSRF failure refreshes once and never loops infinitely', async () => {
  let tokenVersion = 0;
  let postAttempts = 0;

  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      tokenVersion += 1;
      return `token-v${tokenVersion}`;
    },
  });

  const recoverableClient = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      postAttempts += 1;
      const sentToken = getHeader(config, CSRF_HEADER_NAME);
      if (sentToken === 'token-v1') {
        throw makeAxiosResponseError({
          status: 403,
          config,
          data: { success: false, message: 'Invalid or missing CSRF token' },
        });
      }
      return makeResponse(config, 200, { success: true, sentToken });
    },
  });

  const res = await recoverableClient.post('/tasks', { title: 'Retry once' });
  assert.equal(postAttempts, 2);
  assert.equal(tokenVersion, 2);
  assert.equal(res.data.sentToken, 'token-v2');

  // Always failing CSRF should retry at most once (2 total attempts) and reject cleanly
  let loopAttempts = 0;
  const alwaysFailCsrfManager = createCsrfManager({
    fetchToken: async () => `bad-token-${Math.random()}`,
  });
  const nonLoopingClient = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: alwaysFailCsrfManager,
    adapter: async (config) => {
      loopAttempts += 1;
      throw makeAxiosResponseError({
        status: 403,
        config,
        data: { success: false, message: 'Invalid or missing CSRF token' },
      });
    },
  });

  await assert.rejects(
    () => nonLoopingClient.post('/tasks', { title: 'No loop' }),
    (err) => err.status === 403 && err.isCsrfError === true
  );
  assert.equal(loopAttempts, 2);
});

test('14 & 15. general 403 errors and network failures are never retried on mutations', async () => {
  let general403Attempts = 0;
  let csrfFetchCount = 0;

  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      csrfFetchCount += 1;
      return 'valid-token';
    },
  });

  const forbiddenClient = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      general403Attempts += 1;
      throw makeAxiosResponseError({
        status: 403,
        config,
        data: { success: false, message: 'Forbidden resource' },
      });
    },
  });

  await assert.rejects(
    () => forbiddenClient.delete('/tasks/123'),
    (err) => err.status === 403 && err.isCsrfError === false
  );
  assert.equal(general403Attempts, 1);
  assert.equal(csrfFetchCount, 1);

  let networkAttempts = 0;
  const networkClient = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      networkAttempts += 1;
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    },
  });

  await assert.rejects(
    () => networkClient.post('/tasks', { title: 'Offline' }),
    (err) => err.status === 0 && err.isNetworkError === true
  );
  assert.equal(networkAttempts, 1);
});

test('16 & 17. session changes invalidate cached tokens and ignore stale in-flight fetches', async () => {
  let resolveSlowFetch;
  let fetchCall = 0;

  const csrfManager = createCsrfManager({
    fetchToken: () => {
      fetchCall += 1;
      if (fetchCall === 1) {
        return new Promise((resolve) => {
          resolveSlowFetch = resolve;
        });
      }
      return Promise.resolve('post-login-token');
    },
  });

  const stalePromise = csrfManager.ensureCsrfToken();
  csrfManager.resetAuthSessionState();
  resolveSlowFetch('stale-prelogin-token');

  await assert.rejects(() => stalePromise, (err) => err.code === 'ERR_CANCELED');
  assert.equal(csrfManager.getCsrfToken(), null);

  const postLoginToken = await csrfManager.preparePostLoginCsrf({ prefetch: true });
  assert.equal(postLoginToken, 'post-login-token');
  assert.equal(csrfManager.getCsrfToken(), 'post-login-token');
});

test('18. normalizes validation, status, timeout, and CSRF errors without leaking internals', () => {
  const validationErr = normalizeApiError({
    response: {
      status: 422,
      data: {
        success: false,
        message: 'Validation failed',
        errors: [
          { field: 'email', message: 'Please provide a valid email address' },
          { field: 'password', message: 'Password must be at least 15 characters long' },
        ],
      },
    },
  });

  assert.equal(validationErr.status, 422);
  assert.equal(validationErr.message, 'Validation failed');
  assert.deepEqual(validationErr.fieldErrors, {
    email: 'Please provide a valid email address',
    password: 'Password must be at least 15 characters long',
  });
  assert.equal('config' in validationErr, false);

  const timeoutErr = normalizeApiError({ code: 'ECONNABORTED', message: 'timeout of 15000ms exceeded' });
  assert.equal(timeoutErr.isTimeout, true);
  assert.equal(timeoutErr.status, 0);

  const authErr = normalizeApiError({ response: { status: 401, data: {} } });
  assert.equal(authErr.isAuthError, true);
  assert.equal(shouldRetryQuery(0, authErr), false);

  assert.equal(
    isCsrfFailureError({
      response: { status: 403, data: { message: 'Invalid or missing CSRF token' } },
    }),
    true
  );
  assert.equal(
    isCsrfFailureError({
      response: { status: 403, data: { message: 'Access denied' } },
    }),
    false
  );
});

test('19. handles request cancellation cleanly and prevents query retries', async () => {
  const csrfManager = createCsrfManager({ fetchToken: async () => 'token-1' });
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      throw new AxiosError('canceled', 'ERR_CANCELED', config);
    },
  });

  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    () => client.get('/tasks', { signal: controller.signal }),
    (err) => {
      assert.equal(err.isCancelled, true);
      assert.equal(err.code, 'ERR_CANCELED');
      assert.equal(shouldRetryQuery(0, err), false);
      return true;
    }
  );
});

test('20. external destinations are blocked and never receive CSRF headers or credentials', async () => {
  let csrfFetchCount = 0;
  let adapterCalled = false;

  const csrfManager = createCsrfManager({
    fetchToken: async () => {
      csrfFetchCount += 1;
      return 'secret-app-csrf-token';
    },
  });

  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager,
    adapter: async (config) => {
      adapterCalled = true;
      return makeResponse(config, 200, { ok: true });
    },
  });

  await assert.rejects(
    () =>
      client.post(
        'https://external.example.com/webhook',
        { ping: true },
        { headers: { [CSRF_HEADER_NAME]: 'should-be-stripped' } }
      ),
    (err) => err.code === 'EXTERNAL_ORIGIN_BLOCKED' && err.status === 0
  );

  assert.equal(csrfFetchCount, 0);
  assert.equal(adapterCalled, false);
});

test('healthService parses backend health response', async () => {
  const client = createApiClient({
    baseUrl: 'http://localhost:5000/api',
    csrfManager: createCsrfManager({ fetchToken: async () => 't' }),
    adapter: async (config) =>
      makeResponse(config, 200, {
        success: true,
        message: 'TaskFlow API is running successfully',
        database: 'Connected',
      }),
  });

  const health = await checkApiHealth({ client });
  assert.deepEqual(health, {
    ok: true,
    message: 'TaskFlow API is running successfully',
    database: 'Connected',
  });
});
