import { z } from 'zod';

/**
 * Client-side Zod validation schema for the Login form.
 * Mirrors backend authValidator rules; passwords are never trimmed.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Please enter a valid email address.')
    .max(254, 'Email address cannot exceed 254 characters.')
    .email('Please enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Please enter your password.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

/**
 * Client-side Zod validation schema for the Registration form.
 * Mirrors backend authValidator rules; passwords are never trimmed.
 */
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(100, 'Full name cannot exceed 100 characters.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Please enter a valid email address.')
      .max(254, 'Email address cannot exceed 254 characters.')
      .email('Please enter a valid email address.'),
    password: z
      .string()
      .min(15, 'Password must contain at least 15 characters.')
      .max(128, 'Password cannot exceed 128 characters.'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password.'),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      });
    }
  });
