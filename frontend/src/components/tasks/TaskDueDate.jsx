import { Calendar, Clock } from 'lucide-react';
import { formatTaskTime, getRelativeDeadline } from '../../utils/dateUtils.js';
import { isTaskOverdue } from '../../utils/taskUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Formats and highlights task due date/time in Asia/Kolkata timezone.
 * Overdue incomplete tasks receive semantic danger indicators.
 */
export const TaskDueDate = ({
  task,
  now = new Date(),
  showIcon = true,
  compact = false,
  className = '',
}) => {
  const overdue = isTaskOverdue(task, now);
  const label = compact
    ? formatTaskTime(task.dueDate)
    : getRelativeDeadline(task.dueDate, task.isCompleted, now);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 tf-small-label tabular-nums',
        overdue
          ? 'font-medium text-danger'
          : task.isCompleted
            ? 'text-muted-text'
            : 'text-secondary-text',
        className
      )}
    >
      {showIcon &&
        (compact ? (
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ))}
      <span>{label}</span>
    </span>
  );
};
