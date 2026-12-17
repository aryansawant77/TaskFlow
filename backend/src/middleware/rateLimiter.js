import { rateLimit } from 'express-rate-limit';
import ApiResponse from '../utils/ApiResponse.js';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * Factory for the general API rate limiter.
 * Allows overrides for isolated automated testing.
 * @param {import('express-rate-limit').Options} [overrides={}]
 */
export const createGeneralLimiter = (overrides = {}) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      return ApiResponse.error(res, {
        statusCode: 429,
        message: 'Too many requests, please try again later.',
      });
    },
    ...overrides,
  });

/**
 * Factory for the authentication route rate limiter.
 * Counts only failed requests (skipSuccessfulRequests: true).
 * @param {import('express-rate-limit').Options} [overrides={}]
 */
export const createAuthLimiter = (overrides = {}) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      return ApiResponse.error(res, {
        statusCode: 429,
        message: 'Too many authentication attempts, please try again later.',
      });
    },
    ...overrides,
  });

export const createPasswordLimiter = (overrides = {}) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.user?.id || 'anonymous'}`,
    handler(_req, res) {
      return ApiResponse.error(res, {
        statusCode: 429,
        message: 'Too many password verification attempts, please try again later.',
      });
    },
    ...overrides,
  });

export const generalLimiter = createGeneralLimiter();
export const authLimiter = createAuthLimiter();
export const passwordLimiter = createPasswordLimiter();

