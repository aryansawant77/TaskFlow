import { describe, it, expect, afterEach } from 'vitest';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import mongoose from 'mongoose';
import { z } from 'zod';

import app from '../src/app.js';
import corsOptions from '../src/config/cors.js';
import { createGeneralLimiter, createAuthLimiter } from '../src/middleware/rateLimiter.js';
import validate from '../src/middleware/validate.js';
import notFound from '../src/middleware/notFound.js';
import errorMiddleware from '../src/middleware/errorMiddleware.js';
import ApiError from '../src/utils/ApiError.js';
import ApiResponse from '../src/utils/ApiResponse.js';

/**
 * Builds an isolated Express test application using the project's middleware
 * without exposing test routes in production `src/app.js`.
 */
const createTestApp = (configureRoutes, { generalLimiterOptions, authLimiterOptions } = {}) => {
  const testApp = express();
  testApp.disable('x-powered-by');
  testApp.use(helmet());
  testApp.use(cors(corsOptions));
  testApp.use(express.json({ limit: '100kb' }));
  testApp.use(express.urlencoded({ extended: true, limit: '100kb' }));
  testApp.use(cookieParser());

  if (generalLimiterOptions) {
    testApp.use('/api', createGeneralLimiter(generalLimiterOptions));
  }

  if (authLimiterOptions) {
    testApp.use('/api/test-auth', createAuthLimiter(authLimiterOptions));
  }

  configureRoutes(testApp);

  testApp.use(notFound);
  testApp.use(errorMiddleware);
  return testApp;
};

describe('Express Configuration', () => {
  it('imports app.js without starting a server or connecting to MongoDB', () => {
    expect(app).toBeDefined();
    expect(typeof app).toBe('function');
    expect(mongoose.connection.readyState).toBe(0);
  });

  it('disables X-Powered-By and sets Helmet security headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('processes valid JSON request bodies within 100kb limit', async () => {
    const testApp = createTestApp((tApp) => {
      tApp.post('/api/test-json', (req, res) => {
        return ApiResponse.success(res, {
          statusCode: 200,
          message: 'JSON parsed',
          data: { title: req.body.title },
        });
      });
    });

    const res = await request(testApp)
      .post('/api/test-json')
      .send({ title: 'Write middleware tests' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'JSON parsed',
      data: { title: 'Write middleware tests' },
    });
  });

  it('returns 400 for malformed JSON payloads', async () => {
    const res = await request(app)
      .post('/api/unknown')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken json"');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Malformed JSON in request body');
  });

  it('returns 413 for oversized payloads exceeding 100kb', async () => {
    const largePayload = JSON.stringify({ data: 'x'.repeat(120 * 1024) });

    const res = await request(app)
      .post('/api/unknown')
      .set('Content-Type', 'application/json')
      .send(largePayload);

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Request payload too large');
  });
});

describe('CORS Configuration', () => {
  it('allows the configured frontend origin with credentials', async () => {
    const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
    const res = await request(app).get('/api/health').set('Origin', allowedOrigin);

    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not grant CORS permission headers to unauthorized origins', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://unauthorized.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('handles OPTIONS preflight requests for allowed origin', async () => {
    const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
    const res = await request(app)
      .options('/api/health')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization, X-CSRF-Token');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-methods']).toContain('POST');
    expect(res.headers['access-control-allow-headers']).toContain('X-CSRF-Token');
  });
});

describe('Zod Validation Middleware', () => {
  const testBodySchema = z
    .object({
      email: z.string().email('Invalid email address'),
      password: z.string().min(8, 'Password must be at least 8 characters'),
      count: z.number().int().positive(),
    })
    .strict();

  const testParamsSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID parameter'),
  });

  const testQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
  });

  const validationApp = createTestApp((tApp) => {
    tApp.post(
      '/api/test-validate/:id',
      validate({
        body: testBodySchema,
        params: testParamsSchema,
        query: testQuerySchema,
      }),
      (req, res) => {
        return ApiResponse.success(res, {
          statusCode: 200,
          message: 'Validated successfully',
          data: req.validated,
        });
      }
    );
  });

  it('passes valid body, params, and query and stores parsed output in req.validated', async () => {
    const validId = '507f1f77bcf86cd799439011';
    const res = await request(validationApp)
      .post(`/api/test-validate/${validId}?page=2`)
      .send({
        email: 'user@example.com',
        password: 'StrongPassword123',
        count: 3,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.body.email).toBe('user@example.com');
    expect(res.body.data.params.id).toBe(validId);
    expect(res.body.data.query.page).toBe(2);
  });

  it('returns 422 with field names when body fields are invalid or missing', async () => {
    const validId = '507f1f77bcf86cd799439011';
    const res = await request(validationApp)
      .post(`/api/test-validate/${validId}`)
      .send({
        email: 'bad-email',
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toContain('email');
    expect(fields).toContain('password');
    expect(fields).toContain('count');
  });

  it('rejects invalid route params and invalid query parameters with 422', async () => {
    const res = await request(validationApp)
      .post('/api/test-validate/not-an-objectid?page=-5')
      .send({
        email: 'user@example.com',
        password: 'StrongPassword123',
        count: 1,
      });

    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toContain('id');
    expect(fields).toContain('page');
  });

  it('rejects unexpected fields when using strict schemas', async () => {
    const validId = '507f1f77bcf86cd799439011';
    const res = await request(validationApp)
      .post(`/api/test-validate/${validId}`)
      .send({
        email: 'user@example.com',
        password: 'StrongPassword123',
        count: 1,
        role: 'admin',
      });

    expect(res.status).toBe(422);
    expect(res.body.errors.some((e) => e.field.includes('role'))).toBe(true);
  });

  it('excludes submitted sensitive password values from validation error responses', async () => {
    const secretPassword = 'MySuperSecretPassword!99';
    const validId = '507f1f77bcf86cd799439011';

    const strictSecretApp = createTestApp((tApp) => {
      tApp.post(
        '/api/test-secret/:id',
        validate(
          z.object({
            password: z.literal('different-required-value'),
          })
        ),
        (_req, res) => res.json({ ok: true })
      );
    });

    const res = await request(strictSecretApp)
      .post(`/api/test-secret/${validId}`)
      .send({ password: secretPassword });

    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).not.toContain(secretPassword);
  });
});

