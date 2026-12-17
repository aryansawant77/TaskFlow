import { z } from 'zod';
import validate from '../middleware/validate.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const POSITIVE_INT_REGEX = /^\d+$/;

/**
 * Schema for validating MongoDB ObjectId task route parameters.
 */
export const taskIdParamSchema = z
  .object({
    id: z
      .string({ error: 'Task ID is required' })
      .regex(OBJECT_ID_REGEX, 'Invalid task ID format'),
  })
  .strict();

/**
 * Strict query parameter schema for GET /api/tasks supporting search,
 * status/priority/due filtering, sorting, and pagination.
 */
export const taskQuerySchema = z
  .object({
    search: z
      .string({ error: 'Search query must be a string' })
      .trim()
      .max(100, 'Search query cannot exceed 100 characters')
      .optional(),
    status: z
      .enum(['all', 'pending', 'completed', 'overdue', 'upcoming'], {
        error: 'Status must be all, pending, completed, overdue, or upcoming',
      })
      .optional()
      .default('all'),
    priority: z
      .enum(['low', 'medium', 'high'], {
        error: 'Priority must be low, medium, or high',
      })
      .optional(),
    due: z
      .enum(['today', 'tomorrow', 'this-week'], {
        error: 'Due filter must be today, tomorrow, or this-week',
      })
      .optional(),
    sort: z
      .enum(['newest', 'oldest', 'nearest', 'farthest', 'priority'], {
        error: 'Sort must be newest, oldest, nearest, farthest, or priority',
      })
      .optional()
      .default('newest'),
    page: z
      .string({ error: 'Page must be a positive integer' })
      .regex(POSITIVE_INT_REGEX, 'Page must be a positive integer')
      .transform(Number)
      .refine((n) => n >= 1, 'Page must be at least 1')
      .optional()
      .default(1),
    limit: z
      .string({ error: 'Limit must be a positive integer' })
      .regex(POSITIVE_INT_REGEX, 'Limit must be a positive integer')
      .transform(Number)
      .refine((n) => n >= 1 && n <= 100, 'Limit must be between 1 and 100')
      .optional()
      .default(10),
  })
  .strict();

/**
 * Strict empty query schema for endpoints accepting no query parameters (e.g. /stats).
 */
export const emptyTaskQuerySchema = z.object({}).strict();

/**
 * Zod schema for creating a new task.
 * Strictly rejects ownership, status, and internal database fields.
 */
export const createTaskSchema = z
  .object({
    title: z
      .string({ error: 'Task title is required' })
      .trim()
      .min(1, 'Task title must be at least 1 character long')
      .max(150, 'Task title cannot exceed 150 characters'),
    description: z
      .string({ error: 'Description must be a string' })
      .trim()
      .max(2000, 'Task description cannot exceed 2000 characters')
      .optional()
      .default(''),
    priority: z
      .enum(['low', 'medium', 'high'], {
        error: 'Priority must be low, medium, or high',
      })
      .optional()
      .default('medium'),
    dueDate: z.iso
      .datetime({
        offset: true,
        error: 'Due date must be a valid ISO 8601 date-time with UTC or timezone offset',
      })
      .transform((value) => new Date(value)),
  })
  .strict();

/**
 * Zod schema for partial task updates.
 * Creation defaults are intentionally omitted; at least one allowed field is required.
 */
export const updateTaskSchema = z
  .object({
    title: z
      .string({ error: 'Task title must be a string' })
      .trim()
      .min(1, 'Task title must be at least 1 character long')
      .max(150, 'Task title cannot exceed 150 characters')
      .optional(),
    description: z
      .string({ error: 'Description must be a string' })
      .trim()
      .max(2000, 'Task description cannot exceed 2000 characters')
      .optional(),
    priority: z
      .enum(['low', 'medium', 'high'], {
        error: 'Priority must be low, medium, or high',
      })
      .optional(),
    dueDate: z.iso
      .datetime({
        offset: true,
        error: 'Due date must be a valid ISO 8601 date-time with UTC or timezone offset',
      })
      .transform((value) => new Date(value))
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one valid update field must be provided',
  });

/**
 * Middleware validating `:id` parameter and returning HTTP 400 on invalid ObjectId format.
 */
export const validateTaskId = validate(taskIdParamSchema, {
  target: 'params',
  statusCode: 400,
  message: 'Invalid task ID',
});
