import api from './api.js';

/**
 * Normalizes registration payload according to backend authValidator rules
 * without trimming or modifying password fields.
 */
const buildRegisterPayload = (values) => ({
  name: typeof values?.name === 'string' ? values.name.trim() : '',
  email: typeof values?.email === 'string' ? values.email.trim().toLowerCase() : '',
  password: values?.password ?? '',
  confirmPassword: values?.confirmPassword ?? '',
});

/**
 * Normalizes login payload without modifying the submitted password.
 */
const buildLoginPayload = (values) => ({
  email: typeof values?.email === 'string' ? values.email.trim().toLowerCase() : '',
  password: values?.password ?? '',
});

/**
 * POST /api/auth/register
 * Registers a new user account without establishing a session.
 */
export const registerUser = async (payload, { signal, client = api } = {}) => {
  const response = await client.post('/auth/register', buildRegisterPayload(payload), {
    signal,
  });
  return {
    user: response?.data?.data?.user || null,
    message: response?.data?.message || 'User registered successfully',
  };
};

/**
 * POST /api/auth/login
 * Authenticates credentials and receives HTTP-only JWT & CSRF cookies.
 */
export const loginUser = async (payload, { signal, client = api } = {}) => {
  const response = await client.post('/auth/login', buildLoginPayload(payload), {
    signal,
  });
  return {
    user: response?.data?.data?.user || null,
    message: response?.data?.message || 'Login successful',
  };
};

/**
 * GET /api/auth/me
 * Retrieves the currently authenticated user's safe profile fields.
 */
export const getCurrentUser = async ({ signal, client = api } = {}) => {
  const response = await client.get('/auth/me', { signal });
  return response?.data?.data?.user || null;
};

/**
 * POST /api/auth/logout
 * Invalidates active backend sessions and clears HTTP-only auth & CSRF cookies.
 */
export const logoutUser = async ({ signal, client = api } = {}) => {
  const response = await client.post('/auth/logout', {}, { signal });
  return {
    success: Boolean(response?.data?.success),
    message: response?.data?.message || 'Logout successful',
  };
};
