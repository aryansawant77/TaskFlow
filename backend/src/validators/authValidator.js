import { z } from 'zod';

/**
 * Zod validation schema for user registration.
 * Passwords are never trimmed or silently altered; unexpected fields are rejected.
 */
export const registerSchema = z
  .object({
    name: z
      .string({ error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name cannot exceed 100 characters'),
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .toLowerCase()
      .max(254, 'Email cannot exceed 254 characters')
      .email('Please provide a valid email address'),
    password: z
      .string({ error: 'Password is required' })
      .min(15, 'Password must be at least 15 characters long')
      .max(128, 'Password cannot exceed 128 characters'),
    confirmPassword: z
      .string({ error: 'Password confirmation is required' })
      .min(1, 'Password confirmation is required'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  });

/**
 * Zod validation schema for user login.
 * Passwords are never trimmed or silently altered; unexpected fields are rejected.
 */
export const loginSchema = z
  .object({
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .toLowerCase()
      .max(254, 'Email cannot exceed 254 characters')
      .email('Please provide a valid email address'),
    password: z
      .string({ error: 'Password is required' })
      .min(1, 'Password is required')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .strict();