describe('Not Found & Error Handling Middleware', () => {
  const errorTestApp = createTestApp((tApp) => {
    tApp.get('/api/test-api-error', async () => {
      throw new ApiError(404, 'Task not found');
    });

    tApp.get('/api/test-mongoose-validation', () => {
      const err = new mongoose.Error.ValidationError();
      err.addError(
        'title',
        new mongoose.Error.ValidatorError({ path: 'title', message: 'Task title is required' })
      );
      throw err;
    });

    tApp.get('/api/test-cast-error', () => {
      throw new mongoose.Error.CastError('ObjectId', 'invalid-id', '_id');
    });

    tApp.get('/api/test-duplicate-error', () => {
      const err = new Error('E11000 duplicate key error');
      err.code = 11000;
      err.keyPattern = { email: 1 };
      throw err;
    });

    tApp.get('/api/test-unexpected-error', () => {
      throw new Error('Sensitive internal failure details mongodb://user:pass@host/db');
    });
  });

  it('returns 404 for undefined routes', async () => {
    const res = await request(app).get('/api/unknown');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found',
    });
  });

  it('handles ApiError thrown from async route handlers via Express 5 native propagation', async () => {
    const res = await request(errorTestApp).get('/api/test-api-error');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Task not found',
    });
  });

  it('handles Mongoose ValidationError with 422', async () => {
    const res = await request(errorTestApp).get('/api/test-mongoose-validation');

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors).toEqual([{ field: 'title', message: 'Task title is required' }]);
  });

  it('handles Mongoose CastError with 400', async () => {
    const res = await request(errorTestApp).get('/api/test-cast-error');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Invalid');
  });

  it('handles MongoDB duplicate key error (11000) with 409', async () => {
    const res = await request(errorTestApp).get('/api/test-duplicate-error');

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Email is already registered');
  });

  it('handles unexpected errors with 500 and never exposes stack traces or secrets', async () => {
    const res = await request(errorTestApp).get('/api/test-unexpected-error');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: 'Internal server error',
    });
    expect(res.body.stack).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('mongodb://');
  });
});

describe('Rate Limiting Middleware', () => {
  it('allows requests within general limit and returns 429 when exceeded', async () => {
    const limitedApp = createTestApp(
      (tApp) => {
        tApp.get('/api/ping', (_req, res) => res.status(200).json({ success: true }));
      },
      { generalLimiterOptions: { limit: 2, windowMs: 60000 } }
    );

    const res1 = await request(limitedApp).get('/api/ping');
    const res2 = await request(limitedApp).get('/api/ping');
    const res3 = await request(limitedApp).get('/api/ping');

    expect(res1.status).toBe(200);
    expect(res1.headers['ratelimit-limit']).toBe('2');
    expect(res1.headers['x-ratelimit-limit']).toBeUndefined();
    expect(res2.status).toBe(200);
    expect(res3.status).toBe(429);
    expect(res3.body.success).toBe(false);
  });

  it('auth limiter skips successful requests and blocks after repeated failures', async () => {
    const authLimitedApp = createTestApp(
      (tApp) => {
        tApp.post('/api/test-auth/login', (req, res) => {
          if (req.body?.ok) {
            return res.status(200).json({ success: true });
          }
          return res.status(401).json({ success: false, message: 'Invalid credentials' });
        });
      },
      { authLimiterOptions: { limit: 2, windowMs: 60000 } }
    );

    // Successful requests are skipped and do not consume the failure quota
    expect((await request(authLimitedApp).post('/api/test-auth/login').send({ ok: true })).status).toBe(200);
    expect((await request(authLimitedApp).post('/api/test-auth/login').send({ ok: true })).status).toBe(200);
    expect((await request(authLimitedApp).post('/api/test-auth/login').send({ ok: true })).status).toBe(200);

    // First two failed attempts return 401; third failed attempt hits 429
    expect((await request(authLimitedApp).post('/api/test-auth/login').send({ ok: false })).status).toBe(401);
    expect((await request(authLimitedApp).post('/api/test-auth/login').send({ ok: false })).status).toBe(401);
    const blockedRes = await request(authLimitedApp).post('/api/test-auth/login').send({ ok: false });
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.success).toBe(false);
  });
});

describe('Health Check Endpoint', () => {
  afterEach(() => {
    delete mongoose.connection.readyState;
  });

  it('returns 200 and database Connected when mongoose readyState is 1', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'TaskFlow API is running successfully',
      database: 'Connected',
    });
  });

  it('returns 503 and database Disconnected when mongoose readyState is 0', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 0,
      configurable: true,
    });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      message: 'Database connection unavailable',
      database: 'Disconnected',
    });
  });
});

