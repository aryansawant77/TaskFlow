import mongoose from 'mongoose';

/**
 * Task Schema
 *
 * STRICT PRIVACY & OWNERSHIP NOTICE:
 * - Every task must have a creator `userId` referencing the User model.
 * - Task ownership (`userId`) is immutable; tasks cannot be transferred, shared,
 *   or assigned to other users.
 * - Future task controllers MUST obtain `userId` exclusively from the authenticated
 *   session (never from frontend request payloads) and enforce `{ _id, userId }`
 *   ownership on every read, update, and delete operation.
 * - Schema-level ownership alone does not provide complete authorization; full
 *   backend authorization will be implemented in subsequent phases.
 *
 * STATUS DESIGN:
 * - `overdue` and `upcoming` statuses are NOT stored as separate fields; they are
 *   computed dynamically in future controllers from `isCompleted` and `dueDate`:
 *   - Pending:   isCompleted === false
 *   - Completed: isCompleted === true (completedAt holds completion timestamp)
 *   - Overdue:   isCompleted === false && dueDate < now
 *   - Upcoming:  isCompleted === false && now <= dueDate <= now + 7 days
 *   - Reopened:  isCompleted === false && completedAt === null
 */
const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task owner userId is required'],
      immutable: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title must be at least 1 character long'],
      maxlength: [150, 'Task title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Task description cannot exceed 2000 characters'],
    },
    priority: {
      type: String,
      required: [true, 'Task priority is required'],
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be one of: low, medium, or high',
      },
      default: 'medium',
      lowercase: true,
      trim: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      validate: {
        validator(value) {
          return value instanceof Date && !Number.isNaN(value.getTime());
        },
        message: 'Due date must be a valid date and time',
      },
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'tasks',
  }
);

// Compound indexes for per-user queries, filtering, and sorting
// Note: userId is the leading key, so a standalone index on userId is omitted to avoid redundancy.
taskSchema.index({
  userId: 1,
  dueDate: 1,
});

taskSchema.index({
  userId: 1,
  isCompleted: 1,
  dueDate: 1,
});

taskSchema.index({
  userId: 1,
  priority: 1,
});

export const Task = mongoose.model('Task', taskSchema);

export default Task;
