import { z } from 'zod';
import { combineZonedDateTimeToIso } from '../utils/dateUtils.js';

/**
 * Client-side Zod schema matching backend Task creation and update rules.
 * Combines Asia/Kolkata date + time into a UTC ISO 8601 timestamp.
 */
export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title is required.')
      .max(150, 'Task title cannot exceed 150 characters.'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters.')
      .optional()
      .default(''),
    priority: z.enum(['low', 'medium', 'high'], {
      error: 'Please select a valid priority.',
    }),
    dueDate: z
      .string()
      .min(1, 'Due date is required.')
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a valid due date.'),
    dueTime: z
      .string()
      .min(1, 'Due time is required.')
      .regex(/^\d{2}:\d{2}$/, 'Please select a valid due time.'),
  })
  .superRefine((data, ctx) => {
    const iso = combineZonedDateTimeToIso(data.dueDate, data.dueTime);
    if (!iso) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: 'Please provide a valid due date and time.',
      });
    }
  });

/**
 * Converts validated form values into the exact allowlisted API payload
 * (excluding userId, _id, createdAt, updatedAt, isCompleted, completedAt).
 */
export const buildTaskApiPayload = (values) => ({
  title: values.title.trim(),
  description: (values.description || '').trim(),
  priority: values.priority,
  dueDate: combineZonedDateTimeToIso(values.dueDate, values.dueTime),
});

/**
 * Builds a partial PATCH /api/tasks/:id payload containing only fields modified
 * relative to the existing server task record.
 */
export const buildTaskUpdatePayload = (values, initialTask = {}) => {
  const next = buildTaskApiPayload(values);
  const payload = {};

  const prevTitle = typeof initialTask?.title === 'string' ? initialTask.title.trim() : '';
  const prevDescription =
    typeof initialTask?.description === 'string' ? initialTask.description.trim() : '';
  const prevPriority = initialTask?.priority || 'medium';
  const prevDueIso = initialTask?.dueDate
    ? new Date(initialTask.dueDate).toISOString()
    : '';

  if (next.title !== prevTitle) {
    payload.title = next.title;
  }
  if (next.description !== prevDescription) {
    payload.description = next.description;
  }
  if (next.priority !== prevPriority) {
    payload.priority = next.priority;
  }
  if (next.dueDate && next.dueDate !== prevDueIso) {
    payload.dueDate = next.dueDate;
  }

  return {
    payload,
    hasChanges: Object.keys(payload).length > 0,
  };
};
