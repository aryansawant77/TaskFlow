import api from './api.js';

/**
 * Extracts strictly permitted profile update fields (name, email, currentPassword),
 * trimming name and normalizing email while never modifying passwords.
 */
export const sanitizeUpdateProfilePayload = (payload = {}) => {
  const sanitized = {};

  if (payload.name !== undefined) {
    sanitized.name = typeof payload.name === 'string' ? payload.name.trim() : '';
  }

  if (payload.email !== undefined) {
    sanitized.email =
      typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (payload.currentPassword !== undefined && payload.currentPassword !== '') {
      sanitized.currentPassword = payload.currentPassword;
    }
  }

  if (sanitized.name === undefined && sanitized.email === undefined) {
    throw new Error('At least one profile field (name or email) must be provided.');
  }

  return sanitized;
};

/**
 * Extracts strictly permitted password change fields without altering or logging passwords.
 */
export const sanitizeChangePasswordPayload = (payload = {}) => ({
  currentPassword: payload?.currentPassword ?? '',
  newPassword: payload?.newPassword ?? '',
  confirmNewPassword: payload?.confirmNewPassword ?? '',
});

/**
 * GET /api/users/profile
 */
export const getProfile = async ({ signal, client = api } = {}) => {
  const response = await client.get('/users/profile', { signal });
  return {
    user: response?.data?.data?.user || null,
    message: response?.data?.message || 'Profile retrieved successfully',
  };
};

/**
 * PATCH /api/users/profile
 */
export const updateProfile = async (payload, { client = api } = {}) => {
  const response = await client.patch(
    '/users/profile',
    sanitizeUpdateProfilePayload(payload)
  );
  return {
    user: response?.data?.data?.user || null,
    message: response?.data?.message || 'Profile updated successfully',
  };
};

/**
 * PATCH /api/users/change-password
 */
export const changePassword = async (payload, { client = api } = {}) => {
  const response = await client.patch(
    '/users/change-password',
    sanitizeChangePasswordPayload(payload)
  );
  return {
    success: Boolean(response?.data?.success),
    message:
      response?.data?.message ||
      'Password changed successfully. Please log in again.',
  };
};
