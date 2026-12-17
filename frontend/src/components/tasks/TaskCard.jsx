import { motion } from 'motion/react';
import { TaskCheckbox } from './TaskCheckbox.jsx';
import { PriorityBadge } from './PriorityBadge.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { TaskDueDate } from './TaskDueDate.jsx';
import { TaskActionsMenu } from './TaskActionsMenu.jsx';
import { formatTaskDateTime } from '../../utils/dateUtils.js';
import { getTaskStatus, isTaskOverdue } from '../../utils/taskUtils.js';
import { cn } from '../../utils/cn.js';

/**
 * Grid-view task card with top controls, middle title + 3-line description,
 * and bottom deadline + status row.
 */
export const TaskCard = ({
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
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'flex h-full flex-col justify-between rounded-[16px] border bg-card p-5 shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]',
        overdue
          ? 'border-[var(--color-danger-border)]'
          : 'border-border',
        task.isCompleted && 'opacity-90'
      )}
    >
      {/* Top Section */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TaskCheckbox
              isCompleted={task.isCompleted}
              taskTitle={task.title}
              disabled={isPending}
              onToggle={() => onToggleComplete?.(task)}
            />
            <PriorityBadge priority={task.priority} />
          </div>

          <TaskActionsMenu
            task={task}
            onViewDetails={onViewDetails}
            onEditTask={onEditTask}
            onToggleComplete={() => onToggleComplete?.(task)}
            onDeleteTask={onDeleteTask}
          />
        </div>

        {/* Middle Section */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => onViewDetails?.(task)}
            className={cn(
              'block w-full text-left tf-card-heading transition-colors hover:text-brand cursor-pointer break-words',
              task.isCompleted
                ? 'text-muted-text line-through'
                : 'text-primary-text'
            )}
          >
            {task.title}
          </button>

          {task.description ? (
            <p className="mt-2 line-clamp-3 tf-secondary-text text-secondary-text break-words">
              {task.description}
            </p>
          ) : (
            <p className="mt-2 tf-small-label italic text-muted-text">
              No description added
            </p>
          )}
        </div>
      </div>

      {/* Bottom Section */}
      <div className="mt-5 space-y-2 border-t border-border pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TaskDueDate task={task} now={now} />
          <StatusBadge status={status} />
        </div>

        {showCompletedTimestamp && task.isCompleted && task.completedAt && (
          <p className="text-[11px] text-success">
            Completed {formatTaskDateTime(task.completedAt, 'd MMM yyyy, h:mm a')}
          </p>
        )}
      </div>
    </motion.article>
  );
};
