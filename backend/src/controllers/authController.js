import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateAuthToken } from '../utils/generateToken.js';
import { setAuthCookie, clearAuthCookie } from '../utils/cookies.js';
import { setCsrfCookie, clearCsrfCookie } from '../middleware/csrfMiddleware.js';

/**
 * POST /api/auth/register
 * Registers a new user account without automatically logging them in.
 */
export const register = async (req, res) => {
  const { name, email, password } = req.validated.body;

  const existingUser = await User.findOne({ email }).select('_id');
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(password);

  let createdUser;
  try {
    createdUser = await User.create({
      name,
      email,
      passwordHash,
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email already registered');
    }
    throw error;
  }

  return ApiResponse.success(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: {
      user: {
        id: createdUser._id.toString(),
        name: createdUser.name,
        email: createdUser.email,
      },
    },
  });
};

/**
 * POST /api/auth/login
 * Authenticates a user, sets an HTTP-only JWT cookie, and rotates CSRF state.
 */
export const login = async (req, res) => {
  const { email, password } = req.validated.body;

  const user = await User.findOne({ email }).select('+passwordHash name email tokenVersion');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await verifyPassword(user.passwordHash, password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateAuthToken({
    userId: user._id.toString(),
    tokenVersion: user.tokenVersion,
  });

  setAuthCookie(res, token);
  setCsrfCookie(res, token);

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    },
  });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's allowlisted profile fields.
 */
export const getMe = (req, res) => {
  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved successfully',
    data: {
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        createdAt: req.user.createdAt,
      },
    },
  });
};

/**
 * POST /api/auth/logout
 * Atomically increments tokenVersion to invalidate all active JWTs for the user
 * across all devices, then clears authentication and CSRF cookies.
 */
export const logout = async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $inc: { tokenVersion: 1 } });

  clearAuthCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
};
