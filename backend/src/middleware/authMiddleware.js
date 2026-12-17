import mongoose from 'mongoose';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { AUTH_COOKIE_NAME } from '../utils/cookies.js';
import { verifyAuthToken } from '../utils/generateToken.js';

/**
 * Authentication middleware that verifies the HTTP-only JWT cookie, validates
 * session version against MongoDB, and attaches the safe user record to `req.user`.
 * Never trusts client-supplied user IDs from request bodies, queries, or headers.
 */
export const protect = async (req, _res, next) => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token || typeof token !== 'string') {
      return next(new ApiError(401, 'Authentication required'));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (err) {
      if (err?.name === 'TokenExpiredError') {
        return next(new ApiError(401, 'Session expired, please log in again'));
      }
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    const userId = decoded?.sub;
    const tokenVersion = decoded?.tokenVersion;

    if (
      !userId ||
      !mongoose.isValidObjectId(userId) ||
      typeof tokenVersion !== 'number' ||
      !Number.isInteger(tokenVersion)
    ) {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    // Retrieve live user record from MongoDB; database errors propagate to errorMiddleware (500)
    const user = await User.findById(userId).select('name email tokenVersion createdAt');

    if (!user) {
      return next(new ApiError(401, 'User account not found'));
    }

    if (user.tokenVersion !== tokenVersion) {
      return next(new ApiError(401, 'Session invalidated, please log in again'));
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireAuth = protect;

export default protect;
