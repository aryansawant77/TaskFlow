import { z } from 'zod';

/**
 * Zod validation schema for PATCH /api/users/profile.
 * Allows partial updates to name and/or email; strictly rejects
 * unauthorized or internal fields. Passwords are never trimmed.
 */
export const updateProfileSchema = z
  .object({
    name: z
      .string({ error: 'Name must be a string' })
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name cannot exceed 100 characters')
      .optional(),
    email: z
      .string({ error: 'Email must be a string' })
      .trim()
      .toLowerCase()
      .max(254, 'Email cannot exceed 254 characters')
      .email('Please provide a valid email address')
      .optional(),
    currentPassword: z
      .string({ error: 'Current password must be a string' })
      .min(1, 'Current password cannot be empty')
      .max(128, 'Password cannot exceed 128 characters')
      .optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'At least one editable profile field (name or email) must be provided',
  });

/**
 * Zod validation schema for PATCH /api/users/change-password.
 * Keeps password complexity consistent with registration rules and never trims passwords.
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Current password is required' })
      .min(1, 'Current password is required')
      .max(128, 'Password cannot exceed 128 characters'),
    newPassword: z
      .string({ error: 'New password is required' })
      .min(15, 'New password must be at least 15 characters long')
      .max(128, 'New password cannot exceed 128 characters'),
    confirmNewPassword: z
      .string({ error: 'Password confirmation is required' })
      .min(1, 'Password confirmation is required'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.newPassword === data.currentPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['newPassword'],
        message: 'New password must be different from your current password',
      });
    }

    if (data.confirmNewPassword !== data.newPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmNewPassword'],
        message: 'Passwords do not match',
      });
    }
  });
