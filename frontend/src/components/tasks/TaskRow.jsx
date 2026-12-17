import { TaskCheckbox } from './TaskCheckbox.jsx';
import { PriorityBadge } from './PriorityBadge.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { TaskDueDate } from './TaskDueDate.jsx';
import { TaskActionsMenu } from './TaskActionsMenu.jsx';
import { formatTaskDateTime } from '../../utils/dateUtils.js';
import { getTaskStatus, isTaskOverdue } from '../../utils/taskUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Responsive list-view task row: structured 6-column grid on lg+ and stacked layout on smaller screens.
 */
export const TaskRow = ({
  task,
  now = new Date(),
  showCompletedTimestamp = false,
  isPending = false,
  onToggleComplete,
  onViewDetails,
  onEditTask,
  onDeleteTask,
}) => {
  const status = getTaskStatus(task, now);
  const overdue = isTaskOverdue(task, now);

  return (
    <div
      className={cn(
        'group flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-hover/50 lg:grid lg:grid-cols-[28px_minmax(0,1fr)_100px_190px_115px_40px] lg:items-center lg:gap-4',
        overdue && 'bg-[var(--color-danger-bg)]/30'
      )}
    >
      {/* Top Row on Mobile / Checkbox + Details on Desktop */}
      <div className="flex items-start gap-3 lg:contents">
        <div className="pt-0.5 lg:pt-0 lg:flex lg:items-center lg:justify-center">
          <TaskCheckbox
            isCompleted={task.isCompleted}
            taskTitle={task.title}
            disabled={isPending}
            onToggle={() => onToggleComplete?.(task)}
          />
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onViewDetails?.(task)}
            className={cn(
              'block max-w-full text-left text-sm font-medium leading-snug transition-colors hover:text-brand cursor-pointer truncate',
              task.isCompleted
                ? 'text-muted-text line-through'
                : 'text-primary-text'
            )}
            title={task.title}
          >
            {task.title}
          </button>

          {task.description && (
            <p className="mt-0.5 truncate tf-secondary-text text-secondary-text">
              {task.description}
            </p>
          )}
        </div>

        {/* Mobile/Tablet Quick Action Menu */}
        <div className="shrink-0 lg:hidden">
          <TaskActionsMenu
            task={task}
            onViewDetails={onViewDetails}
            onEditTask={onEditTask}
            onToggleComplete={onToggleComplete}
            onDeleteTask={onDeleteTask}
          />
        </div>
      </div>

      {/* Priority */}
      <div className="flex flex-wrap items-center gap-2.5 pl-8 lg:pl-0 lg:contents">
        <div>
          <PriorityBadge priority={task.priority} />
        </div>

        {/* Due Date & Time (or Completion Timestamp on Completed View) */}
        <div className="min-w-0">
          <TaskDueDate task={task} now={now} />
          {showCompletedTimestamp && task.isCompleted && task.completedAt && (
            <p className="mt-0.5 text-[11px] text-success">
              Done {formatTaskDateTime(task.completedAt, 'd MMM, h:mm a')}
            </p>
          )}
        </div>

        {/* Status */}
        <div>
          <StatusBadge status={status} />
        </div>
      </div>

      {/* Desktop Action Menu */}
      <div className="hidden lg:flex lg:justify-end">
        <TaskActionsMenu
          task={task}
          onViewDetails={onViewDetails}
          onEditTask={onEditTask}
          onToggleComplete={() => onToggleComplete?.(task)}
          onDeleteTask={onDeleteTask}
        />
      </div>
    </div>
  );
};
