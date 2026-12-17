import { z } from 'zod';

const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : '';

/**
 * Factory for the profile update Zod schema aligned with backend userValidator rules.
 * Requires currentPassword only when the normalized email differs from the saved email.
 */
export const createUpdateProfileSchema = (originalEmail = '') => {
  const normalizedOriginalEmail = normalizeEmail(originalEmail);

  return z
    .object({
      name: z
        .string({ required_error: 'Full name is required.' })
        .trim()
        .min(2, 'Full name must be at least 2 characters long.')
        .max(100, 'Full name must not exceed 100 characters.'),
      email: z
        .string({ required_error: 'Email address is required.' })
        .trim()
        .toLowerCase()
        .min(1, 'Email address is required.')
        .max(254, 'Email address must not exceed 254 characters.')
        .email('Please enter a valid email address.'),
      currentPassword: z.string().optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
      const emailChanged = data.email !== normalizedOriginalEmail;

      if (emailChanged) {
        if (!data.currentPassword || data.currentPassword.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Current password is required to change your email address.',
            path: ['currentPassword'],
          });
          return;
        }

        if (data.currentPassword.length > 128) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Current password must not exceed 128 characters.',
            path: ['currentPassword'],
          });
        }
      }
    });
};

/**
 * Builds an allowlisted PATCH /api/users/profile payload containing only modified fields.
 */
export const buildProfileUpdatePayload = (values, originalUser = {}) => {
  const nextName = typeof values?.name === 'string' ? values.name.trim() : '';
  const nextEmail = normalizeEmail(values?.email);

  const prevName = typeof originalUser?.name === 'string' ? originalUser.name.trim() : '';
  const prevEmail = normalizeEmail(originalUser?.email);

  const nameChanged = nextName.length > 0 && nextName !== prevName;
  const emailChanged = nextEmail.length > 0 && nextEmail !== prevEmail;

  const payload = {};
  if (nameChanged) {
    payload.name = nextName;
  }
  if (emailChanged) {
    payload.email = nextEmail;
    payload.currentPassword = values?.currentPassword ?? '';
  }

  return {
    payload,
    hasChanges: nameChanged || emailChanged,
    nameChanged,
    emailChanged,
  };
};

/**
 * Change password validation schema matching backend rules (15-128 chars,
 * never trimmed, different from currentPassword, exact confirmation match).
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Current password is required.' })
      .min(1, 'Current password is required.')
      .max(128, 'Current password must not exceed 128 characters.'),
    newPassword: z
      .string({ required_error: 'New password is required.' })
      .min(15, 'Password must contain at least 15 characters.')
      .max(128, 'New password must not exceed 128 characters.'),
    confirmNewPassword: z
      .string({ required_error: 'Please confirm your new password.' })
      .min(1, 'Please confirm your new password.'),
  })
  .strict()
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  })
  .refine((data) => data.confirmNewPassword === data.newPassword, {
    message: 'Passwords do not match.',
    path: ['confirmNewPassword'],
  });

/**
 * Extracts strictly allowed fields for PATCH /api/users/change-password without trimming.
 */
export const buildChangePasswordPayload = (values) => ({
  currentPassword: values?.currentPassword ?? '',
  newPassword: values?.newPassword ?? '',
  confirmNewPassword: values?.confirmNewPassword ?? '',
});
