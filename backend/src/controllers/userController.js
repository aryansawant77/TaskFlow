import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { clearAuthCookie } from '../utils/cookies.js';
import { clearCsrfCookie } from '../middleware/csrfMiddleware.js';

/**
 * Allowlists safe user profile fields for API responses.
 */
const serializeUserProfile = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * GET /api/users/profile
 * Retrieves only the authenticated user's profile with allowlisted fields.
 */
export const getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).select('name email createdAt updatedAt');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully',
    data: {
      user: serializeUserProfile(user),
    },
  });
};

/**
 * PATCH /api/users/profile
 * Updates the authenticated user's name and/or email.
 * Requires currentPassword verification only when changing the registered email.
 */
export const updateProfile = async (req, res) => {
  const { name, email, currentPassword } = req.validated.body;

  const user = await User.findById(req.user._id).select(
    '+passwordHash name email createdAt updatedAt'
  );
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const updates = {};

  if (name !== undefined) {
    updates.name = name;
  }

  if (email !== undefined && email !== user.email) {
    if (!currentPassword) {
      throw new ApiError(422, 'Validation failed', [
        {
          field: 'currentPassword',
          message: 'Current password is required when changing email',
        },
      ]);
    }

    const isPasswordValid = await verifyPassword(user.passwordHash, currentPassword);
    if (!isPasswordValid) {
      throw new ApiError(400, 'Current password is incorrect');
    }

    const existingWithEmail = await User.findOne({
      email,
      _id: { $ne: req.user._id },
    }).select('_id');

    if (existingWithEmail) {
      throw new ApiError(409, 'Email already registered');
    }

    updates.email = email;
  }

  let updatedUser = user;
  if (Object.keys(updates).length > 0) {
    try {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { $set: updates },
        { returnDocument: 'after', runValidators: true }
      ).select('name email createdAt updatedAt');
    } catch (error) {
      if (error?.code === 11000) {
        throw new ApiError(409, 'Email already registered');
      }
      throw error;
    }
  }

  return ApiResponse.success(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: {
      user: serializeUserProfile(updatedUser),
    },
  });
};

/**
 * PATCH /api/users/change-password
 * Verifies current password, updates passwordHash with Argon2id, atomically
 * increments tokenVersion (using CAS guard against concurrent stale updates),
 * and clears auth/CSRF cookies so all existing sessions are invalidated.
 */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.validated.body;

  const user = await User.findById(req.user._id).select('+passwordHash tokenVersion');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isCurrentValid = await verifyPassword(user.passwordHash, currentPassword);
  if (!isCurrentValid) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const newPasswordHash = await hashPassword(newPassword);

  // Guard with current passwordHash & tokenVersion so concurrent requests cannot overwrite newer hashes
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: req.user._id,
      passwordHash: user.passwordHash,
      tokenVersion: user.tokenVersion,
    },
    {
      $set: { passwordHash: newPasswordHash },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updatedUser) {
    throw new ApiError(409, 'Password was updated concurrently. Please try again.');
  }

  clearAuthCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Password changed successfully. Please log in again.',
  });
};
